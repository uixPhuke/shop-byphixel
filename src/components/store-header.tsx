'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const sectionAliases: Record<string, string | undefined> = { products: 'shop', 'sign-in': 'account', 'sign-up': 'account' };

export function StoreHeader() {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    let previous = Math.max(0, window.scrollY);
    let change = 0;
    element.dataset.hidden = 'false';

    function trackScroll() {
      const position = Math.max(0, window.scrollY);
      const delta = position - previous;
      if (Math.sign(delta) !== Math.sign(change)) change = 0;
      change += delta;
      previous = position;
      if (position <= 64 || change <= -4) element!.dataset.hidden = 'false';
      else if (change >= 20) element!.dataset.hidden = 'true';
    }

    window.addEventListener('scroll', trackScroll, { passive: true });
    return () => window.removeEventListener('scroll', trackScroll);
  }, [pathname]);
  const section = pathname.split('/')[1];
  const activeSection = sectionAliases[section] ?? section;
  const links = [
    ['/shop', 'Shop'], ['/about', 'Studio'], ['/cart', 'Bag'], ['/account', 'Account'],
  ] as const;
  return (
    <header ref={header} id="site-header" className="store-mast" tabIndex={-1}>
      <nav aria-label="Main navigation" className="store-menu">
        <Link href="/" aria-label="byphixel home" className="menu-logo">
          <Image src="/brand/byphixel-logo.webp" alt="" width={1080} height={500} priority />
        </Link>
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={pathname === href ? 'page' : href === `/${activeSection}` ? 'location' : undefined} className={href === '/account' ? 'menu-account' : undefined}>
            {href === '/account' ? <><span aria-hidden="true" className="account-glyph" /><span className="sr-only">{label}</span></> : label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
