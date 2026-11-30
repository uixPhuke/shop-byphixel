import type { Metadata } from 'next';
import Link from 'next/link';
import type { Route } from 'next';
import { StoreHeader } from '@/components/store-header';
import { ProductCard } from '@/components/product-card';
import { getCatalogPage, getPublicCategories, type CatalogProductType, type CatalogSort } from '@/modules/catalog/repository';
import { getSelectedMarket } from '@/modules/markets/service';
import { StoreFooter } from '@/components/store-footer';

export const metadata: Metadata = { title: 'Shop', description: 'Explore clothing, art prints, accessories, and objects from byphixel.' };

type SearchParams = Promise<{ q?: string; category?: string; type?: string; sort?: string; page?: string }>;
const productTypes: { value: CatalogProductType; label: string }[] = [
  { value: 'apparel', label: 'Clothing' },
  { value: 'poster', label: 'Prints & posters' },
  { value: 'accessory', label: 'Accessories' },
  { value: 'digital', label: 'Digital' },
];
export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const market = await getSelectedMarket();
  const categories = await getPublicCategories();
  const page = Math.max(1, Number(params.page) || 1);
  const sort = (['newest', 'title', 'price-asc', 'price-desc'].includes(params.sort ?? '') ? params.sort : 'newest') as CatalogSort;
  const productType = (['apparel', 'poster', 'accessory', 'digital'].includes(params.type ?? '') ? params.type : undefined) as CatalogProductType | undefined;
  const result = await getCatalogPage({ marketId: market?.id ?? null, currency: market?.currency ?? null, search: params.q?.slice(0, 100), category: params.category, type: productType, sort, page, pageSize: 24 });
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const pageHref = (nextPage: number) => `/shop?${new URLSearchParams({ ...(params.q ? { q: params.q } : {}), ...(params.category ? { category: params.category } : {}), ...(productType ? { type: productType } : {}), ...(sort !== 'newest' ? { sort } : {}), page: String(nextPage) }).toString()}` as Route;
  return <main id="main-content" tabIndex={-1} className="min-h-screen bg-ink text-ivory"><StoreHeader returnTo="/shop" />
    <section className="mx-auto max-w-[1440px] px-5 pb-12 pt-8 md:px-10 md:pb-16"><p className="pixel-label text-[10px] uppercase text-lime">Shop / The collection</p><div className="mt-5 flex flex-col justify-between gap-5 border-b border-line pb-7 md:flex-row md:items-end"><h1 className="serif-display text-5xl tracking-tight md:text-7xl">Made to be found.</h1><p className="max-w-sm text-sm leading-6 text-muted">Clothing, prints, and useful little objects from the byphixel studio.</p></div>
      <form className="grid gap-3 border-b border-line py-5 sm:grid-cols-[1fr_auto_auto_auto]" action="/shop"><label className="sr-only" htmlFor="catalog-search">Search products</label><input id="catalog-search" name="q" defaultValue={params.q} placeholder="Search the collection" className="min-w-0 border border-line bg-olive px-4 py-3 text-sm placeholder:text-muted" />{params.category && <input type="hidden" name="category" value={params.category} />}<label className="sr-only" htmlFor="catalog-type">Filter by product type</label><select id="catalog-type" name="type" defaultValue={productType ?? ''} className="border border-line bg-olive px-4 py-3 text-sm"><option value="">All objects</option><option value="apparel">Clothing</option><option value="poster">Prints &amp; posters</option><option value="accessory">Accessories</option><option value="digital">Digital</option></select><label className="sr-only" htmlFor="catalog-sort">Sort products</label><select id="catalog-sort" name="sort" defaultValue={sort} className="border border-line bg-olive px-4 py-3 text-sm"><option value="newest">Newest</option><option value="title">Name</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select><button className="border border-line px-5 py-3 text-sm hover:border-lime hover:text-lime">Apply</button>{(params.q || params.category || productType || sort !== 'newest') && <Link href="/shop" className="px-3 py-3 text-center text-xs text-muted hover:text-lime">Clear</Link>}</form>
      <div className="grid gap-8 py-8 md:grid-cols-[180px_1fr]"><aside className="space-y-7"><section><h2 className="pixel-label mb-4 text-[10px] uppercase text-lime">Shop by form</h2><nav aria-label="Product types" className="flex flex-wrap gap-2 md:flex-col">{productTypes.map((item) => <Link key={item.value} href={`/shop?type=${item.value}` as Route} aria-current={productType === item.value ? 'page' : undefined} className={`border px-3 py-2 text-xs ${productType === item.value ? 'border-lime text-lime' : 'border-line text-muted hover:text-ivory'}`}>{item.label}</Link>)}</nav></section>{categories.length > 0 && <section><h2 className="pixel-label mb-4 text-[10px] uppercase text-lime">Collections</h2><nav aria-label="Product collections" className="flex flex-wrap gap-2 md:flex-col">{categories.map((category) => <Link key={category.id} href={`/shop/${category.slug}` as Route} aria-current={params.category === category.slug ? 'page' : undefined} className={`border px-3 py-2 text-xs ${params.category === category.slug ? 'border-lime text-lime' : 'border-line text-muted hover:text-ivory'}`}>{category.name}</Link>)}</nav></section>}</aside><div><p className="mb-4 text-xs text-muted">{result.total} {result.total === 1 ? 'piece' : 'pieces'} · {market ? `${market.name} / ${market.currency}` : 'India · INR prices being prepared'}</p>{result.items.length ? <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-2 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">{result.items.map((item) => <ProductCard key={item.id} item={item} />)}</div> : <div className="pixel-grid border border-line px-6 py-14 text-center"><p className="pixel-label text-xs uppercase text-lime">The collection is taking shape</p><p className="mt-3 text-sm text-muted">New studio pieces will appear here soon.</p></div>}
        {pages > 1 && <nav aria-label="Catalog pages" className="mt-10 flex items-center justify-between border-t border-line pt-5 text-sm"><span className="text-muted">Page {page} of {pages}</span><div className="flex gap-3">{page > 1 && <Link href={pageHref(page - 1)} className="border border-line px-4 py-2 hover:border-lime">Previous</Link>}{page < pages && <Link href={pageHref(page + 1)} className="border border-line px-4 py-2 hover:border-lime">Next</Link>}</div></nav>}
      </div></div>
    </section><StoreFooter /></main>;
}
