import { and, eq, gte, sql } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { adminAuditEvents, inventoryItems, inventoryMovements } from '@/db/schema';
import { authorizeStaffRequest } from '@/modules/admin/http';

export const runtime = 'nodejs';
const adjustmentSchema = z.object({ quantityDelta: z.number().int().min(-100000).max(100000).refine((value) => value !== 0), reason: z.string().trim().min(3).max(500) });
export async function POST(request: NextRequest, { params }: { params: Promise<{ variantId: string }> }) {
  const auth = await authorizeStaffRequest(request);
  if ('response' in auth) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = adjustmentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the adjustment.' }, { status: 400 });
  const { variantId } = await params;
  try {
    const db = getDb();
    const result = await db.transaction(async (tx) => {
      const [item] = await tx.update(inventoryItems).set({ availableQuantity: sql`${inventoryItems.availableQuantity} + ${parsed.data.quantityDelta}`, version: sql`${inventoryItems.version} + 1`, updatedAt: new Date() })
        .where(and(eq(inventoryItems.variantId, variantId), gte(sql`${inventoryItems.availableQuantity} + ${parsed.data.quantityDelta}`, 0))).returning({ id: inventoryItems.id, availableQuantity: inventoryItems.availableQuantity });
      if (!item) throw new Error('Inventory adjustment would make available stock negative or the variant was not found.');
      await tx.insert(inventoryMovements).values({ inventoryItemId: item.id, type: 'adjustment', quantityDelta: parsed.data.quantityDelta, reason: parsed.data.reason.replace(/[\u0000-\u001F\u007F<>]/g, ''), createdBy: auth.access.userId });
      await tx.insert(adminAuditEvents).values({ actorUserId: auth.access.userId, action: 'inventory.adjusted', targetType: 'variant', targetId: variantId, details: { quantityDelta: parsed.data.quantityDelta, reason: parsed.data.reason } });
      return item;
    });
    return NextResponse.json(result);
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Inventory could not be adjusted.' }, { status: 409 }); }
}
