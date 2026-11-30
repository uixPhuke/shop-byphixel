import { eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { adminAuditEvents, orderEvents, orders, outboxEvents, shipments } from '@/db/schema';
import { authorizeStaffRequest } from '@/modules/admin/http';
import { releaseOrderInventory } from '@/modules/checkout/service';

export const runtime = 'nodejs';
const updateSchema = z.object({ status: z.enum(['processing', 'shipped', 'delivered', 'cancelled']), carrier: z.string().trim().max(100).optional(), trackingNumber: z.string().trim().max(180).optional(), trackingUrl: z.url().startsWith('https://').max(500).optional() });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeStaffRequest(request);
  if ('response' in auth) return auth.response;
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the order update.' }, { status: 400 });
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  if (parsed.data.status === 'cancelled') {
    if (order.paymentStatus === 'paid') return NextResponse.json({ error: 'Refund a paid order before cancelling it.' }, { status: 409 });
    await releaseOrderInventory(id, 'cancelled by staff');
    return NextResponse.json({ ok: true });
  }
  const allowed: Record<string, string[]> = { paid: ['processing'], processing: ['shipped'], shipped: ['delivered'] };
  if (!allowed[order.status]?.includes(parsed.data.status)) return NextResponse.json({ error: `Cannot move an order from ${order.status} to ${parsed.data.status}.` }, { status: 409 });
  if (parsed.data.status === 'shipped' && (!parsed.data.carrier || !parsed.data.trackingNumber || !parsed.data.trackingUrl)) return NextResponse.json({ error: 'Carrier, tracking number, and HTTPS tracking link are required before marking an order shipped.' }, { status: 400 });
  try {
    await db.transaction(async (tx) => {
      const [locked] = await tx.select({ status: orders.status }).from(orders).where(eq(orders.id, id)).for('update').limit(1);
      if (!locked || !allowed[locked.status]?.includes(parsed.data.status)) throw new Error('Order status changed. Refresh before trying again.');
      const shipped = parsed.data.status === 'shipped';
      await tx.update(orders).set({ status: parsed.data.status, fulfilmentStatus: parsed.data.status, updatedAt: new Date() }).where(eq(orders.id, id));
      if (shipped) {
        const values = { carrier: parsed.data.carrier, trackingNumber: parsed.data.trackingNumber, trackingUrl: parsed.data.trackingUrl, status: 'shipped', shippedAt: new Date(), updatedAt: new Date() };
        const [existing] = await tx.select({ id: shipments.id }).from(shipments).where(eq(shipments.orderId, id)).limit(1);
        if (existing) await tx.update(shipments).set(values).where(eq(shipments.id, existing.id));
        else await tx.insert(shipments).values({ orderId: id, ...values });
        await tx.insert(outboxEvents).values({ eventType: 'email.shipping-update', idempotencyKey: `order:${id}:shipping:${parsed.data.trackingNumber}`, payload: { orderId: id }, availableAt: new Date() }).onConflictDoNothing();
      }
      if (parsed.data.status === 'delivered') await tx.update(shipments).set({ status: 'delivered', deliveredAt: new Date(), updatedAt: new Date() }).where(eq(shipments.orderId, id));
      await tx.insert(orderEvents).values({ orderId: id, actorUserId: auth.access.userId, type: `order.${parsed.data.status}`, details: shipped ? { carrier: parsed.data.carrier, trackingNumber: parsed.data.trackingNumber } : {} });
      await tx.insert(adminAuditEvents).values({ actorUserId: auth.access.userId, action: `order.${parsed.data.status}`, targetType: 'order', targetId: id });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Order could not be updated.';
    return NextResponse.json({ error: message }, { status: message.startsWith('Order status changed') ? 409 : 500 });
  }
}
