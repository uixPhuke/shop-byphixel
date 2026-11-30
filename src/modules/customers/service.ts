import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function getCustomerIdentity() {
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.auth.getClaims();
    if (error || !data?.claims || typeof data.claims.sub !== 'string') return null;
    return { userId: data.claims.sub, email: typeof data.claims.email === 'string' ? data.claims.email : null };
  } catch { return null; }
}
