import Image from 'next/image';
import Link from 'next/link';
import type { Route } from 'next';
import { CampaignCover } from '@/components/campaign-cover';
import { StoreHeader } from '@/components/store-header';
import { StudioEditions } from '@/components/studio-editions';
import './campaign-spreads.css';
import { ProductCard } from '@/components/product-card';
import { getCatalogPage, getPublicCategories } from '@/modules/catalog/repository';
import { getSelectedMarket } from '@/modules/markets/service';

const departments = [
  ['Clothing', '/shop?type=apparel'], ['Prints & posters', '/shop?type=poster'],
  ['Accessories', '/shop?type=accessory'], ['Digital', '/shop?type=digital'],
] as const;

function Portraits({ count }: { count: number }) {
  return <span className="portrait-group" aria-hidden="true">{Array.from({ length: count }, (_, i) =>
    <Image key={i} src={`/editorial/face-${i + 1}.jpg`} alt="" width={80} height={80} />)}</span>;
}

export default async function HomePage() {
  const [market, categories] = await Promise.all([getSelectedMarket(), getPublicCategories()]);
  const featured = await getCatalogPage({ marketId: market?.id ?? null, currency: market?.currency ?? null, pageSize: 4 });

  return <main id="main-content" tabIndex={-1} className="look-home min-h-screen overflow-clip">
    <StoreHeader />
    <CampaignCover />
    <section className="journal-intro">
      <h2>Clothing to wear, prints to live with <span>and objects to carry. Independent design from the byphixel studio.</span></h2>
      <div className="intro-faces"><Portraits count={2} /></div>
      <nav aria-label="Studio departments">{departments.map(([name, href]) => <Link key={href} href={href}>{name}</Link>)}</nav>
      <a className="round-link" href="#studio-numbers" aria-label="Continue to the studio in numbers">↘</a>
    </section>
    <section id="studio-numbers" className="number-spread">
      <header><span className="spread-number">/ 03 <b>✳</b></span><h2>Designed in pixels.<br />Made for everyday.</h2><Link href="/about">About the studio ↗</Link></header>
      <div className="number-layout">
        <div className="portrait-seal"><Portraits count={4} /><small>Studio portrait series</small></div>
        <p>One studio working across clothing, print, accessories and digital design.</p>
        <div className="large-number"><strong>{String(departments.length).padStart(2, '0')}</strong><span>Shop departments</span></div>
      </div>
    </section>
    <StudioEditions />
    <section className="series-index">
      <div className="series-heading"><h2>Objects.<br />Editions.<br />Collections.</h2><span>Byphixel <b>✳</b><br />series index</span>
        <Image src="/editorial/motion.jpg" alt="" width={320} height={320} /></div>
      <div className="series-list"><Image className="series-portrait" src="/editorial/parka.jpg" alt="" width={420} height={460} />
        <nav aria-label="Collection index">{departments.map(([name, href], i) =>
          <Link key={href} href={href}><span>{name}</span><small>Series / 0{i + 1}</small><i aria-hidden="true">↗</i></Link>)}
          {categories.map(category => <Link key={category.id} href={`/shop/${category.slug}` as Route}><span>{category.name}</span><small>Collection</small><i aria-hidden="true">↗</i></Link>)}
        </nav>
      </div>
    </section>
    {featured.items.length > 0 && <section className="mx-auto max-w-[1440px] px-5 pb-20 md:px-10">
      <h2 className="mb-7 text-3xl tracking-tight">From the studio</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{featured.items.map(item => <ProductCard key={item.id} item={item} />)}</div>
    </section>}
    <section className="last-call">
      <h2>Find your<br />next piece.</h2>
      <div className="last-sigil" aria-hidden="true">b</div>
      <Link href="/shop" className="look-action"><i aria-hidden="true">✳</i><span>Shop now</span></Link>
      <p>Browse byphixel’s clothing, prints and objects. The shop serves India, with prices in INR.</p>
    </section>
    <footer className="imprint studio-footer">
      <Image className="imprint-shot first" src="/editorial/outerwear-campaign.jpg" width={220} height={220} alt="" />
      <Image className="imprint-shot last" src="/editorial/parka.jpg" width={220} height={220} alt="" />
      <div className="imprint-logo"><Image src="/brand/byphixel-logo.webp" width={1080} height={500} alt="byphixel" /></div>
      <nav aria-label="Footer"><Link href="/about">About the studio</Link><Link href="/account">Your account</Link><Link href="/cart">Shopping bag</Link></nav>
      <div className="footer-base"><span>© {new Date().getFullYear()} byphixel studio</span><a href="#main-content">Back to top ↑</a><span>India / INR</span></div>
    </footer>
  </main>;
}
