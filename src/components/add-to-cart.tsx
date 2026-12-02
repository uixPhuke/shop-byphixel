'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatMoneyMinor } from '@/modules/pricing/money';

type Variant = { id: string; title: string; sku: string; priceMinor: number | null; currency: string | null; availableQuantity: number | null; optionValues: Record<string, string> };

export function AddToCart({ variants }: { variants: Variant[] }) {
  const available = variants.filter((variant) => variant.priceMinor !== null && (variant.availableQuantity ?? 0) > 0);
  const [variantId, setVariantId] = useState(available[0]?.id ?? '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const selected = variants.find((variant) => variant.id === variantId);
  async function add() {
    if (!selected) return;
    setBusy(true); setMessage(''); setError(false);
    try {
      const response = await fetch('/api/cart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'add', variantId: selected.id, quantity: 1 }) });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error ?? 'Item could not be added.');
      setMessage('Added to your bag.');
    } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Item could not be added.'); setError(true); }
    finally { setBusy(false); }
  }
  if (!variants.length) return <p className="mt-7 border border-line px-4 py-3 text-sm text-muted">This item is currently unavailable.</p>;
  return <div className="mt-7 space-y-3">
    <fieldset className="variant-picker">
      <legend>Choose an option</legend>
      {variants.map(variant => {
        const soldOut = variant.priceMinor === null || (variant.availableQuantity ?? 0) < 1;
        return <label key={variant.id}>
          <input type="radio" name="variant" value={variant.id} checked={variantId === variant.id} disabled={busy || soldOut}
            onChange={() => { setVariantId(variant.id); setMessage(''); }} />
          <span>{variant.title}{soldOut && ' · Unavailable'}</span>
        </label>;
      })}
    </fieldset>
    {selected && <p className="text-sm">{formatMoneyMinor(selected.priceMinor, selected.currency)} · {Object.values(selected.optionValues).join(' / ') || selected.title}</p>}
    <button type="button" disabled={busy || !selected || !available.length} onClick={() => void add()} className="w-full bg-accent px-5 py-4 text-sm font-semibold text-ink hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Adding…' : 'Add to bag'}</button>
    {message && <p role={error ? 'alert' : 'status'} className={`text-xs ${error ? 'text-danger' : 'text-success'}`}>{message} {!error && <Link href="/cart" className="underline">View bag →</Link>}</p>}
    <p className="text-[11px] leading-5 text-muted">Secure hosted checkout. Payment details never pass through byphixel.</p>
  </div>;
}
