'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { formatMoneyMinor } from '@/modules/pricing/money';
import { cloudinaryImageUrl } from '@/lib/cloudinary-url';

type CartLine = { variantId: string; productTitle: string; productSlug: string; heroImage: string | null; variantTitle: string; sku: string; optionValues: Record<string, string>; quantity: number; priceMinor: number; availableQuantity: number | null };
type Address = { name: string; line1: string; line2: string; city: string; region: string; postalCode: string; country: string };

export function CartClient({ lines, subtotalMinor, currency, marketName, discountCode, checkoutEnabled }: { lines: CartLine[]; subtotalMinor: number; currency: string; marketName: string; discountCode: string | null; checkoutEnabled: boolean }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [discount, setDiscount] = useState(discountCode ?? '');
  const [busy, setBusy] = useState(false);
  const [address, setAddress] = useState<Address>({ name: '', line1: '', line2: '', city: '', region: '', postalCode: '', country: 'IN' });

  async function mutate(payload: unknown) {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/cart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Cart could not be updated.');
      router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Cart could not be updated.'); }
    finally { setBusy(false); }
  }
  async function applyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/cart/discount', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: discount }) });
      const result = await response.json() as { code?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Code could not be applied.');
      setDiscount(result.code ?? discount); setNotice('Discount applied. It will be recalculated at checkout.'); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Discount could not be applied.'); }
    finally { setBusy(false); }
  }
  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': crypto.randomUUID() }, body: JSON.stringify({ email: new FormData(event.currentTarget).get('email'), shippingAddress: address }) });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error ?? 'Checkout could not be started.');
      window.location.assign(result.url);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Checkout could not be started.'); setBusy(false); }
  }
  return <div className="bag-layout grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
    <section aria-label="Cart items" className="space-y-3">{lines.map((line) => { const image = cloudinaryImageUrl(line.heroImage, 300); return <article key={line.variantId} className="flex flex-wrap items-center justify-between gap-4 border border-line bg-surface p-3 sm:p-4"><div className="flex min-w-0 items-center gap-4"><Link href={`/products/${line.productSlug}`} aria-label={`View ${line.productTitle}`} className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden border border-line bg-ink sm:w-24">{image ? <Image src={image} alt="" fill sizes="96px" className="object-cover" /> : <span aria-hidden="true" className="pixel-grid absolute inset-0" />}</Link><div className="min-w-0"><Link href={`/products/${line.productSlug}`} className="text-sm hover:text-accent">{line.productTitle}</Link><p className="mt-1 text-xs text-muted">{line.variantTitle}{Object.values(line.optionValues).length ? ` · ${Object.values(line.optionValues).join(' / ')}` : ''}</p><p className="mt-2 text-sm text-muted">{formatMoneyMinor(line.priceMinor, currency)} each</p></div></div><div className="ml-auto flex items-center gap-3"><div className="bag-quantity" aria-label={`Quantity for ${line.productTitle}`}><button type="button" aria-label={`Decrease quantity of ${line.productTitle}`} disabled={busy || line.quantity <= 1} onClick={() => void mutate({ action: 'quantity', variantId: line.variantId, quantity: line.quantity - 1 })}>−</button><span aria-live="polite">{line.quantity}</span><button type="button" aria-label={`Increase quantity of ${line.productTitle}`} disabled={busy || line.quantity >= Math.min(line.availableQuantity ?? 0, 20)} onClick={() => void mutate({ action: 'quantity', variantId: line.variantId, quantity: line.quantity + 1 })}>+</button></div><span className="min-w-16 text-right text-sm">{formatMoneyMinor(line.priceMinor * line.quantity, currency)}</span><button type="button" disabled={busy} onClick={() => void mutate({ action: 'remove', variantId: line.variantId })} className="px-2 py-2 text-xs text-muted underline underline-offset-4 hover:text-danger">Remove</button></div></article>; })}
      {!lines.length && <div className="pixel-grid border border-line p-10 text-center"><p className="pixel-label text-xs uppercase text-accent">Your bag is empty</p><Link href="/shop" className="mt-4 inline-block border-b border-accent pb-1 text-sm">Explore the collection</Link></div>}</section>
    <aside className="bag-summary h-fit border border-line p-5 md:p-7"><p className="pixel-label text-[10px] uppercase text-accent">Delivery / {marketName}</p><h2 className="mt-3 text-3xl">Order summary</h2><div className="mt-5 flex justify-between border-b border-line pb-4 text-sm"><span className="text-muted">Subtotal</span><span>{formatMoneyMinor(subtotalMinor, currency)}</span></div>{checkoutEnabled ? <div className="py-4 text-xs leading-5 text-muted">Shipping and tax are calculated for your destination before payment.</div> : lines.length ? <p role="status" className="py-4 text-xs leading-5 text-muted">Your bag is saved. Payment is not available yet. You can still apply a coupon and continue exploring.</p> : <div className="py-4 text-xs leading-5 text-muted">Shipping and tax are confirmed before payment.</div>}
      {!!lines.length && <form onSubmit={(event) => void applyCode(event)} className="flex gap-2 border-t border-line py-4"><label htmlFor="discount-code" className="sr-only">Discount code</label><input id="discount-code" value={discount} onChange={(event) => setDiscount(event.target.value.toUpperCase())} placeholder="Enter coupon code" className="min-w-0 flex-1 border border-line bg-surface px-3 py-2 text-xs" /><button disabled={busy || !discount.trim()} className="border border-line px-3 text-xs hover:border-accent disabled:opacity-50">Apply</button></form>}
      {error && <p role="alert" className="mb-4 text-xs text-danger">{error}</p>}{notice && <p role="status" className="mb-4 text-xs text-success">{notice}</p>}
      {checkoutEnabled && !!lines.length && <form onSubmit={(event) => void checkout(event)} className="space-y-3 border-t border-line pt-5"><p className="pixel-label mb-3 text-[10px] uppercase text-accent">India delivery details</p><label className="block text-xs text-muted">Email<input required type="email" name="email" maxLength={320} autoComplete="email" className="mt-1 w-full border border-line bg-surface px-3 py-3 text-sm text-paper" /></label>
        <label className="block text-xs text-muted">Full name<input required value={address.name} onChange={(event) => setAddress({ ...address, name: event.target.value })} autoComplete="name" className="mt-1 w-full border border-line bg-surface px-3 py-3 text-sm text-paper" /></label>
        <label className="block text-xs text-muted">Address<input required value={address.line1} onChange={(event) => setAddress({ ...address, line1: event.target.value })} autoComplete="address-line1" className="mt-1 w-full border border-line bg-surface px-3 py-3 text-sm text-paper" /></label>
        <label className="block text-xs text-muted">Apartment, suite, etc. (optional)<input value={address.line2} onChange={(event) => setAddress({ ...address, line2: event.target.value })} autoComplete="address-line2" className="mt-1 w-full border border-line bg-surface px-3 py-3 text-sm text-paper" /></label>
        <div className="grid grid-cols-2 gap-3"><label className="block text-xs text-muted">City<input required value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} autoComplete="address-level2" className="mt-1 w-full border border-line bg-surface px-3 py-3 text-sm text-paper" /></label><label className="block text-xs text-muted">Region / state<input required value={address.region} onChange={(event) => setAddress({ ...address, region: event.target.value })} autoComplete="address-level1" className="mt-1 w-full border border-line bg-surface px-3 py-3 text-sm text-paper" /></label></div>
        <div className="grid grid-cols-2 gap-3"><label className="block text-xs text-muted">PIN code<input required inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} value={address.postalCode} onChange={(event) => setAddress({ ...address, postalCode: event.target.value.replace(/\D/g, '').slice(0, 6) })} autoComplete="postal-code" className="mt-1 w-full border border-line bg-surface px-3 py-3 text-sm text-paper" /></label><label className="block text-xs text-muted">Country<input required readOnly value="India" autoComplete="country-name" className="mt-1 w-full border border-line bg-surface px-3 py-3 text-sm text-paper" /></label></div>
        <button disabled={busy} className="mt-2 w-full bg-accent px-4 py-4 text-sm font-semibold text-ink disabled:opacity-50">{busy ? 'Preparing secure checkout…' : 'Continue to secure payment'}</button>
        <p className="text-center text-[11px] leading-5 text-muted">You’ll review shipping and tax before payment. Card details are entered on Stripe.</p>
      </form>}
      <Link href="/shop" className="bag-continue">Continue exploring <span aria-hidden="true">↗</span></Link>
    </aside>
  </div>;
}
