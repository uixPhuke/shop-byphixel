import Image from 'next/image';
import Link from 'next/link';
import { MarketSelector } from '@/components/market-selector';

export async function StoreHeader({ returnTo = '/' }: { returnTo?: string }) {
  void returnTo;
  return <header className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-10 md:py-7">
    <Link aria-label="byphixel home" href="/" className="block w-[118px] md:w-[150px]"><Image src="/brand/byphixel-logo.webp" alt="byphixel" width={1080} height={500} priority className="h-auto w-full" /></Link>
    <MarketSelector />
    <nav aria-label="Main navigation" className="studio-dock">
      <Link href="/shop">Shop</Link>
      <Link href="/about">Studio</Link>
      <Link href="/account">Account</Link>
      <Link href="/cart" className="dock-bag">Bag ↗</Link>
    </nav>
  </header>;
}
