import { NextResponse, type NextRequest } from 'next/server';
import { authorizeStaffRequest } from '@/modules/admin/http';
import { createProduct } from '@/modules/catalog/admin-service';
import { productInputSchema } from '@/modules/catalog/validation';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const auth = await authorizeStaffRequest(request);
  if ('response' in auth) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the product fields.' }, { status: 400 });
  try {
    const product = await createProduct(auth.access, parsed.data);
    return NextResponse.json({ ...product, editorUrl: `/admin/products/${product.id}` }, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'That product URL or SKU is already in use.' }, { status: 409 });
    }
    if (error instanceof Error && (error.message.startsWith('Add ') || error.message.startsWith('One ') || error.message.startsWith('Variant ') || error.message.startsWith('Compare-at') || error.message.startsWith('The product') || error.message.startsWith('Category'))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Product could not be created.' }, { status: 500 });
  }
}
