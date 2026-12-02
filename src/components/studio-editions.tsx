'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

const editions = [
  { name: 'Layers', type: 'apparel', category: 'Clothing', photo: 'parka.jpg', detail: 'The studio wardrobe, in motion.' },
  { name: 'Ink', type: 'poster', category: 'Prints & posters', photo: 'print.webp', detail: 'Graphic work for the walls you live with.' },
  { name: 'Street', type: 'apparel', category: 'Clothing', photo: 'motion.jpg', detail: 'A different view of the clothing edit.' },
  { name: 'Form', type: 'accessory', category: 'Accessories', photo: 'style.webp', detail: 'Explore the accessories collection.' },
] as const;

export function StudioEditions() {
  const [selected, setSelected] = useState(0);
  const edit = editions[selected];
  return <section className="release-spread" aria-label="Studio edits">
    <p className="spread-caption">Studio<br />edits <b>✳</b></p>
    <h2 aria-live="polite">{edit.name}</h2>
    <Link key={edit.name} href={`/shop?type=${edit.type}`} className="release-card">
      <Image src={`/editorial/${edit.photo}`} width={360} height={400} alt="" />
      <div><strong>{edit.category}</strong><p>{edit.detail}</p><small>Explore edit ↗</small></div>
    </Link>
    <nav className="release-picker" aria-label="Choose a studio edit">
      {editions.map((item, i) => <button type="button" key={item.name} onClick={() => setSelected(i)}
        aria-label={`Show ${item.name} edit`} aria-pressed={selected === i}>{String(i + 1).padStart(2, '0')}</button>)}
    </nav>
  </section>;
}
