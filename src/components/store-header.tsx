import Image from 'next/image';
import Link from 'next/link';
import type { Route } from 'next';
import { MarketSelector } from '@/components/market-selector';

export async function StoreHeader({ returnTo = '/' }: { returnTo?: string }) {
  void returnTo;
  return <header className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-10 md:py-7">
    <Link aria-label="byphixel home" href="/" className="block w-[118px] md:w-[150px]"><Image src="/brand/byphixel-logo.webp" alt="byphixel" width={1080} height={500} priority className="h-auto w-full" /></Link>
    <nav aria-label="Main navigation" className="order-3 flex w-full gap-5 text-xs text-muted md:order-none md:w-auto md:gap-8 md:text-sm"><Link href="/shop" className="inline-flex min-h-6 items-center hover:text-lime focus-visible:text-lime">Shop</Link><Link href="/about" className="inline-flex min-h-6 items-center hover:text-lime focus-visible:text-lime">About</Link></nav>
    <div className="flex items-center gap-2"><MarketSelector /><Link href={'/cart' as Route} className="border border-line px-3 py-2 text-[10px] uppercase tracking-[0.12em] hover:border-lime hover:text-lime">Bag</Link><Link href={'/account' as Route} className="border border-line px-3 py-2 text-[10px] uppercase tracking-[0.12em] hover:border-lime hover:text-lime md:px-4 md:text-xs">Account</Link></div>
  </header>;
}
