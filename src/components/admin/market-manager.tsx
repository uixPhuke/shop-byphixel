'use client';

import { useState, type FormEvent } from 'react';

type Market = { id: string; code: string; name: string; currency: string; countries: string[]; status: 'draft' | 'active' | 'disabled' };

export function MarketManager({ initialMarkets }: { initialMarkets: Market[] }) {
  const [markets, setMarkets] = useState(initialMarkets);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const form = new FormData(event.currentTarget);
    const formElement = event.currentTarget;
    const payload = {
      code: String(form.get('code') ?? '').trim().toUpperCase(),
      name: String(form.get('name') ?? '').trim(),
      currency: String(form.get('currency') ?? '').trim().toUpperCase(),
      countries: String(form.get('countries') ?? '').split(',').map((code) => code.trim().toUpperCase()).filter(Boolean),
      status: String(form.get('status') ?? 'draft'),
    };
    try {
      const response = await fetch('/api/admin/markets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json() as Market | { error?: string };
      if (!response.ok) throw new Error('error' in result ? result.error ?? 'Market could not be created.' : 'Market could not be created.');
      setMarkets((current) => [...current, result as Market].sort((left, right) => left.name.localeCompare(right.name)));
      setNotice('Market created. You can now set its product prices in the editor.');
      formElement.reset();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Market could not be created.');
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(market: Market) {
    const status = market.status === 'active' ? 'disabled' : 'active';
    const payload = { ...market, status };
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/admin/markets/${market.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Market could not be updated.');
      setMarkets((current) => current.map((item) => item.id === market.id ? { ...item, status } : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Market could not be updated.');
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.75fr)]">
      <section aria-labelledby="markets-list-heading">
        <h2 id="markets-list-heading" className="mb-4 text-xl">Configured markets</h2>
        {markets.length ? (
          <div className="divide-y divide-line border-y border-line">
            {markets.map((market) => (
              <div key={market.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div><div className="flex flex-wrap items-center gap-3"><strong>{market.name}</strong><span className="font-mono text-xs text-accent">{market.code} / {market.currency}</span><span className="font-mono text-[10px] uppercase text-muted">{market.status}</span></div><p className="mt-1 text-xs text-muted">{market.countries.join(', ')}</p></div>
                <button type="button" onClick={() => void setStatus(market)} className="w-fit border border-line px-3 py-2 text-xs hover:border-accent hover:text-accent focus-visible:border-accent">{market.status === 'active' ? 'Disable' : 'Activate'}</button>
              </div>
            ))}
          </div>
        ) : <p className="border border-line p-5 text-sm text-muted">No markets yet. Create one to start assigning regional prices.</p>}
      </section>

      <section className="h-fit border border-line bg-surface/50 p-5 md:p-7">
        <h2 className="mb-2 text-xl">India market setup</h2>
        <p className="mb-6 text-xs leading-5 text-muted">Create the India market as a draft first. Add INR prices and shipping zones, then activate it when launch settings are ready.</p>
        {error && <p role="alert" className="mb-4 border border-danger px-3 py-2 text-sm">{error}</p>}
        {notice && <p role="status" className="mb-4 border border-success px-3 py-2 text-sm">{notice}</p>}
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <label className="block text-xs text-muted">Market name<input name="name" required maxLength={120} defaultValue="India" placeholder="India" className="mt-2 w-full border border-line bg-ink px-3 py-3 text-sm text-paper" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-muted">Code<input name="code" required maxLength={32} defaultValue="IN" placeholder="IN" className="mt-2 w-full border border-line bg-ink px-3 py-3 font-mono text-sm uppercase text-paper" /></label>
            <label className="block text-xs text-muted">Currency<input name="currency" required maxLength={3} defaultValue="INR" placeholder="INR" className="mt-2 w-full border border-line bg-ink px-3 py-3 font-mono text-sm uppercase text-paper" /></label>
          </div>
          <label className="block text-xs text-muted">Country<input name="countries" required defaultValue="IN" placeholder="IN" className="mt-2 w-full border border-line bg-ink px-3 py-3 font-mono text-sm uppercase text-paper" /></label>
          <label className="block text-xs text-muted">Initial status<select name="status" defaultValue="draft" className="mt-2 w-full border border-line bg-ink px-3 py-3 text-sm text-paper"><option value="draft">Draft</option><option value="disabled">Disabled</option></select></label>
          <button disabled={saving} className="w-full bg-accent px-4 py-3 text-sm font-semibold text-ink disabled:opacity-60">{saving ? 'Saving…' : 'Create market'}</button>
        </form>
      </section>
    </div>
  );
}
