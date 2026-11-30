import { NextResponse, type NextRequest } from 'next/server';
import { authorizeStaffRequest } from '@/modules/admin/http';
import { updateProduct } from '@/modules/catalog/admin-service';
import { productInputSchema } from '@/modules/catalog/validation';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeStaffRequest(request);
  if ('response' in auth) return auth.response;
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the product fields.' }, { status: 400 });
  try {
    const product = await updateProduct(auth.access, id, parsed.data);
    if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    return NextResponse.json({ ...product, editorUrl: `/admin/products/${product.id}` });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'That product URL or SKU is already in use.' }, { status: 409 });
    }
    if (error instanceof Error && (error.message.startsWith('Add ') || error.message.startsWith('One ') || error.message.startsWith('Variant ') || error.message.startsWith('Compare-at') || error.message.startsWith('The product') || error.message.startsWith('Category'))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Product could not be updated.' }, { status: 500 });
  }
}
