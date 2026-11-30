import Link from 'next/link';
import type { Route } from 'next';
import { StoreHeader } from '@/components/store-header';
import { StoreFooter } from '@/components/store-footer';
import { ProductCard } from '@/components/product-card';
import { getCatalogPage, getPublicCategories } from '@/modules/catalog/repository';
import { getSelectedMarket } from '@/modules/markets/service';

const forms = [
  { number: '01', label: 'Wear', description: 'Things to take with you.', type: 'apparel', icon: '✳' },
  { number: '02', label: 'Hang', description: 'Ideas for your walls.', type: 'poster', icon: '▧' },
  { number: '03', label: 'Keep', description: 'Useful objects, with a point of view.', type: 'accessory', icon: '◩' },
] as const;

export default async function HomePage() {
  const [market, categories] = await Promise.all([getSelectedMarket(), getPublicCategories()]);
  const featured = await getCatalogPage({ marketId: market?.id ?? null, currency: market?.currency ?? null, pageSize: 4 });

  return <main id="main-content" tabIndex={-1} className="min-h-screen overflow-hidden bg-ink text-ivory">
    <StoreHeader />
    <section className="mx-auto grid max-w-[1440px] gap-8 px-5 pb-16 pt-7 md:grid-cols-12 md:items-stretch md:gap-8 md:px-10 md:pb-24 md:pt-12">
      <div className="pixel-grid relative flex min-h-[430px] flex-col justify-between border border-line p-6 sm:p-9 md:col-span-7 md:min-h-[620px] md:p-12">
        <div className="entrance"><p className="pixel-label mb-7 text-[10px] uppercase text-lime md:text-xs">Independent objects / byphixel</p><h1 className="serif-display max-w-3xl text-[clamp(3.35rem,10vw,8.7rem)] leading-[0.88] tracking-[-0.055em]">Make room<br />for the <span className="text-lime">unusual.</span></h1></div>
        <div className="entrance mt-16 flex flex-col justify-between gap-7 [animation-delay:120ms] sm:flex-row sm:items-end"><p className="max-w-sm text-sm leading-6 text-muted md:text-base md:leading-7">Wearable pieces, prints, and useful little objects from the byphixel point of view.</p><Link href="/shop" className="group inline-flex w-fit shrink-0 items-center gap-4 border-b border-lime pb-3 text-xs uppercase tracking-[0.12em]">Explore the shop <span aria-hidden="true" className="text-lime transition-transform group-hover:translate-x-1">↘</span></Link></div>
        <span aria-hidden="true" className="pixel-mark absolute right-7 top-7 h-8 w-8 md:right-10 md:top-10 md:h-10 md:w-10" />
      </div>
      <div className="pixel-art-panel relative flex min-h-[370px] flex-col justify-between overflow-hidden border border-line p-5 sm:p-8 md:col-span-5 md:min-h-[620px] md:p-9">
        <div className="relative z-10 flex items-start justify-between"><span className="pixel-label text-[10px] uppercase text-muted">Studio edition</span><span className="font-mono text-[10px] text-muted">BP / 001</span></div>
        <div aria-hidden="true" className="pixel-art-sun" />
        <div aria-hidden="true" className="pixel-art-step absolute bottom-20 right-[14%] scale-[0.72] md:bottom-24 md:right-[16%] md:scale-100" />
        <div className="relative z-10 flex items-end justify-between"><p className="pixel-label max-w-[170px] text-[10px] uppercase leading-5 text-ivory md:text-xs">Small details.<br />Big feeling.</p><span className="border border-ivory/30 px-2 py-1 font-mono text-[9px] uppercase text-muted">IN / INR</span></div>
      </div>
    </section>

    <section className="mx-auto max-w-[1440px] px-5 py-12 md:px-10 md:py-20">
      <div className="mb-7 flex items-end justify-between border-b border-line pb-4 md:mb-10"><div><p className="pixel-label mb-3 text-[10px] uppercase text-lime">01 / Find your form</p><h2 className="text-2xl tracking-tight md:text-4xl">A few ways to be unusual.</h2></div><Link href="/shop" className="pb-1 text-xs text-muted hover:text-lime">All objects ↗</Link></div>
      <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-3">{forms.map((form) => <Link key={form.type} href={`/shop?type=${form.type}` as Route} className="group relative flex min-h-52 flex-col justify-between overflow-hidden bg-olive p-5 transition-colors hover:bg-[#222d0e] focus-visible:z-10 sm:min-h-64 md:p-7"><span className="font-mono text-[10px] text-muted">{form.number} / {form.type}</span><span aria-hidden="true" className="absolute right-5 top-6 font-mono text-5xl text-lime/70 transition-transform group-hover:rotate-12 md:right-7 md:top-7 md:text-6xl">{form.icon}</span><span><strong className="serif-display text-3xl font-normal md:text-4xl">{form.label}</strong><span className="mt-2 block text-xs text-muted">{form.description}</span></span><span className="absolute bottom-5 right-5 text-xs text-muted transition-colors group-hover:text-lime md:bottom-7 md:right-7">Explore ↗</span></Link>)}</div>
      {categories.length > 0 && <nav aria-label="Shop by collection" className="mt-5 flex flex-wrap gap-2">{categories.slice(0, 6).map((category) => <Link key={category.id} href={`/shop/${category.slug}` as Route} className="border border-line px-3 py-2 text-[10px] uppercase text-muted hover:border-lime hover:text-lime">{category.name}</Link>)}</nav>}
    </section>

    <section className="mx-auto max-w-[1440px] px-5 pb-14 md:px-10 md:pb-24">
      <div className="pixel-grid grid gap-8 border border-line p-5 sm:p-8 md:grid-cols-12 md:items-end md:p-12"><div className="md:col-span-8"><p className="pixel-label mb-4 text-[10px] uppercase text-lime">02 / Made to find a place</p><h2 className="serif-display max-w-3xl text-4xl leading-[1.02] tracking-tight md:text-6xl">Keep a little room for the things that feel like you.</h2></div><p className="max-w-sm text-sm leading-6 text-muted md:col-span-4 md:justify-self-end">Good objects can change the rhythm of a room, a routine, or an ordinary day.</p></div>
    </section>

    <section className="mx-auto max-w-[1440px] px-5 pb-20 md:px-10 md:pb-28"><div className="mb-7 flex items-end justify-between border-b border-line pb-4"><div><p className="pixel-label mb-3 text-[10px] uppercase text-lime">03 / The collection</p><h2 className="text-2xl md:text-4xl">From the studio.</h2></div><span className="font-mono text-[10px] text-muted">{featured.total.toString().padStart(2, '0')} PIECES</span></div>{featured.items.length ? <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{featured.items.map((item) => <ProductCard key={item.id} item={item} />)}</div> : <div className="grid gap-5 border-y border-line py-8 sm:grid-cols-2 sm:items-center md:py-12"><div><p className="pixel-label text-[10px] uppercase text-lime">The first edition is taking shape</p><p className="mt-3 max-w-xl text-sm leading-6 text-muted">The shop is being prepared for its India launch. Browse the collection as pieces become available.</p></div><Link href="/shop" className="w-fit border border-lime px-5 py-3 text-xs uppercase tracking-wide text-lime hover:bg-lime hover:text-ink">Visit the shop ↗</Link></div>}</section>

    <StoreFooter />
  </main>;
}
