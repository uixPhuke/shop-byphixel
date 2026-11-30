import { NextResponse, type NextRequest } from 'next/server';
import { hasSameOrigin } from '@/lib/security/origin';
import { enforceRateLimit, requestRateKey, requestSessionRateKey } from '@/lib/security/rate-limit';
import { startCheckout } from '@/modules/checkout/service';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return new NextResponse('Forbidden', { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Checkout is not available.' }, { status: 503 });
  if (!await enforceRateLimit([requestRateKey(request, 'checkout'), requestSessionRateKey(request, 'checkout') ?? ''], 5, 60)) return NextResponse.json({ error: 'Too many checkout attempts. Try again shortly.' }, { status: 429 });
  const idempotencyKey = request.headers.get('idempotency-key') ?? '';
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid checkout request.' }, { status: 400 }); }
  try {
    const checkout = await startCheckout(body, idempotencyKey);
    return NextResponse.json(checkout, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Checkout could not be started.';
    const status = message.includes('configured') || message.includes('enabled') ? 503 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
