import { NextResponse, type NextRequest } from 'next/server';
import { appUrl, hasSameOrigin } from '@/lib/security/origin';
import { createSupabaseRouteClient } from '@/lib/supabase/route';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return new NextResponse('Forbidden', { status: 403 });
  const response = NextResponse.redirect(appUrl('/'), 303);
  const supabase = createSupabaseRouteClient(request, response);
  await supabase.auth.signOut();
  return response;
}
