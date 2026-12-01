import type { Metadata } from 'next';
import Link from 'next/link';
import { StoreHeader } from '@/components/store-header';
import { StoreFooter } from '@/components/store-footer';

export const metadata: Metadata = {
  title: 'About the studio',
  description: 'Meet the ideas and visual language behind objects from byphixel.',
};

export default function AboutPage() {
  return <main id="main-content" tabIndex={-1} className="min-h-screen bg-ink text-paper">
    <StoreHeader returnTo="/about" />
    <section className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-20 pt-10 md:grid-cols-12 md:gap-8 md:px-10 md:pb-28 md:pt-16">
      <div className="md:col-span-8">
        <p className="pixel-label mb-5 text-[10px] uppercase text-accent">Byphixel / The studio</p>
        <h1 className="dot-display max-w-4xl text-5xl leading-[0.98] tracking-tight md:text-8xl">Design for the things that stay with you.</h1>
      </div>
      <div className="pixel-art-panel relative rounded-xl flex min-h-72 items-end overflow-hidden border border-line p-6 md:col-span-4 md:min-h-[360px]">
        <div aria-hidden="true" className="pixel-art-sun" />
        <div aria-hidden="true" className="pixel-art-step absolute bottom-14 right-8" />
        <p className="pixel-label relative z-10 max-w-36 text-[10px] uppercase leading-5 text-paper">A small signal in a noisy world.</p>
      </div>
      <div className="md:col-start-2 md:col-span-7">
        <p className="text-lg leading-8 text-paper md:text-2xl md:leading-10">The byphixel shop carries the studio’s visual language into physical form: wearable pieces, prints, accessories, and objects made to find a place in everyday life.</p>
        <p className="mt-6 max-w-2xl text-sm leading-7 text-muted">Each release is an invitation to look a little closer. Clear shapes, considered details, and a pixel-sized sense of play sit beside the things you use, keep, and return to.</p>
        <Link href="/shop" className="mt-9 inline-flex items-center gap-3 border-b border-accent pb-3 text-xs uppercase tracking-[0.12em] hover:text-accent">Explore the collection <span aria-hidden="true">↗</span></Link>
      </div>
      <aside className="h-fit border border-line bg-surface p-5 md:col-span-3 md:col-start-10 md:mt-4 md:p-6"><p className="pixel-label text-[10px] uppercase text-accent">Currently</p><p className="mt-4 text-sm leading-6">The shop is opening with an India-only release. Prices are set in INR.</p><p className="mt-3 text-xs leading-5 text-muted">More places and new forms will follow as the studio grows.</p></aside>
    </section>
    <StoreFooter />
  </main>;
}
