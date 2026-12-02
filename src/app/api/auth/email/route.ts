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
  const formPage = form.get('intent') === 'sign-up' ? '/sign-up' : '/sign-in';
  const destination = form.get('next');
  const returnTo = safeReturnPath(typeof destination === 'string' ? destination : undefined);
  function feedback(message: string, path = formPage) {
    const url = appUrl(path);
    url.searchParams.set('message', message);
    url.searchParams.set('next', returnTo);
    return NextResponse.redirect(url, 303);
  }
  if (!parsed.success) return feedback('invalid-request');
  if (!await enforceRateLimit(identityRateKey('auth-email', parsed.data.email), 8, 900)) return feedback('try-later');

  const { password, intent } = parsed.data;
  const email = parsed.data.email.trim().toLowerCase();
  const response = intent === 'sign-up' ? feedback('check-email', '/sign-in') : NextResponse.redirect(appUrl(returnTo), 303);
  try {
    const supabase = createSupabaseRouteClient(request, response);
    const callback = appUrl('/auth/callback');
    callback.searchParams.set('next', returnTo);
    const result = intent === 'sign-up'
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: callback.toString() } })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) return feedback('auth-failed');
    return response;
  } catch {
    return feedback('email-unavailable');
  }
}
