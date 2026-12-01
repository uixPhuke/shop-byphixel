import type { Metadata } from 'next';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { StoreHeader } from '@/components/store-header';
import { getDb } from '@/db';
import { orders } from '@/db/schema';
import { getStripeCheckoutSession } from '@/lib/stripe';
import { StoreFooter } from '@/components/store-footer';

export const metadata: Metadata = { title: 'Order update', robots: { index: false, follow: false } };
export default async function CheckoutSuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id: sessionId } = await searchParams;
  let status: 'paid' | 'pending' | 'invalid' = 'invalid';
  let orderNumber = '';
  if (sessionId && /^cs_(test_|live_)?[a-zA-Z0-9]+$/.test(sessionId) && process.env.DATABASE_URL && process.env.STRIPE_SECRET_KEY) {
    try {
      const session = await getStripeCheckoutSession(sessionId);
      const metadata = session.metadata && typeof session.metadata === 'object' ? session.metadata as Record<string, unknown> : {};
      const orderId = typeof metadata.orderId === 'string' ? metadata.orderId : '';
      if (orderId) {
        const [order] = await getDb().select({ orderNumber: orders.orderNumber, paymentStatus: orders.paymentStatus }).from(orders).where(eq(orders.id, orderId)).limit(1);
        if (order) { orderNumber = order.orderNumber; status = order.paymentStatus === 'paid' ? 'paid' : 'pending'; }
      }
    } catch { /* Never trust the browser redirect; the signed webhook is authoritative. */ }
  }
  return <main id="main-content" tabIndex={-1} className="min-h-screen bg-ink text-paper"><StoreHeader returnTo="/" /><section className="mx-auto max-w-3xl px-5 py-16 text-center md:py-28"><p className="pixel-label mb-5 text-[10px] uppercase text-accent">Byphixel / Order desk</p><h1 className="dot-display text-5xl md:text-7xl">{status === 'paid' ? 'Thank you.' : status === 'pending' ? 'Confirming payment.' : 'No order found.'}</h1><p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-muted">{status === 'paid' ? 'Your order is confirmed. A receipt will be sent to your email.' : status === 'pending' ? 'Your payment is being confirmed. We will update your order as soon as the payment provider notifies us.' : 'We could not verify this checkout. If you completed payment, contact support with your receipt.'}</p>{orderNumber && <p className="mt-6 font-mono text-xs text-accent">ORDER {orderNumber}</p>}<Link href="/shop" className="mt-10 inline-flex border border-accent px-5 py-3 text-xs uppercase text-accent hover:bg-accent hover:text-ink">Back to the shop</Link></section><StoreFooter /></main>;
}
