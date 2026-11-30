import 'server-only';
import { and, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { staffRoles } from '@/db/schema';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type StaffAccess = { userId: string; role: 'staff' | 'admin'; email: string | null };

export async function getStaffAccess(): Promise<StaffAccess | null> {
  if (!process.env.DATABASE_URL) return null;
  let claims: Record<string, unknown> | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getClaims();
    if (!error && data?.claims) claims = data.claims as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!claims) return null;
  const userId = claims.sub;
  if (typeof userId !== 'string') return null;

  const [role] = await getDb().select({ role: staffRoles.role }).from(staffRoles)
    .where(and(eq(staffRoles.userId, userId), eq(staffRoles.isActive, true)))
    .limit(1);
  if (!role) return null;
  return { userId, role: role.role, email: typeof claims.email === 'string' ? claims.email : null };
}

export async function requireStaffPage() {
  const access = await getStaffAccess();
  if (!access) redirect('/sign-in?next=%2Fadmin%2Fproducts');
  return access;
}

export async function requireAdminPage() {
  const access = await getStaffAccess();
  if (access?.role !== 'admin') redirect('/sign-in?next=%2Fadmin%2Fmarkets');
  return access;
}
