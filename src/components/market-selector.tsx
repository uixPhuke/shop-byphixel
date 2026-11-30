import type { markets } from '@/db/schema';

type Market = typeof markets.$inferSelect;

export function MarketSelector({ markets: availableMarkets, selected, suggested, returnTo }: { markets: Market[]; selected: Market | null; suggested: Market | null; returnTo: string }) {
  if (!availableMarkets.length) return <span className="font-mono text-[10px] uppercase tracking-wide text-muted">India · INR setup in progress</span>;

  return (
    <form action="/api/market" method="post" className="flex items-center gap-2">
      <label className="sr-only" htmlFor="store-market">Market and currency</label>
      <input type="hidden" name="next" value={returnTo} />
      <select id="store-market" name="marketCode" defaultValue={selected?.code ?? ''} required className="max-w-36 border border-line bg-ink px-2 py-2 text-[10px] uppercase tracking-wide text-muted focus-visible:border-lime md:max-w-48 md:px-3 md:text-xs">
        {!selected && <option value="" disabled>{suggested ? `Suggested: ${suggested.code} · ${suggested.currency}` : 'Select market'}</option>}
        {availableMarkets.map((market) => <option key={market.id} value={market.code}>{market.name} · {market.currency}</option>)}
      </select>
      <button className="border border-line px-2 py-2 text-[10px] uppercase tracking-wide transition-colors hover:border-lime hover:text-lime focus-visible:border-lime md:px-3 md:text-xs">Set</button>
    </form>
  );
}
