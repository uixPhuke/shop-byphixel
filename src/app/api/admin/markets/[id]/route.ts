import { eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/db';
import { markets, productVariantPrices } from '@/db/schema';
import { authorizeStaffRequest } from '@/modules/admin/http';
import { writeAdminAudit } from '@/modules/admin/audit';
import { listActiveMarkets } from '@/modules/markets/service';
import { isValidCurrency, marketInputSchema } from '@/modules/markets/validation';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeStaffRequest(request, 'admin');
  if ('response' in auth) return auth.response;
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = marketInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the market fields.' }, { status: 400 });
  if (!isValidCurrency(parsed.data.currency)) return NextResponse.json({ error: 'Use a supported ISO currency code.' }, { status: 400 });

  const [currentMarket] = await getDb().select({ currency: markets.currency }).from(markets).where(eq(markets.id, id)).limit(1);
  if (!currentMarket) return NextResponse.json({ error: 'Market not found.' }, { status: 404 });
  if (currentMarket.currency !== parsed.data.currency) {
    const [existingPrice] = await getDb().select({ id: productVariantPrices.id }).from(productVariantPrices)
      .where(eq(productVariantPrices.marketId, id)).limit(1);
    if (existingPrice) return NextResponse.json({ error: 'This market already has product prices. Create a new market instead of changing its currency.' }, { status: 409 });
  }

  if (parsed.data.status === 'active') {
    const activeMarkets = await listActiveMarkets();
    const existingCountries = new Set(activeMarkets.filter((market) => market.id !== id).flatMap((market) => market.countries));
    const overlap = parsed.data.countries.find((country) => existingCountries.has(country));
    if (overlap) return NextResponse.json({ error: `${overlap} already belongs to an active market.` }, { status: 409 });
  }

  try {
    const updated = await getDb().transaction(async (tx) => {
      const [market] = await tx.update(markets).set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(markets.id, id)).returning({ id: markets.id, code: markets.code });
      if (!market) return null;
      await writeAdminAudit(tx, { actorUserId: auth.access.userId, action: 'market.updated', targetType: 'market', targetId: market.id, details: { code: market.code, status: parsed.data.status } });
      return market;
    });
    if (!updated) return NextResponse.json({ error: 'Market not found.' }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'That market code already exists.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Market could not be updated.' }, { status: 500 });
  }
}
