import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StoreHeader } from '@/components/store-header';
import { ProductCard } from '@/components/product-card';
import { getCatalogPage, getPublicCategories } from '@/modules/catalog/repository';
import { getSelectedMarket } from '@/modules/markets/service';
import { StoreFooter } from '@/components/store-footer';

type Props = { params: Promise<{ category: string }> };
async function resolveCategory(slug: string) {
  const categories = await getPublicCategories();
  return categories.find((category) => category.slug === slug) ?? null;
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: slug } = await params;
  const category = await resolveCategory(slug);
  return category ? { title: category.name, description: `Explore ${category.name.toLowerCase()} from the byphixel studio.`, alternates: { canonical: `/shop/${category.slug}` } } : { title: 'Category not found' };
}
export default async function CategoryPage({ params }: Props) {
  const { category: slug } = await params;
  const [category, market] = await Promise.all([resolveCategory(slug), getSelectedMarket()]);
  if (!category) notFound();
  const catalog = await getCatalogPage({ marketId: market?.id ?? null, currency: market?.currency ?? null, category: slug, pageSize: 48 });
  return <main id="main-content" tabIndex={-1} className="min-h-screen bg-ink text-paper"><StoreHeader returnTo={`/shop/${slug}`} /><section className="mx-auto max-w-[1440px] px-5 pb-16 md:px-10"><p className="mb-6 text-xs text-muted"><Link href="/shop" className="hover:text-accent">Shop</Link> / {category.name}</p><div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-7"><div><p className="pixel-label mb-3 text-[10px] uppercase text-accent">Collection / {category.slug}</p><h1 className="dot-display text-5xl md:text-7xl">{category.name}</h1></div><p className="text-xs text-muted">{catalog.total} {catalog.total === 1 ? 'piece' : 'pieces'}{market ? ` · ${market.currency}` : ' · India / INR'}</p></div>{catalog.items.length ? <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">{catalog.items.map((item) => <ProductCard key={item.id} item={item} />)}</div> : <div className="pixel-grid border border-line px-6 py-14 text-center"><p className="pixel-label text-xs uppercase text-accent">Collection in progress</p><p className="mt-3 text-sm text-muted">New pieces are being prepared for this category.</p><Link href="/shop" className="mt-5 inline-block border-b border-accent pb-1 text-xs text-paper">Browse all products</Link></div>}</section><StoreFooter /></main>;
}
