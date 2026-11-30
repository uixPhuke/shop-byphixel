import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { hasSameOrigin } from '@/lib/security/origin';
import { getStaffAccess, type StaffAccess } from './access';
import { enforceRateLimit, identityRateKey, requestRateKey } from '@/lib/security/rate-limit';

export async function authorizeStaffRequest(request: NextRequest, requiredRole: 'staff' | 'admin' = 'staff') {
  if (!hasSameOrigin(request)) return { response: new NextResponse('Forbidden', { status: 403 }) } as const;
  if (!await enforceRateLimit(requestRateKey(request, 'admin-api'), 120, 60)) return { response: NextResponse.json({ error: 'Too many administrative requests.' }, { status: 429 }) } as const;
  let access: StaffAccess | null;
  try {
    access = await getStaffAccess();
  } catch {
    return { response: NextResponse.json({ error: 'Authorization is temporarily unavailable.' }, { status: 503 }) } as const;
  }
  if (!access) return { response: NextResponse.json({ error: 'Sign in with a staff account to continue.' }, { status: 401 }) } as const;
  if (!await enforceRateLimit(identityRateKey('admin-api', access.userId), 120, 60)) return { response: NextResponse.json({ error: 'Too many administrative requests.' }, { status: 429 }) } as const;
  if (requiredRole === 'admin' && access.role !== 'admin') return { response: NextResponse.json({ error: 'Admin access is required.' }, { status: 403 }) } as const;
  return { access } as const;
}
