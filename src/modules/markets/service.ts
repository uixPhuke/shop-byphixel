import 'server-only';
import { and, asc, eq } from 'drizzle-orm';
import { cookies, headers } from 'next/headers';
import { getDb } from '@/db';
import { markets } from '@/db/schema';
import { indiaLaunchMarket, isIndiaLaunchMarket } from './policy';

const marketCookieName = 'byphixel-market';

function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export async function listActiveMarkets() {
  if (!databaseConfigured()) return [];
  const rows = await getDb().select().from(markets).where(and(eq(markets.status, 'active'), eq(markets.code, indiaLaunchMarket.code), eq(markets.currency, indiaLaunchMarket.currency))).orderBy(asc(markets.name));
  return rows.filter(isIndiaLaunchMarket);
}

export async function listAllMarkets() {
  if (!databaseConfigured()) return [];
  return getDb().select().from(markets).orderBy(asc(markets.name));
}

export async function listIndiaMarketsForPricing() {
  if (!databaseConfigured()) return [];
  const rows = await getDb().select().from(markets)
    .where(and(eq(markets.code, indiaLaunchMarket.code), eq(markets.currency, indiaLaunchMarket.currency)))
    .orderBy(asc(markets.name));
  return rows.filter((market) => market.status !== 'disabled' && market.countries.length === 1 && market.countries[0] === 'IN');
}

export async function getMarketByCode(code: string) {
  if (!databaseConfigured() || code.toUpperCase() !== indiaLaunchMarket.code) return null;
  const normalizedCode = code.toUpperCase();
  const [market] = await getDb().select().from(markets)
    .where(and(eq(markets.code, normalizedCode), eq(markets.status, 'active')))
    .limit(1);
  return market && isIndiaLaunchMarket(market) ? market : null;
}

export async function getSelectedMarket() {
  const cookieStore = await cookies();
  const marketCode = cookieStore.get(marketCookieName)?.value;
  const selected = marketCode ? await getMarketByCode(marketCode) : null;
  return selected ?? getMarketByCode(indiaLaunchMarket.code);
}

export async function getSuggestedMarket() {
  const countryCode = (await headers()).get('x-vercel-ip-country')?.toUpperCase();
  if (!countryCode || !databaseConfigured()) return null;
  const activeMarkets = await listActiveMarkets();
  return activeMarkets.find((market) => market.countries.includes(countryCode)) ?? null;
}

export { marketCookieName };
