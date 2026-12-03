import Image from 'next/image';
import Link from 'next/link';

const editions = [
  { name: 'Layers', type: 'apparel', category: 'Clothing', photo: 'parka.jpg', detail: 'The studio wardrobe, in motion.' },
  { name: 'Ink', type: 'poster', category: 'Prints & posters', photo: 'print.webp', detail: 'Graphic work for the walls you live with.' },
  { name: 'Street', type: 'apparel', category: 'Clothing', photo: 'motion.jpg', detail: 'A different view of the clothing edit.' },
  { name: 'Form', type: 'accessory', category: 'Accessories', photo: 'style.webp', detail: 'Explore the accessories collection.' },
] as const;

export function StudioEditions() {
  return <section className="editions-grid-section" aria-labelledby="editions-heading">
    <header><div><p>02 / Curated by the studio</p><h2 id="editions-heading">Studio editions.</h2></div><Link href="/shop">Explore all ↗</Link></header>
    <div className="editions-grid">{editions.map((edit, index) => <Link key={edit.name} href={`/shop?type=${edit.type}`} className="edition-grid-card">
      <div className="edition-grid-image"><Image src={`/editorial/${edit.photo}`} fill sizes="(max-width: 640px) 100vw, 50vw" alt="" /><span>{String(index + 1).padStart(2, '0')} / {edit.category}</span></div>
      <div className="edition-grid-copy"><h3>{edit.name}</h3><span aria-hidden="true">↗</span></div><p>{edit.detail}</p>
    </Link>)}</div>
  </section>;
}
