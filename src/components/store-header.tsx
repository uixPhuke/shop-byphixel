'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const sectionAliases: Record<string, string | undefined> = { products: 'shop', 'sign-in': 'account', 'sign-up': 'account' };

export function StoreHeader() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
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

    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !element?.contains(event.target)) setExpanded(false);
    }
    document.addEventListener('pointerdown', dismiss);
    window.addEventListener('scroll', trackScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', trackScroll);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [pathname]);
  const section = pathname.split('/')[1];
  const activeSection = sectionAliases[section] ?? section;
  const links = [
    ['/shop', 'Shop'], ['/about', 'Studio'], ['/cart', 'Bag'],
  ] as const;
  return (
    <header ref={header} id="site-header" data-expanded={expanded} onKeyDown={event => {
      if (event.key === 'Escape' && expanded) { setExpanded(false); toggle.current?.focus(); }
    }} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
    }} className="store-mast" tabIndex={-1}>
      <nav aria-label="Main navigation" className="store-menu">
        <Link href="/" aria-label="byphixel home" className="menu-logo" onClick={(event) => { event.currentTarget.blur(); setExpanded(false); }}>
          <Image src="/brand/byphixel-logo.webp" alt="" width={1080} height={500} priority />
        </Link>
        <button ref={toggle} type="button" className="dock-toggle" aria-expanded={expanded} aria-controls="dock-destinations" onClick={() => setExpanded(!expanded)}>{expanded ? 'Close' : 'Menu'} <span aria-hidden="true">{expanded ? '−' : '+'}</span></button>
        <div id="dock-destinations">
          {links.map(([href, label]) => (
            <Link onClick={(event) => { event.currentTarget.blur(); setExpanded(false); }} key={href} href={href} aria-current={pathname === href ? 'page' : href === `/${activeSection}` ? 'location' : undefined}>
              {label}
            </Link>
          ))}
        </div>
        <Link href="/account" aria-label="Account" className="menu-account" aria-current={activeSection === 'account' ? 'location' : undefined} onClick={(event) => { event.currentTarget.blur(); setExpanded(false); }}>
          <span aria-hidden="true" className="account-glyph" />
        </Link>
      </nav>
    </header>
  );
}
