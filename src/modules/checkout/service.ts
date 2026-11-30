import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gte, gt, or, sql } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { getDb } from '@/db';
import { carts, cartItems, discountCodes, discountRedemptions, inventoryItems, inventoryMovements, markets, orderEvents, orderItems, orders, outboxEvents, payments, productVariantPrices, productVariants, products, shippingZones } from '@/db/schema';
import { cartCookieName } from '@/modules/cart/service';
import { checkoutSchema } from '@/modules/cart/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { stripeRequest } from '@/lib/stripe';
import { calculateTax } from '@/modules/pricing/tax';
import { isIndiaLaunchMarket } from '@/modules/markets/policy';

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const text = (value: unknown) => typeof value === 'string' ? value : '';

async function currentUserId() {
  try {
    const client = await createSupabaseServerClient();
    const { data } = await client.auth.getClaims();
    const sub = data?.claims?.sub;
    return typeof sub === 'string' ? sub : null;
  } catch { return null; }
}

export async function startCheckout(raw: unknown, idempotencyKey: string) {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Check the checkout details.');
  if (!/^[A-Za-z0-9_-]{16,100}$/.test(idempotencyKey)) throw new Error('Checkout request key is invalid.');
  if (process.env.CHECKOUT_ENABLED !== 'true' || !process.env.STRIPE_SECRET_KEY) throw new Error('Checkout is not enabled yet.');
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(cartCookieName)?.value;
  if (!sessionToken) throw new Error('Your cart is empty.');
  const sessionTokenHash = hashToken(sessionToken);
  const userId = await currentUserId();
  const db = getDb();
  const [cart] = await db.select().from(carts).where(and(eq(carts.sessionTokenHash, sessionTokenHash), gt(carts.expiresAt, new Date()))).limit(1);
  if (!cart) throw new Error('Your cart expired. Please add your items again.');
  const [market] = await db.select().from(markets).where(and(eq(markets.id, cart.marketId), eq(markets.status, 'active'))).limit(1);
  if (!market || !isIndiaLaunchMarket(market) || market.currency !== cart.currency) throw new Error('Choose the India market before checkout.');
  const address = { ...parsed.data.shippingAddress, country: parsed.data.shippingAddress.country.toUpperCase(), region: parsed.data.shippingAddress.region.trim().toUpperCase() };
  if (!market.countries.includes(address.country)) throw new Error('The shipping country does not match your selected market. Select the correct market first.');

  const zones = await db.select().from(shippingZones).where(and(eq(shippingZones.marketId, market.id), eq(shippingZones.active, true)));
  const shippingZone = zones.find((zone) => zone.countries.includes(address.country) && (!zone.regionCodes.length || zone.regionCodes.includes(address.region))) ?? null;
  if (!shippingZone) throw new Error('Shipping is not configured for this destination yet.');
  if (shippingZone.currency !== market.currency) throw new Error('Shipping currency does not match the selected market.');

  const result = await db.transaction(async (tx) => {
    const [existingOrder] = await tx.select({ id: orders.id, orderNumber: orders.orderNumber, status: orders.status, totalMinor: orders.totalMinor, subtotalMinor: orders.subtotalMinor, discountMinor: orders.discountMinor, shippingMinor: orders.shippingMinor, taxMinor: orders.taxMinor, taxInclusive: orders.taxInclusive, currency: orders.currency, email: orders.email, address: orders.shippingAddressSnapshot, checkoutExpiresAt: orders.checkoutExpiresAt })
      .from(orders).where(or(eq(orders.idempotencyKey, idempotencyKey), and(eq(orders.cartId, cart.id), eq(orders.paymentStatus, 'pending')))).limit(1);
    if (existingOrder) {
      const [existingPayment] = await tx.select({ providerPaymentId: payments.providerPaymentId }).from(payments).where(eq(payments.orderId, existingOrder.id)).limit(1);
      const lines = await tx.select({ sku: orderItems.skuSnapshot, title: orderItems.titleSnapshot, quantity: orderItems.quantity, price: orderItems.unitPriceMinor }).from(orderItems).where(eq(orderItems.orderId, existingOrder.id)).orderBy(orderItems.skuSnapshot);
      return { orderId: existingOrder.id, orderNumber: existingOrder.orderNumber, totalMinor: existingOrder.totalMinor, subtotalMinor: existingOrder.subtotalMinor, discountMinor: existingOrder.discountMinor, shippingMinor: existingOrder.shippingMinor, taxMinor: existingOrder.taxMinor, taxInclusive: existingOrder.taxInclusive, currency: existingOrder.currency, email: existingOrder.email, address: existingOrder.address, checkoutExpiresAt: existingOrder.checkoutExpiresAt, sessionId: existingPayment?.providerPaymentId ?? null, existing: true, lines: lines.map((line) => ({ sku: line.sku, title: line.title, variant: '', quantity: line.quantity, price: line.price })) };
    }

    const lines = await tx.select({
      variantId: productVariants.id,
      sku: productVariants.sku,
      variantTitle: productVariants.title,
      optionValues: productVariants.optionValues,
      productTitle: products.title,
      quantity: cartItems.quantity,
      priceMinor: productVariantPrices.priceMinor,
      priceCurrency: productVariantPrices.currency,
    }).from(cartItems)
      .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
      .innerJoin(products, eq(products.id, productVariants.productId))
      .innerJoin(productVariantPrices, and(eq(productVariantPrices.variantId, productVariants.id), eq(productVariantPrices.marketId, market.id)))
      .where(and(eq(cartItems.cartId, cart.id), eq(products.status, 'active'), eq(productVariants.status, 'active'), sql`${products.deletedAt} is null`));
    if (!lines.length) throw new Error('Your cart is empty or its items are no longer available.');
    if (lines.length > 98) throw new Error('Your cart has too many different items for secure checkout. Remove a few items and try again.');
    if (lines.some((line) => line.priceCurrency !== market.currency)) throw new Error('A product price is out of date. Refresh your cart and try again.');
    lines.sort((left, right) => left.sku.localeCompare(right.sku));
    const subtotalMinor = lines.reduce((sum, line) => sum + line.priceMinor * line.quantity, 0);

    let discountAmount = 0;
    let discountCode: typeof discountCodes.$inferSelect | null = null;
    if (cart.discountCodeId) {
      const [candidate] = await tx.select().from(discountCodes).where(and(eq(discountCodes.id, cart.discountCodeId), eq(discountCodes.active, true))).limit(1);
      if (candidate && (!candidate.currency || candidate.currency === market.currency) && (!candidate.startsAt || candidate.startsAt <= new Date()) && (!candidate.endsAt || candidate.endsAt >= new Date()) && subtotalMinor >= candidate.minimumSubtotalMinor && (candidate.maximumRedemptions === null || candidate.redemptionCount < candidate.maximumRedemptions)) {
        discountCode = candidate;
        discountAmount = candidate.type === 'percentage' ? Math.floor(subtotalMinor * candidate.value / 10000) : Math.min(candidate.value, subtotalMinor);
      }
    }
    const shippingMinor = shippingZone.minSubtotalMinor > 0 && subtotalMinor >= shippingZone.minSubtotalMinor ? 0 : shippingZone.rateMinor;
    const tax = calculateTax({ subtotalMinor, discountMinor: discountAmount, shippingMinor, taxRateBasisPoints: shippingZone.taxRateBasisPoints, taxInclusive: shippingZone.taxInclusive, taxShipping: shippingZone.taxShipping });
    const { taxMinor, totalMinor } = tax;
    const orderNumber = `BYP-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const checkoutExpiresAt = new Date(Date.now() + 35 * 60 * 1000);
    const [order] = await tx.insert(orders).values({
      orderNumber, cartId: cart.id, userId, email: parsed.data.email.toLowerCase(), status: 'pending', paymentStatus: 'pending', fulfilmentStatus: 'unfulfilled',
      subtotalMinor, discountMinor: discountAmount, shippingMinor, taxMinor, taxInclusive: shippingZone.taxInclusive, totalMinor, currency: market.currency, marketId: market.id, marketCodeSnapshot: market.code,
      shippingAddressSnapshot: address, billingAddressSnapshot: null, discountCodeSnapshot: discountCode?.code ?? null, idempotencyKey, checkoutExpiresAt,
    }).returning({ id: orders.id });
    if (!order) throw new Error('Order could not be prepared.');

    for (const line of lines) {
      const [inventory] = await tx.update(inventoryItems).set({
        availableQuantity: sql`${inventoryItems.availableQuantity} - ${line.quantity}`,
        reservedQuantity: sql`${inventoryItems.reservedQuantity} + ${line.quantity}`,
        version: sql`${inventoryItems.version} + 1`, updatedAt: new Date(),
      }).where(and(eq(inventoryItems.variantId, line.variantId), gte(inventoryItems.availableQuantity, line.quantity))).returning({ id: inventoryItems.id });
      if (!inventory) throw new Error(`Not enough inventory for ${line.productTitle}.`);
      await tx.insert(inventoryMovements).values({ inventoryItemId: inventory.id, type: 'reservation', quantityDelta: -line.quantity, referenceType: 'order', referenceId: order.id, reason: `Checkout reservation ${orderNumber}` });
      await tx.insert(orderItems).values({ orderId: order.id, variantId: line.variantId, inventoryItemId: inventory.id, skuSnapshot: line.sku, titleSnapshot: `${line.productTitle} — ${line.variantTitle}`, optionValuesSnapshot: line.optionValues, unitPriceMinor: line.priceMinor, quantity: line.quantity, totalMinor: line.priceMinor * line.quantity });
    }
    if (discountCode) {
      const [updatedDiscount] = await tx.update(discountCodes).set({ redemptionCount: sql`${discountCodes.redemptionCount} + 1`, updatedAt: new Date() })
        .where(and(eq(discountCodes.id, discountCode.id), eq(discountCodes.active, true), discountCode.maximumRedemptions === null ? sql`true` : sql`${discountCodes.redemptionCount} < ${discountCode.maximumRedemptions}`)).returning({ id: discountCodes.id });
      if (!updatedDiscount) throw new Error('That discount code has just reached its limit.');
      await tx.insert(discountRedemptions).values({ discountCodeId: discountCode.id, orderId: order.id, amountMinor: discountAmount });
    }
    await tx.insert(payments).values({ orderId: order.id, provider: 'stripe', status: 'pending', amountMinor: totalMinor, currency: market.currency });
    await tx.insert(orderEvents).values({ orderId: order.id, type: 'checkout.started', details: { market: market.code } });
    await tx.insert(outboxEvents).values({ eventType: 'checkout.expire-reservation', idempotencyKey: `${order.id}:expire`, payload: { orderId: order.id }, availableAt: new Date(checkoutExpiresAt.getTime() + 60_000) }).onConflictDoNothing();
    return {
      orderId: order.id, orderNumber, totalMinor, subtotalMinor, discountMinor: discountAmount, shippingMinor, taxMinor, taxInclusive: shippingZone.taxInclusive, currency: market.currency, email: parsed.data.email.toLowerCase(), address, checkoutExpiresAt, sessionId: null, existing: false,
      lines: lines.map((line) => ({ sku: line.sku, title: line.productTitle, variant: line.variantTitle, quantity: line.quantity, price: line.priceMinor })),
    };
  });

  if (result.existing && result.sessionId) {
    const session = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(result.sessionId)}`, { headers: { authorization: `Basic ${Buffer.from(`${process.env.STRIPE_SECRET_KEY}:`).toString('base64')}` }, cache: 'no-store' });
    const data = await session.json() as { url?: string; status?: string };
    if (data.status === 'expired') { await releaseOrderInventory(result.orderId, 'checkout session expired'); throw new Error('This checkout expired. Return to your cart to start again.'); }
    if (data.url) return { url: data.url, orderNumber: result.orderNumber };
    throw new Error('This checkout is already being prepared. Refresh your cart shortly.');
  }
  if (result.existing && result.checkoutExpiresAt <= new Date()) { await releaseOrderInventory(result.orderId, 'checkout session expired before recovery'); throw new Error('This checkout expired. Return to your cart to start again.'); }

  {
    const params = new URLSearchParams();
    params.set('mode', 'payment');
    params.set('customer_email', result.email);
    params.set('success_url', `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://byphixel.com'}/checkout/success?session_id={CHECKOUT_SESSION_ID}`);
    params.set('cancel_url', `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://byphixel.com'}/cart?checkout=cancelled`);
    params.set('metadata[orderId]', result.orderId);
    params.set('payment_intent_data[metadata][orderId]', result.orderId);
    params.set('customer_creation', 'always');
    params.set('expires_at', String(Math.floor(result.checkoutExpiresAt.getTime() / 1000)));
    let index = 0;
    for (const line of result.lines) {
      const addLine = (name: string, amount: number, quantity = 1) => {
        params.set(`line_items[${index}][price_data][currency]`, result.currency.toLowerCase());
        params.set(`line_items[${index}][price_data][product_data][name]`, name.slice(0, 250));
        params.set(`line_items[${index}][price_data][unit_amount]`, String(amount));
        params.set(`line_items[${index}][quantity]`, String(quantity));
        index += 1;
      };
      addLine(`${line.variant ? `${line.title} — ${line.variant}` : line.title} (${line.sku})`, line.price, line.quantity);
    }
    if (result.totalMinor > 0) {
      addCheckoutAdjustment(params, index++, 'Shipping', result.shippingMinor, result.currency);
      if (result.taxMinor > 0 && !result.taxInclusive) addCheckoutAdjustment(params, index, 'Tax', result.taxMinor, result.currency);
    }
    const [discountSnapshot] = await db.select({ code: orders.discountCodeSnapshot, discountMinor: orders.discountMinor }).from(orders).where(eq(orders.id, result.orderId)).limit(1);
    if (discountSnapshot?.code && discountSnapshot.discountMinor > 0) {
      const couponParams = new URLSearchParams({ duration: 'once', amount_off: String(discountSnapshot.discountMinor), currency: result.currency.toLowerCase(), name: `Order ${result.orderNumber} discount` });
      const coupon = await stripeRequest('coupons', couponParams, `${result.orderId}-coupon`);
      const couponId = text(coupon.id);
      if (couponId) params.set('discounts[0][coupon]', couponId);
    }
    const session = await stripeRequest('checkout/sessions', params, result.orderId);
    const sessionId = text(session.id);
    const checkoutUrl = text(session.url);
    if (!sessionId || !checkoutUrl) throw new Error('Stripe did not return a hosted checkout URL.');
    await db.update(payments).set({ providerPaymentId: sessionId, updatedAt: new Date() }).where(eq(payments.orderId, result.orderId));
    return { url: checkoutUrl, orderNumber: result.orderNumber };
  }
}

function addCheckoutAdjustment(params: URLSearchParams, index: number, name: string, amount: number, currency: string) {
  params.set(`line_items[${index}][price_data][currency]`, currency.toLowerCase());
  params.set(`line_items[${index}][price_data][product_data][name]`, name);
  params.set(`line_items[${index}][price_data][unit_amount]`, String(amount));
  params.set(`line_items[${index}][quantity]`, '1');
}

export async function releaseOrderInventory(orderId: string, reason: string) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [order] = await tx.select({ status: orders.status, paymentStatus: orders.paymentStatus, discountCodeSnapshot: orders.discountCodeSnapshot }).from(orders)
      .where(eq(orders.id, orderId)).for('update').limit(1);
    if (!order || order.paymentStatus !== 'pending') return;
    const orderLines = await tx.select({ inventoryItemId: orderItems.inventoryItemId, quantity: orderItems.quantity }).from(orderItems).where(eq(orderItems.orderId, orderId));
    for (const line of orderLines) {
      if (!line.inventoryItemId) continue;
      await tx.update(inventoryItems).set({ availableQuantity: sql`${inventoryItems.availableQuantity} + ${line.quantity}`, reservedQuantity: sql`greatest(0, ${inventoryItems.reservedQuantity} - ${line.quantity})`, version: sql`${inventoryItems.version} + 1`, updatedAt: new Date() }).where(eq(inventoryItems.id, line.inventoryItemId));
      await tx.insert(inventoryMovements).values({ inventoryItemId: line.inventoryItemId, type: 'release', quantityDelta: line.quantity, referenceType: 'order', referenceId: orderId, reason: reason.slice(0, 500) });
    }
    await tx.update(orders).set({ status: 'cancelled', paymentStatus: 'failed', updatedAt: new Date() }).where(and(eq(orders.id, orderId), eq(orders.paymentStatus, 'pending')));
    await tx.update(payments).set({ status: 'failed', updatedAt: new Date() }).where(and(eq(payments.orderId, orderId), eq(payments.status, 'pending')));
    if (order.discountCodeSnapshot) {
      const [discount] = await tx.select({ id: discountCodes.id }).from(discountCodes).where(eq(discountCodes.code, order.discountCodeSnapshot)).limit(1);
      if (discount) {
        await tx.update(discountCodes).set({ redemptionCount: sql`greatest(0, ${discountCodes.redemptionCount} - 1)`, updatedAt: new Date() }).where(eq(discountCodes.id, discount.id));
        await tx.delete(discountRedemptions).where(eq(discountRedemptions.orderId, orderId));
      }
    }
    await tx.insert(orderEvents).values({ orderId, type: 'checkout.reservation_released', details: { reason } });
  });
}

export function getPayloadHash(value: string) { return createHash('sha256').update(value).digest('hex'); }
