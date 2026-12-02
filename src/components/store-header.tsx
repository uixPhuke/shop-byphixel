'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const sectionAliases: Record<string, string | undefined> = { products: 'shop', 'sign-in': 'account' };

export function StoreHeader() {
  const pathname = usePathname();
  const section = pathname.split('/')[1];
  const activeSection = sectionAliases[section] ?? section;
  const links = [
    ['/shop', 'Shop'], ['/about', 'Studio'], ['/account', 'Account'], ['/cart', 'Bag'],
  ] as const;
  return (
    <header id="site-header" className="store-mast" tabIndex={-1}>
      <nav aria-label="Main navigation" className="store-menu">
        <Link href="/" aria-label="byphixel home" className="menu-logo">
          <Image src="/brand/byphixel-logo.webp" alt="" width={1080} height={500} priority />
        </Link>
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={pathname === href ? 'page' : href === `/${activeSection}` ? 'location' : undefined} className={href === '/cart' ? 'menu-bag' : undefined}>
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
