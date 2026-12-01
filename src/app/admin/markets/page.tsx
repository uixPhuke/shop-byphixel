import { requireAdminPage } from '@/modules/admin/access';
import { listAllMarkets } from '@/modules/markets/service';
import { MarketManager } from '@/components/admin/market-manager';

export const metadata = { title: 'Markets' };

export default async function AdminMarketsPage() {
  await requireAdminPage();
  const markets = await listAllMarkets();
  return (
    <>
      <p className="pixel-label mb-3 text-[10px] uppercase text-accent">Configuration / India launch</p>
      <h1 className="mb-2 text-3xl tracking-tight md:text-4xl">India market · INR</h1>
      <p className="mb-8 max-w-2xl text-sm leading-6 text-muted">Configure the India market in INR. International market activation is disabled for this launch; product prices are entered directly and never converted automatically.</p>
      <MarketManager initialMarkets={markets.map((market) => ({
        id: market.id,
        code: market.code,
        name: market.name,
        currency: market.currency,
        countries: market.countries,
        status: market.status,
      }))} />
    </>
  );
}
