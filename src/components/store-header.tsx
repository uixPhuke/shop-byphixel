import Image from 'next/image';
import Link from 'next/link';

export function StoreHeader({ returnTo = '/' }: { returnTo?: string }) {
  const links = [
    ['/shop', 'Shop'], ['/about', 'Studio'], ['/account', 'Account'], ['/cart', 'Bag'],
  ] as const;
  return (
    <header className="store-mast">
      <nav aria-label="Main navigation" className="store-menu">
        <Link href="/" aria-label="byphixel home" className="menu-logo">
          <Image src="/brand/byphixel-logo.webp" alt="" width={1080} height={500} priority />
        </Link>
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={returnTo === href ? 'page' : href === '/shop' && /^\/(shop|products)\//.test(returnTo) ? 'location' : undefined} className={href === '/cart' ? 'menu-bag' : undefined}>
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
