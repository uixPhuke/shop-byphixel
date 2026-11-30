import { NextResponse, type NextRequest } from 'next/server';
import { appUrl, hasSameOrigin } from '@/lib/security/origin';
import { getMarketByCode, marketCookieName } from '@/modules/markets/service';
import { marketSelectionSchema } from '@/modules/markets/validation';
import { safeReturnPath } from '@/lib/validation/auth';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return new NextResponse('Forbidden', { status: 403 });
  const form = await request.formData();
  const parsed = marketSelectionSchema.safeParse({ code: form.get('marketCode') });
  const next = safeReturnPath(typeof form.get('next') === 'string' ? String(form.get('next')) : '/');
  if (!parsed.success) return NextResponse.redirect(appUrl(next), 303);
  const market = await getMarketByCode(parsed.data.code);
  if (!market) return NextResponse.redirect(appUrl(next), 303);
  const response = NextResponse.redirect(appUrl(next), 303);
  response.cookies.set(marketCookieName, market.code, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
