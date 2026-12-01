import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { getDb } from '@/db';
import { cartItems, carts, discountCodes, inventoryItems, orders, productVariantPrices, productVariants, products } from '@/db/schema';
import { getSelectedMarket } from '@/modules/markets/service';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const cartCookieName = 'byphixel-cart';
export const cartCookieMaxAge = 60 * 60 * 24 * 30;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

async function currentUserId() {
  try {
    const client = await createSupabaseServerClient();
    const { data } = await client.auth.getClaims();
    const sub = data?.claims?.sub;
    return typeof sub === 'string' ? sub : null;
  } catch { return null; }
}

async function mergeAccountCarts(targetCartId: string, userId: string, marketId: string) {
  const db = getDb();
  const others = await db.select({ id: carts.id }).from(carts).where(and(eq(carts.userId, userId), eq(carts.marketId, marketId), gt(carts.expiresAt, new Date()), sql`${carts.id} <> ${targetCartId}`));
  for (const other of others) {
    const [hasOrder] = await db.select({ id: orders.id }).from(orders).where(eq(orders.cartId, other.id)).limit(1);
    if (hasOrder) continue;
    await db.transaction(async (tx) => {
      const oldLines = await tx.select({ variantId: cartItems.variantId, quantity: cartItems.quantity }).from(cartItems).where(eq(cartItems.cartId, other.id));
      for (const line of oldLines) {
        const [available] = await tx.select({ quantity: inventoryItems.availableQuantity, price: productVariantPrices.priceMinor }).from(inventoryItems)
          .innerJoin(productVariantPrices, and(eq(productVariantPrices.variantId, inventoryItems.variantId), eq(productVariantPrices.marketId, marketId)))
          .where(eq(inventoryItems.variantId, line.variantId)).limit(1);
        if (!available) continue;
        const [current] = await tx.select({ id: cartItems.id, quantity: cartItems.quantity }).from(cartItems).where(and(eq(cartItems.cartId, targetCartId), eq(cartItems.variantId, line.variantId))).limit(1);
        const quantity = Math.min(20, line.quantity + (current?.quantity ?? 0), available.quantity);
        if (quantity < 1) continue;
        if (current) await tx.update(cartItems).set({ quantity, unitPriceSnapshotMinor: available.price, updatedAt: new Date() }).where(eq(cartItems.id, current.id));
        else await tx.insert(cartItems).values({ cartId: targetCartId, variantId: line.variantId, quantity, unitPriceSnapshotMinor: available.price });
      }
      await tx.delete(carts).where(eq(carts.id, other.id));
    });
  }
}

export async function ensureCart(sessionTokenOverride?: string) {
  const market = await getSelectedMarket();
  if (!market) throw new Error('Choose a market before adding items to your cart.');
  const cookieStore = await cookies();
  const requestToken = cookieStore.get(cartCookieName)?.value;
  const token = sessionTokenOverride ?? requestToken ?? randomBytes(32).toString('base64url');
  const sessionTokenHash = hashToken(token);
  const userId = await currentUserId();
  const db = getDb();
  const [cart] = await db.select().from(carts).where(eq(carts.sessionTokenHash, sessionTokenHash)).limit(1);
  if (cart) {
    if (cart.expiresAt <= new Date()) {
      await db.transaction(async (tx) => {
        await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
        await tx.update(carts).set({ marketId: market.id, currency: market.currency, userId: userId ?? cart.userId, discountCodeId: null, expiresAt: new Date(Date.now() + cartCookieMaxAge * 1000), updatedAt: new Date() }).where(eq(carts.id, cart.id));
      });
      return { cartId: cart.id, token, isNew: !requestToken, market };
    }
    if (cart.marketId !== market.id || cart.currency !== market.currency || (userId && cart.userId !== userId)) {
      await db.update(carts).set({ marketId: market.id, currency: market.currency, userId: userId ?? cart.userId, expiresAt: new Date(Date.now() + cartCookieMaxAge * 1000), updatedAt: new Date() }).where(eq(carts.id, cart.id));
      if (cart.marketId !== market.id) {
        const lines = await db.select({ id: cartItems.id, price: productVariantPrices.priceMinor }).from(cartItems).innerJoin(productVariantPrices, and(eq(productVariantPrices.variantId, cartItems.variantId), eq(productVariantPrices.marketId, market.id))).where(eq(cartItems.cartId, cart.id));
        const priceByLine = new Map(lines.map((line) => [line.id, line.price]));
        for (const line of await db.select({ id: cartItems.id }).from(cartItems).where(eq(cartItems.cartId, cart.id))) {
          const price = priceByLine.get(line.id);
          if (price === undefined) await db.delete(cartItems).where(eq(cartItems.id, line.id));
          else await db.update(cartItems).set({ unitPriceSnapshotMinor: price, updatedAt: new Date() }).where(eq(cartItems.id, line.id));
        }
      }
    }
    if (userId && cart.userId !== userId) await mergeAccountCarts(cart.id, userId, market.id);
    return { cartId: cart.id, token, isNew: !requestToken, market };
  }
  const [created] = await db.insert(carts).values({ sessionTokenHash, marketId: market.id, currency: market.currency, userId, expiresAt: new Date(Date.now() + cartCookieMaxAge * 1000) }).returning({ id: carts.id });
  if (!created) throw new Error('Cart could not be created.');
  return { cartId: created.id, token, isNew: !requestToken, market };
}

export async function getCartSnapshot(sessionTokenOverride?: string) {
  const { cartId, token, isNew, market } = await ensureCart(sessionTokenOverride);
  const outerProductId = sql.raw('"products"."id"');
  const lines = await getDb().select({
    id: cartItems.id,
    variantId: productVariants.id,
    sku: productVariants.sku,
    variantTitle: productVariants.title,
    optionValues: productVariants.optionValues,
    quantity: cartItems.quantity,
    priceMinor: productVariantPrices.priceMinor,
    availableQuantity: inventoryItems.availableQuantity,
    productTitle: products.title,
    productSlug: products.slug,
    heroImage: sql<string | null>`(select pm.cloudinary_public_id from product_media pm where pm.product_id = ${outerProductId} order by case when pm.role = 'hero' then 0 else 1 end, pm.sort_order asc limit 1)`,
  }).from(cartItems)
    .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(productVariantPrices, and(eq(productVariantPrices.variantId, productVariants.id), eq(productVariantPrices.marketId, market.id)))
    .leftJoin(inventoryItems, eq(inventoryItems.variantId, productVariants.id))
    .where(eq(cartItems.cartId, cartId));
  const subtotalMinor = lines.reduce((total, line) => total + line.priceMinor * line.quantity, 0);
  const [cart] = await getDb().select({ discountCodeId: carts.discountCodeId }).from(carts).where(eq(carts.id, cartId)).limit(1);
  const discount = cart?.discountCodeId ? (await getDb().select({ code: discountCodes.code, type: discountCodes.type, value: discountCodes.value, currency: discountCodes.currency }).from(discountCodes).where(eq(discountCodes.id, cart.discountCodeId)).limit(1))[0] : null;
  return { cartId, token, isNew, market, lines, subtotalMinor, discount };
}

export async function mutateCart(input: { action: 'add' | 'remove' | 'quantity'; variantId: string; quantity?: number }) {
  const { cartId, market, token } = await ensureCart();
  const db = getDb();
  if (input.action === 'remove') {
    await db.delete(cartItems).where(and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, input.variantId)));
    return token;
  }
  const [variant] = await db.select({ id: productVariants.id, price: productVariantPrices.priceMinor, available: inventoryItems.availableQuantity }).from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(productVariantPrices, and(eq(productVariantPrices.variantId, productVariants.id), eq(productVariantPrices.marketId, market.id)))
    .leftJoin(inventoryItems, eq(inventoryItems.variantId, productVariants.id))
    .where(and(eq(productVariants.id, input.variantId), eq(productVariants.status, 'active'), eq(products.status, 'active'), sql`${products.deletedAt} is null`)).limit(1);
  if (!variant) throw new Error('This item is not available in the selected market.');
  const requested = input.quantity ?? 1;
  const [existing] = await db.select({ id: cartItems.id, quantity: cartItems.quantity }).from(cartItems).where(and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, input.variantId))).limit(1);
  const quantity = input.action === 'add' ? requested + (existing?.quantity ?? 0) : requested;
  if (quantity > 20) throw new Error('A maximum of 20 units can be held in one cart.');
  if ((variant.available ?? 0) < quantity) throw new Error('There is not enough inventory available for that quantity.');
  if (existing) await db.update(cartItems).set({ quantity, unitPriceSnapshotMinor: variant.price, updatedAt: new Date() }).where(eq(cartItems.id, existing.id));
  else await db.insert(cartItems).values({ cartId, variantId: variant.id, quantity, unitPriceSnapshotMinor: variant.price });
  return token;
}

export async function applyDiscount(code: string) {
  const { cartId, market } = await ensureCart();
  const db = getDb();
  const [subtotal] = await db.select({ value: sql<number>`coalesce(sum(${cartItems.unitPriceSnapshotMinor} * ${cartItems.quantity}), 0)::int` }).from(cartItems).where(eq(cartItems.cartId, cartId));
  const [discount] = await db.select().from(discountCodes).where(and(eq(discountCodes.code, code), eq(discountCodes.active, true))).limit(1);
  if (!discount || (discount.currency && discount.currency !== market.currency) || (discount.startsAt && discount.startsAt > new Date()) || (discount.endsAt && discount.endsAt < new Date()) || subtotal.value < discount.minimumSubtotalMinor || (discount.maximumRedemptions !== null && discount.redemptionCount >= discount.maximumRedemptions)) throw new Error('That discount code is not available for this cart.');
  await db.update(carts).set({ discountCodeId: discount.id, updatedAt: new Date() }).where(eq(carts.id, cartId));
  return discount.code;
}
