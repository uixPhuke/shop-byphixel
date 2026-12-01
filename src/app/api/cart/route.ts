import { NextResponse, type NextRequest } from 'next/server';
import { hasSameOrigin } from '@/lib/security/origin';
import { enforceRateLimit, requestRateKey, requestSessionRateKey } from '@/lib/security/rate-limit';
import { cartCookieMaxAge, cartCookieName, getCartSnapshot, mutateCart } from '@/modules/cart/service';
import { cartMutationSchema } from '@/modules/cart/validation';

export const runtime = 'nodejs';
const unavailable = () => NextResponse.json({ error: 'Cart service is unavailable.' }, { status: 503 });

export async function GET(request: NextRequest) {
  if (!process.env.DATABASE_URL) return unavailable();
  if (!await enforceRateLimit([requestRateKey(request, 'cart-read'), requestSessionRateKey(request, 'cart-read') ?? ''], 120, 60)) return NextResponse.json({ error: 'Too many cart requests.' }, { status: 429 });
  try {
    const snapshot = await getCartSnapshot();
    const response = NextResponse.json({ ...snapshot, token: undefined });
    response.cookies.set(cartCookieName, snapshot.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: cartCookieMaxAge });
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Choose a market before viewing the cart.' }, { status: 409 });
  }
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return new NextResponse('Forbidden', { status: 403 });
  if (!process.env.DATABASE_URL) return unavailable();
  if (!await enforceRateLimit([requestRateKey(request, 'cart-write'), requestSessionRateKey(request, 'cart-write') ?? ''], 60, 60)) return NextResponse.json({ error: 'Too many cart changes. Try again shortly.' }, { status: 429 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = cartMutationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check your cart change.' }, { status: 400 });
  try {
    const cartToken = await mutateCart(parsed.data);
    const snapshot = await getCartSnapshot(cartToken);
    const response = NextResponse.json({ ...snapshot, token: undefined });
    response.cookies.set(cartCookieName, snapshot.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: cartCookieMaxAge });
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Cart change failed.' }, { status: 400 });
  }
}
