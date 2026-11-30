import { eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { adminAuditEvents, productMedia, products } from '@/db/schema';
import { verifyCloudinaryImage } from '@/lib/cloudinary';
import { authorizeStaffRequest } from '@/modules/admin/http';

export const runtime = 'nodejs';

const mediaInputSchema = z.object({
  publicId: z.string().min(1).max(255),
  altText: z.string().trim().min(1).max(240),
  role: z.enum(['hero', 'gallery', 'detail', 'size-guide']).default('gallery'),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeStaffRequest(request);
  if ('response' in auth) return auth.response;
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = mediaInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the image fields.' }, { status: 400 });
  const expectedPrefix = `byphixel/products/${id}/`;
  if (!parsed.data.publicId.startsWith(expectedPrefix) || !/^[A-Za-z0-9_-]+$/.test(parsed.data.publicId.slice(expectedPrefix.length))) {
    return NextResponse.json({ error: 'Image ID does not match the signed upload for this product.' }, { status: 400 });
  }
  try {
    if (!await verifyCloudinaryImage(parsed.data.publicId)) return NextResponse.json({ error: 'Uploaded image could not be verified in Cloudinary.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Cloudinary could not verify this image right now.' }, { status: 503 });
  }

  try {
    const result = await getDb().transaction(async (tx) => {
      const [product] = await tx.select({ id: products.id }).from(products).where(eq(products.id, id)).limit(1);
      if (!product) return null;
      const [currentHero] = await tx.select({ id: productMedia.id }).from(productMedia)
        .where(eq(productMedia.productId, id)).limit(1);
      const role = currentHero ? parsed.data.role : 'hero';
      const [media] = await tx.insert(productMedia).values({
        productId: id,
        cloudinaryPublicId: parsed.data.publicId,
        altText: parsed.data.altText.replace(/[\u0000-\u001F\u007F<>]/g, ''),
        role,
        sortOrder: Date.now(),
      }).returning({ id: productMedia.id, publicId: productMedia.cloudinaryPublicId, role: productMedia.role, altText: productMedia.altText });
      await tx.insert(adminAuditEvents).values({ actorUserId: auth.access.userId, action: 'product.media_added', targetType: 'product', targetId: id, details: { mediaId: media?.id } });
      return media ?? null;
    });
    if (!result) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Image could not be saved.' }, { status: 500 });
  }
}
