import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ProductEditor } from '@/components/admin/product-editor';
import { getAdminProduct } from '@/modules/catalog/admin-repository';

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getAdminProduct(id);
  if (!data) notFound();
  const { markets, variants, ...product } = data;
  return <section><p className="pixel-label mb-2 text-[10px] uppercase text-accent">Catalog / Edit</p><div className="mb-8 flex items-end justify-between"><h1 className="text-3xl md:text-4xl">{product.title}</h1><Link href="/admin/products" className="text-sm text-muted hover:text-accent">All products</Link></div><ProductEditor product={{ ...product, categories: data.categories, variants: variants.map((variant) => ({ ...variant, prices: variant.prices.map((price) => ({ marketId: price.marketId, priceMinor: price.priceMinor, compareAtPriceMinor: price.compareAtPriceMinor })) })) }} markets={markets.map(({ id, code, name, currency }) => ({ id, code, name, currency }))} /></section>;
}
