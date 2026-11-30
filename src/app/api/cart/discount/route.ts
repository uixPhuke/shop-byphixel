import { NextResponse, type NextRequest } from 'next/server';
import { hasSameOrigin } from '@/lib/security/origin';
import { enforceRateLimit, requestRateKey, requestSessionRateKey } from '@/lib/security/rate-limit';
import { applyDiscount } from '@/modules/cart/service';
import { discountSchema } from '@/modules/cart/validation';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return new NextResponse('Forbidden', { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Cart service is unavailable.' }, { status: 503 });
  if (!await enforceRateLimit([requestRateKey(request, 'discount'), requestSessionRateKey(request, 'discount') ?? ''], 8, 60)) return NextResponse.json({ error: 'Too many discount attempts. Try again shortly.' }, { status: 429 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = discountSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid discount code.' }, { status: 400 });
  try { return NextResponse.json({ code: await applyDiscount(parsed.data.code) }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Discount could not be applied.' }, { status: 400 }); }
}
