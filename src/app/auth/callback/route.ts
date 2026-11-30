import { NextResponse, type NextRequest } from 'next/server';
import { appUrl } from '@/lib/security/origin';
import { createSupabaseRouteClient } from '@/lib/supabase/route';
import { safeReturnPath } from '@/lib/validation/auth';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const next = safeReturnPath(request.nextUrl.searchParams.get('next') ?? undefined);
  const response = NextResponse.redirect(appUrl(code ? next : '/sign-in?message=auth-failed'));
  if (!code) return response;
  const supabase = createSupabaseRouteClient(request, response);
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(appUrl('/sign-in?message=auth-failed'));
  return response;
}
