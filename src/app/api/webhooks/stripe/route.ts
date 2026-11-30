import { NextResponse, type NextRequest } from 'next/server';
import { enforceRateLimit, requestRateKey } from '@/lib/security/rate-limit';
import { processStripeEvent, verifyStripeWebhookSignature } from '@/modules/checkout/webhook';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!process.env.DATABASE_URL || !process.env.STRIPE_WEBHOOK_SECRET) return NextResponse.json({ error: 'Webhook is not configured.' }, { status: 503 });
  if (!await enforceRateLimit(requestRateKey(request, 'stripe-webhook'), 120, 60)) return NextResponse.json({ error: 'Webhook rate limit exceeded.' }, { status: 429 });
  const rawBody = await request.text();
  if (rawBody.length > 512_000) return NextResponse.json({ error: 'Webhook payload is too large.' }, { status: 413 });
  if (!verifyStripeWebhookSignature(rawBody, request.headers.get('stripe-signature'))) return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
  let event: unknown;
  try { event = JSON.parse(rawBody); } catch { return NextResponse.json({ error: 'Invalid webhook body.' }, { status: 400 }); }
  if (!event || typeof event !== 'object') return NextResponse.json({ error: 'Invalid Stripe event.' }, { status: 400 });
  const record = event as Record<string, unknown>;
  if (typeof record.id !== 'string' || typeof record.type !== 'string' || !record.data || typeof record.data !== 'object') return NextResponse.json({ error: 'Invalid Stripe event.' }, { status: 400 });
  try { return NextResponse.json({ received: true, result: await processStripeEvent(rawBody, event as Parameters<typeof processStripeEvent>[1]) }); }
  catch { return NextResponse.json({ error: 'Webhook processing failed. Stripe may retry this event.' }, { status: 500 }); }
}
