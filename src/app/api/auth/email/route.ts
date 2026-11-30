import { NextResponse, type NextRequest } from 'next/server';
import { appUrl, hasSameOrigin } from '@/lib/security/origin';
import { createSupabaseRouteClient } from '@/lib/supabase/route';
import { emailAuthSchema, safeReturnPath } from '@/lib/validation/auth';
import { enforceRateLimit, identityRateKey, requestRateKey } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return new NextResponse('Forbidden', { status: 403 });
  if (!await enforceRateLimit(requestRateKey(request, 'auth-email'), 8, 900)) return NextResponse.redirect(appUrl('/sign-in?message=try-later'), 303);

  const form = await request.formData();
  const parsed = emailAuthSchema.safeParse({
    email: form.get('email'),
    password: form.get('password'),
    intent: form.get('intent'),
    returnTo: form.get('next'),
  });
  if (!parsed.success) return NextResponse.redirect(appUrl('/sign-in?message=invalid-request'), 303);
  if (!await enforceRateLimit(identityRateKey('auth-email', parsed.data.email), 8, 900)) return NextResponse.redirect(appUrl('/sign-in?message=try-later'), 303);

  const { email, password, intent } = parsed.data;
  const returnTo = safeReturnPath(parsed.data.returnTo);
  const response = NextResponse.redirect(appUrl(intent === 'sign-up' ? '/sign-in?message=check-email' : returnTo), 303);
  const supabase = createSupabaseRouteClient(request, response);
  const result = intent === 'sign-up'
    ? await supabase.auth.signUp({ email: email.trim().toLowerCase(), password, options: { emailRedirectTo: appUrl('/auth/callback').toString() } })
    : await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });

  if (result.error) return NextResponse.redirect(appUrl('/sign-in?message=auth-failed'), 303);
  return response;
}
