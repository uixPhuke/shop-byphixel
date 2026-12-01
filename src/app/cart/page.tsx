import type { Metadata } from 'next';
import { StoreHeader } from '@/components/store-header';
import { CartClient } from '@/components/cart-client';
import { getCartSnapshot } from '@/modules/cart/service';
import { StoreFooter } from '@/components/store-footer';

export const metadata: Metadata = { title: 'Your bag', robots: { index: false, follow: false } };
export default async function CartPage() {
  let snapshot: Awaited<ReturnType<typeof getCartSnapshot>> | null = null;
  try { snapshot = await getCartSnapshot(); } catch { /* Market selection is required before cart activity. */ }
  return <main id="main-content" tabIndex={-1} className="min-h-screen bg-ink text-ivory"><StoreHeader returnTo="/cart" /><section className="mx-auto max-w-[1440px] px-5 pb-20 md:px-10"><p className="pixel-label mb-3 text-[10px] uppercase text-lime">Shop / Your bag</p><h1 className="serif-display mb-8 text-5xl md:text-7xl">A few good things.</h1>
    {snapshot ? <CartClient lines={snapshot.lines} subtotalMinor={snapshot.subtotalMinor} currency={snapshot.market.currency} marketName={snapshot.market.name} discountCode={snapshot.discount?.code ?? null} checkoutEnabled={process.env.CHECKOUT_ENABLED === 'true'} /> : <div className="border border-line p-6"><p className="text-sm text-muted">India launch pricing is being prepared. Your bag and checkout will be ready as products and delivery details go live.</p><p className="mt-3 text-xs text-muted">The store currently serves India and displays prices in INR.</p></div>}
  </section><StoreFooter /></main>;
}
