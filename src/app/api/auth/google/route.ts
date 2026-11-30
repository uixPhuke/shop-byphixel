import { NextResponse, type NextRequest } from 'next/server';
import { appUrl } from '@/lib/security/origin';
import { createSupabaseRouteClient } from '@/lib/supabase/route';
import { safeReturnPath } from '@/lib/validation/auth';
import { enforceRateLimit, requestRateKey } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  if (!await enforceRateLimit(requestRateKey(request, 'auth-google'), 10, 900)) return NextResponse.redirect(appUrl('/sign-in?message=try-later'));
  const response = NextResponse.redirect(appUrl('/sign-in?message=provider-unavailable'));
  try {
    const supabase = createSupabaseRouteClient(request, response);
    const next = safeReturnPath(request.nextUrl.searchParams.get('next') ?? undefined);
    const callbackUrl = appUrl('/auth/callback');
    callbackUrl.searchParams.set('next', next);
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl.toString() } });
    if (error || !data.url) return response;
    const redirect = NextResponse.redirect(data.url);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  } catch {
    return response;
  }
}
