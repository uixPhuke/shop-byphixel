import Image from 'next/image';
import Link from 'next/link';
import type { Route } from 'next';
import { CampaignCover } from '@/components/campaign-cover';
import { StoreHeader } from '@/components/store-header';
import { StoreFooter } from '@/components/store-footer';
import { ProductCard } from '@/components/product-card';
import { getCatalogPage, getPublicCategories } from '@/modules/catalog/repository';
import { getSelectedMarket } from '@/modules/markets/service';

const departments = [
  ['Clothing', '/shop?type=apparel'], ['Prints & posters', '/shop?type=poster'],
  ['Accessories', '/shop?type=accessory'], ['Digital', '/shop?type=digital'],
] as const;

export default async function HomePage() {
  const [market, categories] = await Promise.all([getSelectedMarket(), getPublicCategories()]);
  const featured = await getCatalogPage({ marketId: market?.id ?? null, currency: market?.currency ?? null, pageSize: 4 });

  return <main id="main-content" tabIndex={-1} className="look-home min-h-screen overflow-clip">
    <StoreHeader />
    <CampaignCover />
    <section className="studio-note">
      <h2>Independent clothing, prints and objects <span>from the byphixel studio.</span></h2>
      <Link className="round-link" href="/about" aria-label="About the studio">↗</Link>
    </section>
    <section className="edition-stage" aria-labelledby="edition-heading">
      <h2 id="edition-heading">Studio edits</h2>
      <Link href="/shop?type=poster" className="edition-card">
        <Image src="/editorial/print.webp" width={460} height={500} sizes="(max-width:640px) 42vw, 240px" alt="" />
        <span><strong>Prints &amp; posters</strong><small>Explore the edit ↗</small></span>
      </Link>
    </section>
    <section className="department-index">
      <h2>Shop the<br />collection.</h2>
      <nav aria-label="Collection index">{departments.map(([name, href]) =>
        <Link key={href} href={href}>{name}<span aria-hidden="true">↗</span></Link>)}
        {categories.map(category => <Link key={category.id} href={`/shop/${category.slug}` as Route}>{category.name}<span aria-hidden="true">↗</span></Link>)}
      </nav>
    </section>
    {featured.items.length > 0 && <section className="mx-auto max-w-[1440px] px-5 pb-20 md:px-10">
      <h2 className="mb-7 text-3xl tracking-tight">From the studio</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{featured.items.map(item => <ProductCard key={item.id} item={item} />)}</div>
    </section>}
    <StoreFooter />
  </main>;
}
