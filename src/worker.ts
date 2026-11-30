import { config as loadEnv } from 'dotenv';
import IORedis from 'ioredis';
import { Queue, Worker, type Job } from 'bullmq';
import { and, eq, isNull, lte, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { orderItems, orders, outboxEvents, payments, shipments } from '@/db/schema';
import { releaseOrderInventory } from '@/modules/checkout/service';
import { expireStripeCheckoutSession } from '@/lib/stripe';
import { logger } from '@/lib/logger';

loadEnv({ path: '.env.local' });
loadEnv({ path: '.env' });

const queueName = 'byphixel-background';
const redisUrl = process.env.REDIS_URL;
if (!redisUrl) throw new Error('REDIS_URL is required to run the persistent BullMQ worker.');
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required to run the persistent worker.');

const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null, enableReadyCheck: true });
const queue = new Queue(queueName, { connection });
const db = getDb();

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
}

async function sendEmail(to: string, subject: string, html: string, idempotencyKey: string) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error('Resend email is not configured.');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': idempotencyKey },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}.`);
}

async function handleOutbox(eventId: string) {
  const event = await db.transaction(async (tx) => {
    const [candidate] = await tx.select().from(outboxEvents).where(and(eq(outboxEvents.id, eventId), isNull(outboxEvents.processedAt), isNull(outboxEvents.deadLetteredAt), isNull(outboxEvents.claimedAt), lte(outboxEvents.availableAt, new Date()))).for('update', { skipLocked: true }).limit(1);
    if (!candidate) return null;
    await tx.update(outboxEvents).set({ claimedAt: new Date(), attempts: sql`${outboxEvents.attempts} + 1` }).where(eq(outboxEvents.id, candidate.id));
    return candidate;
  });
  if (!event) return;
  try {
    const orderId = typeof event.payload.orderId === 'string' ? event.payload.orderId : '';
    if (!orderId) throw new Error('Outbox event is missing its order ID.');
    if (event.eventType === 'email.order-confirmation' || event.eventType === 'email.shipping-update' || event.eventType === 'email.refund-update') {
      const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
      if (!order) throw new Error('Email order was not found.');
      const lines = await db.select({ title: orderItems.titleSnapshot, quantity: orderItems.quantity, totalMinor: orderItems.totalMinor }).from(orderItems).where(eq(orderItems.orderId, order.id));
      const lineHtml = lines.map((line) => `<li>${escapeHtml(line.title)} × ${line.quantity}</li>`).join('');
      const digits = new Intl.NumberFormat('en', { style: 'currency', currency: order.currency }).resolvedOptions().maximumFractionDigits ?? 2;
      const amount = (order.totalMinor / 10 ** digits).toLocaleString('en', { style: 'currency', currency: order.currency });
      const subject = event.eventType === 'email.order-confirmation' ? `Order ${order.orderNumber} confirmed` : event.eventType === 'email.refund-update' ? `Refund update for ${order.orderNumber}` : `Shipping update for ${order.orderNumber}`;
      const heading = event.eventType === 'email.order-confirmation' ? 'Thank you for your order.' : event.eventType === 'email.refund-update' ? 'Your refund has been processed.' : 'Your order is on its way.';
      const [shipment] = await db.select().from(shipments).where(eq(shipments.orderId, order.id)).limit(1);
      const trackingUrl = shipment?.trackingUrl?.startsWith('https://') ? shipment.trackingUrl : null;
      const tracking = trackingUrl ? `<p>Tracking: <a href="${escapeHtml(trackingUrl)}">${escapeHtml(shipment?.trackingNumber ?? trackingUrl)}</a></p>` : '';
      await sendEmail(order.email, subject, `<main style="font-family:Arial,sans-serif;color:#0a0d04"><p style="letter-spacing:.12em;text-transform:uppercase">byphixel</p><h1>${heading}</h1><p>Order ${escapeHtml(order.orderNumber)} · ${escapeHtml(amount)}</p><ul>${lineHtml}</ul>${tracking}<p>Thank you for choosing a piece from our studio.</p></main>`, event.idempotencyKey);
    } else if (event.eventType === 'checkout.expire-reservation') {
      const [payment] = await db.select({ providerPaymentId: payments.providerPaymentId, status: payments.status }).from(payments).where(eq(payments.orderId, orderId)).limit(1);
      if (payment?.status === 'pending') {
        if (payment.providerPaymentId) {
          const session = await expireStripeCheckoutSession(payment.providerPaymentId);
          if (session.status === 'expired') await releaseOrderInventory(orderId, 'checkout expired');
        } else {
          // The checkout URL is returned only after its session ID is persisted.
          // A missing ID means the customer could not have received a payable URL.
          await releaseOrderInventory(orderId, 'checkout session was not created');
        }
      }
    } else {
      throw new Error(`Unknown outbox event type: ${event.eventType}`);
    }
    await db.update(outboxEvents).set({ processedAt: new Date(), claimedAt: null, lastError: null }).where(eq(outboxEvents.id, event.id));
  } catch (error) {
    const attempt = event.attempts + 1;
    await db.update(outboxEvents).set({ claimedAt: null, ...(attempt >= 10 ? { deadLetteredAt: new Date() } : { availableAt: new Date(Date.now() + Math.min(3600, 2 ** Math.min(attempt, 10)) * 1000) }), lastError: (error instanceof Error ? error.message : 'Worker failed.').slice(0, 500) }).where(eq(outboxEvents.id, event.id));
    throw error;
  }
}

const worker = new Worker(queueName, async (job: Job) => {
  if (job.name === 'outbox.scan') {
    const ready = await db.select({ id: outboxEvents.id }).from(outboxEvents).where(and(isNull(outboxEvents.processedAt), isNull(outboxEvents.deadLetteredAt), isNull(outboxEvents.claimedAt), lte(outboxEvents.availableAt, new Date()))).limit(100);
    for (const row of ready) await queue.add('outbox.process', { outboxId: row.id }, { jobId: `outbox-${row.id}`, attempts: 5, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: true, removeOnFail: 1000 });
  } else if (job.name === 'outbox.process') {
    const outboxId = job.data.outboxId;
    if (typeof outboxId === 'string') await handleOutbox(outboxId);
  }
}, { connection, concurrency: 8 });

worker.on('failed', (job, error) => logger.error({ jobId: job?.id, error: error.message }, 'background job failed'));
worker.on('error', (error) => logger.error({ error: error.message }, 'background worker error'));

await queue.upsertJobScheduler('outbox-scan-scheduler', { every: 15000 }, { name: 'outbox.scan', data: {}, opts: { removeOnComplete: true } });
logger.info({ queue: queueName }, 'background worker started');

async function shutdown() {
  await worker.close();
  await queue.close();
  await connection.quit();
  process.exit(0);
}
process.once('SIGINT', () => void shutdown());
process.once('SIGTERM', () => void shutdown());
