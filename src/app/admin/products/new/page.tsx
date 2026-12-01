import Link from 'next/link';
import { ProductEditor } from '@/components/admin/product-editor';
import { listIndiaMarketsForPricing } from '@/modules/markets/service';

export default async function NewProductPage() {
  const markets = await listIndiaMarketsForPricing();
  return <section><p className="pixel-label mb-2 text-[10px] uppercase text-accent">Catalog / New</p><div className="mb-8 flex items-end justify-between"><h1 className="text-3xl md:text-4xl">Create product</h1><Link href="/admin/products" className="text-sm text-muted hover:text-accent">All products</Link></div><ProductEditor product={null} markets={markets.map(({ id, code, name, currency }) => ({ id, code, name, currency }))} /></section>;
}
