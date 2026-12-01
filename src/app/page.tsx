import Image from 'next/image';
import Link from 'next/link';
import type { Route } from 'next';
import { StoreHeader } from '@/components/store-header';
import { StoreFooter } from '@/components/store-footer';
import { ProductCard } from '@/components/product-card';
import { getCatalogPage, getPublicCategories } from '@/modules/catalog/repository';
import { getSelectedMarket } from '@/modules/markets/service';

const edits = [
  { label: 'Clothing', type: 'apparel', image: '/editorial/style.webp' },
  { label: 'Prints & posters', type: 'poster', image: '/editorial/print.webp' },
] as const;

export default async function HomePage() {
  const [market, categories] = await Promise.all([getSelectedMarket(), getPublicCategories()]);
  const featured = await getCatalogPage({ marketId: market?.id ?? null, currency: market?.currency ?? null, pageSize: 4 });

  return <main id="main-content" tabIndex={-1} className="min-h-screen overflow-clip bg-ink text-paper">
    <StoreHeader />
    <section className="campaign">
      <Image src="/editorial/style.webp" alt="" fill priority sizes="100vw" className="campaign-photo" />
      <div className="campaign-light" aria-hidden="true" />
      <div className="campaign-ring" aria-hidden="true" />
      <nav aria-label="Browse by category" className="campaign-types">
        <Link href="/shop?type=apparel">Clothing</Link>
        <Link href="/shop?type=poster">Prints &amp; posters</Link>
        <Link href="/shop?type=accessory">Accessories</Link>
      </nav>
      <div className="campaign-title entrance">
        <h1 className="dot-display">Objects for<br />everyday life</h1>
        <Link href="/shop" className="campaign-button">Shop the collection <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
    <section className="studio-edits">
      <h2 className="dot-display mb-8 text-4xl md:text-7xl">Studio edits</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {edits.map(edit => (
          <Link key={edit.type} href={`/shop?type=${edit.type}`} className="edit-card">
            <Image src={edit.image} alt="" fill sizes="(max-width:640px) 100vw, 50vw" className="object-cover" />
            <span>{edit.label} ↗</span>
          </Link>
        ))}
      </div>
      {categories.length > 0 && <nav aria-label="Shop by collection" className="mt-5 flex flex-wrap gap-2">{categories.slice(0, 6).map((category) => <Link key={category.id} href={`/shop/${category.slug}` as Route} className="border border-line px-3 py-2 text-[10px] uppercase text-muted hover:border-accent hover:text-accent">{category.name}</Link>)}</nav>}
    </section>

    <section className="mx-auto max-w-[1440px] px-5 pb-20 md:px-10 md:pb-28"><div className="mb-7 flex items-end justify-between border-b border-line pb-4"><div><p className="pixel-label mb-3 text-[10px] uppercase text-accent">Collection</p><h2 className="text-2xl md:text-4xl">From the studio.</h2></div><span className="font-mono text-[10px] text-muted">{featured.total.toString().padStart(2, '0')} PIECES</span></div>{featured.items.length ? <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{featured.items.map((item) => <ProductCard key={item.id} item={item} />)}</div> : <div className="grid gap-5 border-y border-line py-8 sm:grid-cols-2 sm:items-center md:py-12"><div><p className="pixel-label text-[10px] uppercase text-accent">The first edition is taking shape</p><p className="mt-3 max-w-xl text-sm leading-6 text-muted">The shop is being prepared for its India launch. Browse the collection as pieces become available.</p></div><Link href="/shop" className="w-fit border border-accent px-5 py-3 text-xs uppercase tracking-wide text-accent hover:bg-accent hover:text-ink">Visit the shop ↗</Link></div>}</section>

    <StoreFooter />
  </main>;
}
