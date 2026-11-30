import { and, eq, ne, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { adminAuditEvents, orders, payments, refunds } from '@/db/schema';
import { authorizeStaffRequest } from '@/modules/admin/http';
import { getStripeCheckoutSession, stripeRequest } from '@/lib/stripe';

export const runtime = 'nodejs';
const refundSchema = z.object({ amountMinor: z.number().int().positive().optional(), reason: z.string().trim().min(3).max(500) });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeStaffRequest(request, 'admin');
  if ('response' in auth) return auth.response;
  const { id: orderId } = await params;
  const idempotencyKey = request.headers.get('idempotency-key') ?? '';
  if (!/^[A-Za-z0-9_-]{16,100}$/.test(idempotencyKey)) return NextResponse.json({ error: 'Refund request key is invalid.' }, { status: 400 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the refund amount.' }, { status: 400 });
  const db = getDb();
  let allocation: { refundId: string; orderTotal: number; refundAmount: number; currency: string; checkoutSessionId: string };
  try {
    allocation = await db.transaction(async (tx) => {
      const [existing] = await tx.select({ id: refunds.id, orderId: refunds.orderId, amountMinor: refunds.amountMinor, currency: refunds.currency, status: refunds.status }).from(refunds).where(eq(refunds.idempotencyKey, idempotencyKey)).limit(1);
      if (existing) {
        if (existing.orderId !== orderId) throw new Error('Refund key was already used for another order.');
        throw new Error(`This refund is already ${existing.status}.`);
      }
      const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for('update').limit(1);
      if (!order || order.paymentStatus !== 'paid' && order.paymentStatus !== 'partially_refunded') throw new Error('Only paid orders can be refunded.');
      const [payment] = await tx.select().from(payments).where(eq(payments.orderId, orderId)).limit(1);
      if (!payment?.providerPaymentId || payment.provider !== 'stripe') throw new Error('No refundable Stripe payment was found.');
      const [sum] = await tx.select({ refunded: sql<number>`coalesce(sum(${refunds.amountMinor}),0)::int` }).from(refunds).where(and(eq(refunds.orderId, orderId), ne(refunds.status, 'failed')));
      const amount = parsed.data.amountMinor ?? order.totalMinor - sum.refunded;
      if (amount < 1 || amount > order.totalMinor - sum.refunded) throw new Error('Refund amount exceeds the remaining refundable balance.');
      const refundId = randomUUID();
      await tx.insert(refunds).values({ id: refundId, orderId, paymentId: payment.id, amountMinor: amount, currency: order.currency, reason: parsed.data.reason.replace(/[\u0000-\u001F\u007F<>]/g, ''), status: 'pending', idempotencyKey, createdBy: auth.access.userId });
      return { refundId, orderTotal: order.totalMinor, refundAmount: amount, currency: order.currency, checkoutSessionId: payment.providerPaymentId };
    });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Refund could not be prepared.' }, { status: 409 }); }

  try {
    const session = await getStripeCheckoutSession(allocation.checkoutSessionId);
    const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : (session.payment_intent && typeof session.payment_intent === 'object' && 'id' in session.payment_intent ? String(session.payment_intent.id) : '');
    if (!paymentIntent) throw new Error('Stripe payment intent is not available for this order.');
    const params = new URLSearchParams({ payment_intent: paymentIntent, amount: String(allocation.refundAmount), reason: 'requested_by_customer', 'metadata[orderId]': orderId, 'metadata[localRefundId]': allocation.refundId });
    const response = await stripeRequest('refunds', params, allocation.refundId);
    const providerRefundId = typeof response.id === 'string' ? response.id : null;
    const status = typeof response.status === 'string' ? response.status : 'pending';
    await db.transaction(async (tx) => {
      await tx.update(refunds).set({ providerRefundId, status }).where(eq(refunds.id, allocation.refundId));
      if (status === 'succeeded') {
        const [total] = await tx.select({ amount: sql<number>`coalesce(sum(${refunds.amountMinor}),0)::int` }).from(refunds).where(and(eq(refunds.orderId, orderId), ne(refunds.status, 'failed')));
        const fullyRefunded = total.amount >= allocation.orderTotal;
        await tx.update(orders).set({ paymentStatus: fullyRefunded ? 'refunded' : 'partially_refunded', status: fullyRefunded ? 'refunded' : 'partially_refunded', updatedAt: new Date() }).where(eq(orders.id, orderId));
        await tx.update(payments).set({ status: fullyRefunded ? 'refunded' : 'partially_refunded', updatedAt: new Date() }).where(eq(payments.orderId, orderId));
      }
      await tx.insert(adminAuditEvents).values({ actorUserId: auth.access.userId, action: 'order.refund_requested', targetType: 'order', targetId: orderId, details: { refundId: allocation.refundId, amountMinor: allocation.refundAmount, currency: allocation.currency, providerStatus: status } });
    });
    return NextResponse.json({ id: allocation.refundId, status });
  } catch (error) {
    await db.update(refunds).set({ status: 'pending' }).where(eq(refunds.id, allocation.refundId));
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Refund provider request failed.' }, { status: 502 });
  }
}
