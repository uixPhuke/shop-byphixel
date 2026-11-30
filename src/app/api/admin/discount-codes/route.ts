import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/db';
import { adminAuditEvents, discountCodes } from '@/db/schema';
import { authorizeStaffRequest } from '@/modules/admin/http';
import { discountCodeSchema } from '@/modules/admin/operations-validation';

export const runtime = 'nodejs';
export async function POST(request: NextRequest) {
  const auth = await authorizeStaffRequest(request, 'admin');
  if ('response' in auth) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = discountCodeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the discount code.' }, { status: 400 });
  if (parsed.data.type === 'percentage' && parsed.data.value > 10000) return NextResponse.json({ error: 'Percentage discount must be at most 10000 basis points.' }, { status: 400 });
  if (parsed.data.startsAt && parsed.data.endsAt && parsed.data.endsAt <= parsed.data.startsAt) return NextResponse.json({ error: 'The end date must be after the start date.' }, { status: 400 });
  try {
    const db = getDb();
    const created = await db.transaction(async (tx) => {
      const [code] = await tx.insert(discountCodes).values({ ...parsed.data, startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null, endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null }).returning({ id: discountCodes.id, code: discountCodes.code });
      if (code) await tx.insert(adminAuditEvents).values({ actorUserId: auth.access.userId, action: 'discount_code.created', targetType: 'discount_code', targetId: code.id, details: { code: code.code } });
      return code;
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') return NextResponse.json({ error: 'That discount code already exists.' }, { status: 409 });
    return NextResponse.json({ error: 'Discount code could not be created.' }, { status: 500 });
  }
}
