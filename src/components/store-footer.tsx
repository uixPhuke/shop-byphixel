import Link from 'next/link';
import Image from 'next/image';

export function StoreFooter() {
  return <footer className="border-t border-line bg-ink">
    <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-10 md:grid-cols-[1fr_auto_auto] md:items-end md:px-10 md:py-14">
      <div>
        <Link href="/" aria-label="byphixel home" className="inline-block w-28 md:w-32"><Image src="/brand/byphixel-logo.webp" alt="byphixel" width={1080} height={500} className="h-auto w-full" /></Link>
        <p className="mt-4 max-w-sm text-xs leading-5 text-muted">Objects, editions, and everyday things from the byphixel point of view.</p>
      </div>
      <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-muted"><Link href="/shop" className="inline-flex min-h-6 items-center hover:text-lime">Shop</Link><Link href="/about" className="inline-flex min-h-6 items-center hover:text-lime">About</Link><Link href="/account" className="inline-flex min-h-6 items-center hover:text-lime">Your account</Link></nav>
      <p className="font-mono text-[10px] uppercase tracking-wide text-muted">India launch <span className="text-lime">/</span> Prices in INR</p>
    </div>
    <div className="border-t border-line"><div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-5 py-4 text-[10px] text-muted sm:flex-row sm:items-center sm:justify-between md:px-10"><span>© {new Date().getFullYear()} byphixel studio</span><span>Made with intent / shipped with care</span></div></div>
  </footer>;
}
