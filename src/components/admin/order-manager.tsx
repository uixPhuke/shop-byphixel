'use client';

import { useState } from 'react';

export function OrderManager({ order }: { order: { id: string; status: string; paymentStatus: string; totalMinor: number; currency: string } }) {
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState('');
  async function update(status: string, tracking?: { carrier: string; trackingNumber: string; trackingUrl: string }) {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/admin/orders/${order.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status, ...tracking }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Order update failed.');
      setNotice('Order updated. Refreshing…'); window.location.reload();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Order update failed.'); }
    finally { setBusy(false); }
  }
  async function refund() {
    setBusy(true); setError(''); setNotice('');
    try {
      const digits = new Intl.NumberFormat('en', { style: 'currency', currency: order.currency }).resolvedOptions().maximumFractionDigits;
      const amountMinor = amount ? Math.round(Number(amount) * (10 ** (digits ?? 2))) : undefined;
      if (amount && (!Number.isFinite(amountMinor) || !amountMinor || amountMinor < 1)) throw new Error('Enter a positive refund amount.');
      const response = await fetch(`/api/admin/orders/${order.id}/refund`, { method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': crypto.randomUUID() }, body: JSON.stringify({ amountMinor, reason: 'Admin requested refund' }) });
      const result = await response.json() as { status?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Refund failed.');
      setNotice(`Refund status: ${result.status ?? 'pending'}. Refreshing…`); window.location.reload();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Refund failed.'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6 border-t border-line pt-6">
    {error && <p role="alert" className="text-xs text-danger">{error}</p>}{notice && <p role="status" className="text-xs text-success">{notice}</p>}
    {order.status === 'paid' && <button disabled={busy} onClick={() => void update('processing')} className="border border-accent px-4 py-3 text-xs text-accent disabled:opacity-50">Mark processing</button>}
    {order.status === 'processing' && <form onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); void update('shipped', { carrier: String(data.get('carrier')), trackingNumber: String(data.get('trackingNumber')), trackingUrl: String(data.get('trackingUrl')) }); }} className="grid gap-3 border border-line p-4 sm:grid-cols-3"><label className="text-xs text-muted">Carrier<input required name="carrier" className="mt-2 w-full border border-line bg-surface p-3 text-sm text-paper" /></label><label className="text-xs text-muted">Tracking number<input required name="trackingNumber" className="mt-2 w-full border border-line bg-surface p-3 text-sm text-paper" /></label><label className="text-xs text-muted">HTTPS tracking URL<input required type="url" name="trackingUrl" pattern="https://.*" className="mt-2 w-full border border-line bg-surface p-3 text-sm text-paper" /></label><button disabled={busy} className="border border-accent px-4 py-3 text-xs text-accent sm:col-span-3">Save shipment and notify customer</button></form>}
    {order.status === 'shipped' && <button disabled={busy} onClick={() => void update('delivered')} className="border border-line px-4 py-3 text-xs hover:border-accent disabled:opacity-50">Mark delivered</button>}
    {['paid', 'partially_refunded'].includes(order.paymentStatus) && <div className="flex flex-wrap items-end gap-3 border border-line p-4"><label className="text-xs text-muted">Refund amount (leave blank for remaining balance)<input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-2 block w-56 border border-line bg-surface p-3 text-sm text-paper" /></label><button disabled={busy} onClick={() => void refund()} className="bg-danger px-4 py-3 text-xs font-semibold text-ink disabled:opacity-50">Issue Stripe refund</button></div>}
  </div>;
}
