import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { eq, desc } from 'drizzle-orm';
import { CustomerAddresses } from '@/components/customer-addresses';
import { StoreHeader } from '@/components/store-header';
import { getDb } from '@/db';
import { customerAddresses, orders } from '@/db/schema';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatMoneyMinor } from '@/modules/pricing/money';
import { StoreFooter } from '@/components/store-footer';

export const metadata: Metadata = { title: 'Your account', robots: { index: false, follow: false } };
export default async function AccountPage() {
  let userId = ''; let email = '';
  try { const auth = await createSupabaseServerClient(); const { data } = await auth.auth.getClaims(); userId = typeof data?.claims?.sub === 'string' ? data.claims.sub : ''; email = typeof data?.claims?.email === 'string' ? data.claims.email : ''; } catch { /* Redirect unauthenticated shoppers below. */ }
  if (!userId) redirect('/sign-in?next=%2Faccount');
  const db = getDb();
  const [addressRows, orderRows] = await Promise.all([
    db.select().from(customerAddresses).where(eq(customerAddresses.userId, userId)).orderBy(desc(customerAddresses.isDefault)),
    db.select({ id: orders.id, orderNumber: orders.orderNumber, status: orders.status, paymentStatus: orders.paymentStatus, totalMinor: orders.totalMinor, currency: orders.currency, createdAt: orders.createdAt }).from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)).limit(50),
  ]);
  return <main id="main-content" tabIndex={-1} className="min-h-screen bg-ink text-ivory"><StoreHeader returnTo="/account" /><section className="mx-auto max-w-[1200px] px-5 pb-20 md:px-10"><p className="pixel-label mb-3 text-[10px] uppercase text-lime">Byphixel / Account</p><h1 className="serif-display text-5xl md:text-7xl">Your studio shelf.</h1><p className="mt-3 text-sm text-muted">{email}</p><div className="mt-10 grid gap-12"><section><div className="mb-4 flex items-end justify-between"><h2 className="text-xl">Order history</h2><Link href="/shop" className="text-xs text-muted hover:text-lime">Back to the shop</Link></div><div className="space-y-2">{orderRows.map((order) => <article key={order.id} className="flex flex-wrap justify-between gap-3 border border-line px-4 py-4"><div><p className="font-mono text-xs text-lime">{order.orderNumber}</p><p className="mt-1 text-[10px] capitalize text-muted">{order.createdAt.toLocaleDateString('en', { dateStyle: 'medium' })} · {order.status.replaceAll('_', ' ')}</p></div><p className="text-sm">{formatMoneyMinor(order.totalMinor, order.currency)}</p></article>)}{!orderRows.length && <p className="border border-line p-5 text-xs text-muted">Your orders will appear here.</p>}</div></section><CustomerAddresses addresses={addressRows} /></div></section><StoreFooter /></main>;
}
