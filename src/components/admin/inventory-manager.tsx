'use client';

import { useState } from 'react';

type Row = { variantId: string; sku: string; productTitle: string; variantTitle: string; available: number; reserved: number };
export function InventoryManager({ rows }: { rows: Row[] }) {
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  async function adjust(row: Row) {
    const delta = Number(quantities[row.variantId]);
    if (!Number.isInteger(delta) || delta === 0 || !reasons[row.variantId]?.trim()) { setError('Enter a non-zero whole unit change and a reason.'); return; }
    setBusy(row.variantId); setError(''); setMessage('');
    try {
      const response = await fetch(`/api/admin/inventory/${row.variantId}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ quantityDelta: delta, reason: reasons[row.variantId] }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Inventory update failed.');
      setMessage('Inventory adjusted.'); setQuantities((current) => ({ ...current, [row.variantId]: '' })); window.location.reload();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Inventory update failed.'); }
    finally { setBusy(null); }
  }
  return <div><p className="sr-only" role="status">{message}</p>{error && <p role="alert" className="mb-4 text-xs text-danger">{error}</p>}<div className="space-y-3">{rows.map((row) => <article key={row.variantId} className="grid gap-4 border border-line bg-surface p-4 md:grid-cols-[1fr_auto_auto_1fr_auto] md:items-center"><div><p className="text-sm">{row.productTitle}</p><p className="mt-1 text-xs text-muted">{row.variantTitle} · <span className="font-mono">{row.sku}</span></p></div><div><p className="font-mono text-lg">{row.available}</p><p className="text-[10px] uppercase text-muted">Available</p></div><div><p className="font-mono text-lg">{row.reserved}</p><p className="text-[10px] uppercase text-muted">Reserved</p></div><div className="grid grid-cols-2 gap-2"><label className="text-[10px] text-muted">Change units<input type="number" step="1" value={quantities[row.variantId] ?? ''} onChange={(event) => setQuantities({ ...quantities, [row.variantId]: event.target.value })} className="mt-1 w-full border border-line bg-ink px-3 py-2 text-sm text-paper" /></label><label className="text-[10px] text-muted">Reason<input value={reasons[row.variantId] ?? ''} onChange={(event) => setReasons({ ...reasons, [row.variantId]: event.target.value })} className="mt-1 w-full border border-line bg-ink px-3 py-2 text-sm text-paper" /></label></div><button disabled={busy !== null} onClick={() => void adjust(row)} className="border border-accent px-3 py-3 text-xs text-accent disabled:opacity-50">{busy === row.variantId ? 'Saving…' : 'Adjust'}</button></article>)}</div>{!rows.length && <p className="border border-line p-8 text-sm text-muted">Catalog variants will appear here as products are created.</p>}</div>;
}
