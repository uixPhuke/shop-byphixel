'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

const campaigns = [
  { image: '/editorial/outerwear-campaign.jpg', label: 'Clothing', href: '/shop?type=apparel', lines: ['Studio clothing.', 'For everyday life.'] },
  { image: '/editorial/print.webp', label: 'Prints & posters', href: '/shop?type=poster', lines: ['Studio prints.', 'For everyday spaces.'] },
] as const;

export function CampaignCover() {
  const [index, setIndex] = useState(0);
  const current = campaigns[index];
  const nextIndex = (index + 1) % campaigns.length;
  const next = campaigns[nextIndex];
  return <section className="look-cover" aria-label="Studio campaigns">
    <Image key={current.image} src={current.image} alt="" fill sizes="100vw" priority={index === 0} className="look-photo" />
    <div className="look-shade" />
    <h1 className="look-logo"><Image src="/brand/byphixel-logo.webp" width={1080} height={500} loading="eager" alt="byphixel" /></h1>
    <nav className="look-links" aria-label="Shop categories">
      <Link href="/shop?type=apparel">Clothing</Link><Link href="/shop?type=poster">Prints &amp; posters</Link>
      <Link href="/shop?type=accessory">Accessories</Link><Link href="/shop">All objects</Link>
    </nav>
    <span className="cover-department">{current.label}</span>
    <Link className="look-action" href={current.href}><i aria-hidden="true">✳</i><span>Shop now</span></Link>
    <button className="look-next" type="button" onClick={() => setIndex(nextIndex)} aria-label={`Show next campaign: ${next.label}`}>
      <span className="look-thumbnail"><Image fill sizes="(max-width: 700px) 72px, 200px" src={next.image} alt="" /></span>
      <span>0{index + 1} / 02 <b aria-hidden="true">→</b></span>
    </button>
    <p key={current.label} className="look-headline" aria-live="polite"><small>/ 0{index + 1}</small>{current.lines[0]}<br />{current.lines[1]}</p>
  </section>;
}
