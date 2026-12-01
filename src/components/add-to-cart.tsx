'use client';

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
    <label className="block text-xs text-muted" htmlFor="product-variant">Select an option</label>
    <select id="product-variant" value={variantId} onChange={(event) => setVariantId(event.target.value)} className="w-full border border-line bg-surface px-4 py-3 text-sm" disabled={!available.length}>
      {!available.length && <option value="">No variants currently available</option>}
      {variants.map((variant) => <option key={variant.id} value={variant.id} disabled={variant.priceMinor === null || (variant.availableQuantity ?? 0) < 1}>{variant.title}{Object.values(variant.optionValues).length ? ` · ${Object.values(variant.optionValues).join(' / ')}` : ''} · {formatMoneyMinor(variant.priceMinor, variant.currency) ?? 'Choose a market'}{(variant.availableQuantity ?? 0) < 1 ? ' · Sold out' : ''}</option>)}
    </select>
    <button type="button" disabled={busy || !selected || !available.length} onClick={() => void add()} className="w-full bg-accent px-5 py-4 text-sm font-semibold text-ink hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Adding…' : 'Add to bag'}</button>
    {message && <p role={error ? 'alert' : 'status'} className={`text-xs ${error ? 'text-danger' : 'text-success'}`}>{message}</p>}
    <p className="text-[11px] leading-5 text-muted">Secure hosted checkout. Payment details never pass through byphixel.</p>
  </div>;
}
