import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/db';
import { products } from '@/db/schema';
import { signCloudinaryUpload } from '@/lib/cloudinary';
import { authorizeStaffRequest } from '@/modules/admin/http';

export const runtime = 'nodejs';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeStaffRequest(request);
  if ('response' in auth) return auth.response;
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  const { id } = await params;
  const [product] = await getDb().select({ id: products.id }).from(products)
    .where(eq(products.id, id)).limit(1);
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });

  const folder = `byphixel/products/${id}`;
  const publicId = randomUUID();
  const upload = signCloudinaryUpload(folder, publicId, Math.floor(Date.now() / 1000));
  if (!upload) return NextResponse.json({ error: 'Cloudinary is not configured.' }, { status: 503 });
  return NextResponse.json(upload, { headers: { 'Cache-Control': 'no-store' } });
}
