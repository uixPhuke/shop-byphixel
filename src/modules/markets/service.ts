import 'server-only';
import { and, asc, eq } from 'drizzle-orm';
import { cookies, headers } from 'next/headers';
import { getDb } from '@/db';
import { markets } from '@/db/schema';

const marketCookieName = 'byphixel-market';

function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export async function listActiveMarkets() {
  if (!databaseConfigured()) return [];
  return getDb().select().from(markets).where(eq(markets.status, 'active')).orderBy(asc(markets.name));
}

export async function listAllMarkets() {
  if (!databaseConfigured()) return [];
  return getDb().select().from(markets).orderBy(asc(markets.name));
}

export async function getMarketByCode(code: string) {
  if (!databaseConfigured()) return null;
  const [market] = await getDb().select().from(markets)
    .where(and(eq(markets.code, code), eq(markets.status, 'active')))
    .limit(1);
  return market ?? null;
}

export async function getSelectedMarket() {
  const cookieStore = await cookies();
  const marketCode = cookieStore.get(marketCookieName)?.value;
  return marketCode ? getMarketByCode(marketCode) : null;
}

export async function getSuggestedMarket() {
  const countryCode = (await headers()).get('x-vercel-ip-country')?.toUpperCase();
  if (!countryCode || !databaseConfigured()) return null;
  const activeMarkets = await listActiveMarkets();
  return activeMarkets.find((market) => market.countries.includes(countryCode)) ?? null;
}

export { marketCookieName };
