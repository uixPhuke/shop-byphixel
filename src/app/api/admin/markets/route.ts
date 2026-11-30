import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/db';
import { markets } from '@/db/schema';
import { authorizeStaffRequest } from '@/modules/admin/http';
import { writeAdminAudit } from '@/modules/admin/audit';
import { listActiveMarkets } from '@/modules/markets/service';
import { isValidCurrency, marketInputSchema } from '@/modules/markets/validation';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const auth = await authorizeStaffRequest(request, 'admin');
  if ('response' in auth) return auth.response;
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = marketInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the market fields.' }, { status: 400 });
  if (!isValidCurrency(parsed.data.currency)) return NextResponse.json({ error: 'Use a supported ISO currency code.' }, { status: 400 });

  if (parsed.data.status === 'active') {
    const activeMarkets = await listActiveMarkets();
    const existingCountries = new Set(activeMarkets.flatMap((market) => market.countries));
    const overlap = parsed.data.countries.find((country) => existingCountries.has(country));
    if (overlap) return NextResponse.json({ error: `${overlap} already belongs to an active market.` }, { status: 409 });
  }

  try {
    const created = await getDb().transaction(async (tx) => {
      const [market] = await tx.insert(markets).values(parsed.data).returning({ id: markets.id, code: markets.code });
      if (!market) throw new Error('Market could not be created.');
      await writeAdminAudit(tx, { actorUserId: auth.access.userId, action: 'market.created', targetType: 'market', targetId: market.id, details: { code: market.code } });
      return market;
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'That market code already exists.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Market could not be created.' }, { status: 500 });
  }
}
