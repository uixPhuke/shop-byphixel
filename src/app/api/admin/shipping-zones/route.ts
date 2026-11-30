import { and, eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/db';
import { adminAuditEvents, markets, shippingZones } from '@/db/schema';
import { authorizeStaffRequest } from '@/modules/admin/http';
import { parseMajorToMinor } from '@/modules/pricing/money';
import { shippingZoneSchema } from '@/modules/admin/operations-validation';

export const runtime = 'nodejs';
export async function POST(request: NextRequest) {
  const auth = await authorizeStaffRequest(request, 'admin');
  if ('response' in auth) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = shippingZoneSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the shipping zone.' }, { status: 400 });
  try {
    const db = getDb();
    const [market] = await db.select().from(markets).where(and(eq(markets.id, parsed.data.marketId), eq(markets.status, 'active'))).limit(1);
    if (!market || market.currency !== parsed.data.currency || parsed.data.countries.some((country) => !market.countries.includes(country))) return NextResponse.json({ error: 'Choose a matching active market and countries assigned to it.' }, { status: 400 });
    const [existingZones] = await db.select({ id: shippingZones.id }).from(shippingZones).where(and(eq(shippingZones.marketId, market.id), eq(shippingZones.active, true))).limit(1);
    if (parsed.data.active && existingZones) {
      const current = await db.select().from(shippingZones).where(and(eq(shippingZones.marketId, market.id), eq(shippingZones.active, true)));
      const overlap = current.some((zone) => {
        const sharedCountries = parsed.data.countries.filter((country) => zone.countries.includes(country));
        return sharedCountries.length > 0 && (!parsed.data.regionCodes.length || !zone.regionCodes.length || parsed.data.regionCodes.some((region) => zone.regionCodes.includes(region)));
      });
      if (overlap) return NextResponse.json({ error: 'This zone overlaps an active shipping zone in the same market.' }, { status: 409 });
    }
    const rateMinor = parseMajorToMinor(parsed.data.rate, market.currency);
    const minSubtotalMinor = parseMajorToMinor(parsed.data.minSubtotal, market.currency);
    const [zone] = await db.transaction(async (tx) => {
      const created = await tx.insert(shippingZones).values({ ...parsed.data, rateMinor, minSubtotalMinor }).returning({ id: shippingZones.id, name: shippingZones.name });
      if (created[0]) await tx.insert(adminAuditEvents).values({ actorUserId: auth.access.userId, action: 'shipping_zone.created', targetType: 'shipping_zone', targetId: created[0].id });
      return created;
    });
    return NextResponse.json(zone, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Shipping zone could not be created.' }, { status: 400 }); }
}
