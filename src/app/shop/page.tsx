import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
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
  const requestedPage = Number(params.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 1_000_000) : 1;
  const search = params.q?.trim().slice(0, 100) ?? '';
  const sort = (['newest', 'title', 'price-asc', 'price-desc'].includes(params.sort ?? '') ? params.sort : 'newest') as CatalogSort;
  const productType = (['apparel', 'poster', 'accessory', 'digital'].includes(params.type ?? '') ? params.type : undefined) as CatalogProductType | undefined;
  const result = await getCatalogPage({ marketId: market?.id ?? null, currency: market?.currency ?? null, search, category: params.category, type: productType, sort, page, pageSize: 24 });
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  function catalogHref(type = '', nextPage = 1): Route {
    const query = new URLSearchParams();
    if (search) query.set('q', search);
    if (params.category) query.set('category', params.category);
    if (type) query.set('type', type);
    if (sort !== 'newest') query.set('sort', sort);
    if (nextPage > 1) query.set('page', String(nextPage));
    return (query.size ? `/shop?${query}` : '/shop') as Route;
  }
  if (page > pages) redirect(catalogHref(productType, pages));
  const filtered = Boolean(search || productType || params.category);
  const title = productTypes.find((item) => item.value === productType)?.label ?? 'The collection';
  let emptyTitle = 'Our first collection is on its way';
  let emptyDescription = 'Clothing, prints and accessories will appear here when the studio releases them.';
  if (search) {
    emptyTitle = 'No matching pieces';
    emptyDescription = 'Try another search or clear your filters.';
  } else if (filtered) {
    emptyTitle = 'No pieces here yet';
    emptyDescription = 'Explore the full collection while this selection is being prepared.';
  }
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-ink text-paper">
      <StoreHeader returnTo="/shop" />
      <section className="mx-auto max-w-[1440px] px-5 pb-20 pt-8 md:px-10">
        <header className="catalog-heading"><h1>{title}</h1><span className="pixel-label">{result.total} {result.total === 1 ? 'piece' : 'pieces'}</span></header>
        <nav aria-label="Product types" className="catalog-tabs">
          {[{ value: '', label: 'All objects' }, ...productTypes].map(({ value, label }) => {
            const active = value === (productType ?? '');
            return <Link key={value} href={catalogHref(value)} aria-current={active ? 'page' : undefined}
              className="catalog-tab">{label}</Link>;
          })}
        </nav>
        <form role="search" action="/shop" className="my-5 grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          {productType && <input type="hidden" name="type" value={productType} />}
          {params.category && <input type="hidden" name="category" value={params.category} />}
          <label className="col-span-2 sm:col-span-1"><span className="sr-only">Search products</span>
            <input type="search" name="q" defaultValue={search} maxLength={100} placeholder="Search the collection" className="w-full border border-line bg-surface px-4 py-3 text-sm" />
          </label>
          <select aria-label="Sort products" name="sort" defaultValue={sort} className="min-w-0 border border-line bg-ink px-3 text-sm">
            <option value="newest">Newest first</option><option value="title">Name A–Z</option>
            <option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
          </select>
          <button className="rounded-md bg-paper px-5 py-3 text-sm font-medium text-ink hover:bg-accent-hover">Apply</button>
        </form>
        {categories.length > 0 && <nav aria-label="Collections" className="mb-6 flex flex-wrap gap-4 text-sm">
          {categories.map(category => <Link key={category.id} className="py-2 underline underline-offset-4" href={`/shop/${category.slug}`}>{category.name}</Link>)}
        </nav>}
        {(search || params.category || sort !== 'newest') && <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <p>{search && <>Results for “{search}”</>}</p>
          <Link className="py-2 underline underline-offset-4" href="/shop">Reset filters</Link>
        </div>}
        {result.items.length ? <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">
          {result.items.map(item => <ProductCard key={item.id} item={item} />)}
        </div> : <div className="catalog-empty">
          <div className="catalog-print"><Image src="/editorial/print.webp" alt="" fill sizes="(max-width: 700px) 100vw, 36vw" className="object-cover" /></div>
          <div className="catalog-message">
          <h2 className="serif-display text-3xl">{emptyTitle}</h2>
          <p className="my-4 max-w-md text-sm leading-6 text-muted">{emptyDescription}</p>
          <Link className="inline-flex min-h-11 items-center border-b border-accent text-sm text-accent" href={filtered ? '/shop' : '/about'}>{filtered ? 'Browse all objects' : 'About the studio'} ↗</Link></div>
        </div>}
        {pages > 1 && <nav aria-label="Catalog pages" className="mt-8 flex items-center justify-between border-t border-line pt-5 text-sm">
          <span>Page {page} of {pages}</span><div className="flex gap-4">
            {page > 1 && <Link className="py-3" href={catalogHref(productType, page - 1)}>Previous</Link>}
            {page < pages && <Link className="py-3" href={catalogHref(productType, page + 1)}>Next</Link>}
          </div>
        </nav>}
      </section>
      <StoreFooter />
    </main>
  );
}
