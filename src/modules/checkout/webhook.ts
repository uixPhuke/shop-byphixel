import 'server-only';
import { and, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { cartItems, carts, inventoryItems, inventoryMovements, orderEvents, orderItems, orders, outboxEvents, payments, refunds, webhookEvents } from '@/db/schema';
import { releaseOrderInventory } from './service';
import { verifyStripeSignature } from './stripe-signature';

type StripeEvent = { id: string; type: string; data?: { object?: Record<string, unknown> } };
const stringValue = (value: unknown) => typeof value === 'string' ? value : '';

export function verifyStripeWebhookSignature(rawBody: string, signatureHeader: string | null) {
  return verifyStripeSignature(rawBody, signatureHeader, process.env.STRIPE_WEBHOOK_SECRET);
}

async function markPaid(orderId: string, session: Record<string, unknown>, eventId: string) {
  const amount = session.amount_total;
  const currency = stringValue(session.currency).toUpperCase();
  if (typeof amount !== 'number' || !currency) throw new Error('Stripe checkout event has no amount or currency.');
  const db = getDb();
  await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for('update').limit(1);
    if (!order) throw new Error('Stripe checkout references an unknown order.');
    if (order.paymentStatus === 'paid') return;
    if (order.paymentStatus !== 'pending' || order.totalMinor !== amount || order.currency !== currency) throw new Error('Stripe amount or currency does not match the order snapshot.');
    const items = await tx.select({ inventoryItemId: orderItems.inventoryItemId, quantity: orderItems.quantity }).from(orderItems).where(eq(orderItems.orderId, order.id));
    for (const item of items) {
      if (!item.inventoryItemId) continue;
      const [inventory] = await tx.update(inventoryItems).set({ reservedQuantity: sql`greatest(0, ${inventoryItems.reservedQuantity} - ${item.quantity})`, version: sql`${inventoryItems.version} + 1`, updatedAt: new Date() }).where(and(eq(inventoryItems.id, item.inventoryItemId), sql`${inventoryItems.reservedQuantity} >= ${item.quantity}`)).returning({ id: inventoryItems.id });
      if (!inventory) throw new Error('Reserved inventory is inconsistent for this paid order.');
      await tx.insert(inventoryMovements).values({ inventoryItemId: inventory.id, type: 'purchase', quantityDelta: 0, referenceType: 'order', referenceId: order.id, reason: `Paid order ${order.orderNumber}` });
    }
    await tx.update(orders).set({ status: 'paid', paymentStatus: 'paid', placedAt: new Date(), updatedAt: new Date() }).where(eq(orders.id, order.id));
    await tx.update(payments).set({ status: 'paid', rawEventId: eventId, updatedAt: new Date() }).where(eq(payments.orderId, order.id));
    if (order.cartId) {
      await tx.delete(cartItems).where(eq(cartItems.cartId, order.cartId));
      await tx.update(carts).set({ discountCodeId: null, expiresAt: new Date(), updatedAt: new Date() }).where(eq(carts.id, order.cartId));
    }
    await tx.insert(orderEvents).values({ orderId: order.id, type: 'payment.completed', details: { provider: 'stripe', eventId } });
    await tx.insert(outboxEvents).values({ eventType: 'email.order-confirmation', idempotencyKey: `order:${order.id}:confirmation`, payload: { orderId: order.id }, availableAt: new Date() }).onConflictDoNothing();
  });
}

async function updateRefundStatus(refundObject: Record<string, unknown>, eventId: string) {
  const metadata = refundObject.metadata && typeof refundObject.metadata === 'object' ? refundObject.metadata as Record<string, unknown> : {};
  const localRefundId = stringValue(metadata.localRefundId);
  const providerRefundId = stringValue(refundObject.id);
  const status = stringValue(refundObject.status);
  if (!localRefundId || !providerRefundId || !['pending', 'succeeded', 'failed', 'canceled'].includes(status)) return;
  const db = getDb();
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(refunds).where(eq(refunds.id, localRefundId)).for('update').limit(1);
    if (!row) throw new Error('Stripe refund references an unknown local refund.');
    await tx.update(refunds).set({ providerRefundId, status }).where(eq(refunds.id, row.id));
    if (status === 'succeeded') {
      const [total] = await tx.select({ amount: sql<number>`coalesce(sum(${refunds.amountMinor}),0)::int` }).from(refunds).where(and(eq(refunds.orderId, row.orderId), sql`${refunds.status} <> 'failed'`));
      const [order] = await tx.select({ totalMinor: orders.totalMinor }).from(orders).where(eq(orders.id, row.orderId)).limit(1);
      const fullyRefunded = Boolean(order && total.amount >= order.totalMinor);
      await tx.update(orders).set({ paymentStatus: fullyRefunded ? 'refunded' : 'partially_refunded', status: fullyRefunded ? 'refunded' : 'partially_refunded', updatedAt: new Date() }).where(eq(orders.id, row.orderId));
      await tx.update(payments).set({ status: fullyRefunded ? 'refunded' : 'partially_refunded', rawEventId: eventId, updatedAt: new Date() }).where(eq(payments.orderId, row.orderId));
      await tx.insert(outboxEvents).values({ eventType: 'email.refund-update', idempotencyKey: `refund:${row.id}:success`, payload: { orderId: row.orderId, refundId: row.id }, availableAt: new Date() }).onConflictDoNothing();
    } else if (status === 'failed' || status === 'canceled') {
      await tx.update(refunds).set({ status: 'failed' }).where(eq(refunds.id, row.id));
    }
  });
}

export async function processStripeEvent(rawBody: string, event: StripeEvent) {
  const db = getDb();
  const payloadHash = (await import('@/modules/checkout/service')).getPayloadHash(rawBody);
  const [newEvent] = await db.insert(webhookEvents).values({ provider: 'stripe', providerEventId: event.id, eventType: event.type, payloadHash, status: 'processing' }).onConflictDoNothing().returning({ id: webhookEvents.id });
  if (!newEvent) {
    const [existing] = await db.select({ status: webhookEvents.status }).from(webhookEvents).where(and(eq(webhookEvents.provider, 'stripe'), eq(webhookEvents.providerEventId, event.id))).limit(1);
    if (existing?.status === 'processed') return 'duplicate' as const;
    await db.update(webhookEvents).set({ status: 'processing', errorMessage: null }).where(and(eq(webhookEvents.provider, 'stripe'), eq(webhookEvents.providerEventId, event.id)));
  }
  try {
    const object = event.data?.object ?? {};
    const metadata = object.metadata && typeof object.metadata === 'object' ? object.metadata as Record<string, unknown> : {};
    const orderId = stringValue(metadata.orderId);
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      if (stringValue(object.payment_status) === 'paid' && orderId) await markPaid(orderId, object, event.id);
    } else if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
      if (orderId) await releaseOrderInventory(orderId, event.type);
    } else if (event.type === 'refund.updated') {
      await updateRefundStatus(object, event.id);
    }
    await db.update(webhookEvents).set({ status: 'processed', processedAt: new Date(), errorMessage: null }).where(and(eq(webhookEvents.provider, 'stripe'), eq(webhookEvents.providerEventId, event.id)));
    return newEvent ? 'processed' as const : 'retried' as const;
  } catch (error) {
    await db.update(webhookEvents).set({ status: 'failed', errorMessage: (error instanceof Error ? error.message : 'Event processing failed.').slice(0, 500) }).where(and(eq(webhookEvents.provider, 'stripe'), eq(webhookEvents.providerEventId, event.id)));
    throw error;
  }
}
