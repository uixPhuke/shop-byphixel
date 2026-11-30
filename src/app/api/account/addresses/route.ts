import { and, eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/db';
import { customerAddresses } from '@/db/schema';
import { hasSameOrigin } from '@/lib/security/origin';
import { enforceRateLimit, identityRateKey, requestRateKey } from '@/lib/security/rate-limit';
import { getCustomerIdentity } from '@/modules/customers/service';
import { addressInputSchema } from '@/modules/customers/validation';

export const runtime = 'nodejs';
export async function GET(request: NextRequest) {
  const identity = await getCustomerIdentity();
  if (!identity) return NextResponse.json({ error: 'Sign in to manage saved addresses.' }, { status: 401 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  if (!await enforceRateLimit([requestRateKey(request, 'account-addresses'), identityRateKey('account-addresses', identity.userId)], 60, 60)) return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  const rows = await getDb().select().from(customerAddresses).where(eq(customerAddresses.userId, identity.userId));
  return NextResponse.json(rows, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return new NextResponse('Forbidden', { status: 403 });
  const identity = await getCustomerIdentity();
  if (!identity) return NextResponse.json({ error: 'Sign in to save an address.' }, { status: 401 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  if (!await enforceRateLimit([requestRateKey(request, 'account-addresses'), identityRateKey('account-addresses', identity.userId)], 20, 60)) return NextResponse.json({ error: 'Too many address changes.' }, { status: 429 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = addressInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the address.' }, { status: 400 });
  try {
    const address = await getDb().transaction(async (tx) => {
      const existing = await tx.select({ id: customerAddresses.id }).from(customerAddresses).where(eq(customerAddresses.userId, identity.userId)).limit(1);
      const makeDefault = parsed.data.isDefault || existing.length === 0;
      if (makeDefault) await tx.update(customerAddresses).set({ isDefault: false, updatedAt: new Date() }).where(eq(customerAddresses.userId, identity.userId));
      const [created] = await tx.insert(customerAddresses).values({ ...parsed.data, isDefault: makeDefault, userId: identity.userId }).returning({ id: customerAddresses.id });
      return created;
    });
    return NextResponse.json(address, { status: 201 });
  } catch { return NextResponse.json({ error: 'Address could not be saved.' }, { status: 500 }); }
}

export async function DELETE(request: NextRequest) {
  if (!hasSameOrigin(request)) return new NextResponse('Forbidden', { status: 403 });
  const identity = await getCustomerIdentity();
  if (!identity) return NextResponse.json({ error: 'Sign in to manage saved addresses.' }, { status: 401 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  if (!await enforceRateLimit([requestRateKey(request, 'account-addresses'), identityRateKey('account-addresses', identity.userId)], 20, 60)) return NextResponse.json({ error: 'Too many address changes.' }, { status: 429 });
  const id = request.nextUrl.searchParams.get('id');
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Address ID is invalid.' }, { status: 400 });
  await getDb().delete(customerAddresses).where(and(eq(customerAddresses.id, id), eq(customerAddresses.userId, identity.userId)));
  return NextResponse.json({ ok: true });
}
