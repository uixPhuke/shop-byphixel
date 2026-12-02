import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { StoreHeader } from '@/components/store-header';
import './studio.css';

export const metadata: Metadata = {
  title: 'About the studio',
  description: 'Meet the ideas and visual language behind objects from byphixel.',
};

const edits = [
  { name: 'Clothing', href: '/shop?type=apparel', photo: 'parka.jpg' },
  { name: 'Prints & posters', href: '/shop?type=poster', photo: 'print.webp' },
  { name: 'Accessories', href: '/shop?type=accessory', photo: 'style.webp' },
] as const;

export default function AboutPage() {
  return <main id="main-content" tabIndex={-1} className="studio-book">
    <div className="book-cover">
      <StoreHeader returnTo="/about" />
      <h1><span className="sr-only">The byphixel studio</span><Image src="/brand/byphixel-logo.webp" width={1080} height={500} alt="" loading="eager" /></h1>
      <div className="book-meta"><span>Independent design studio</span><a href="#studio-story">Read the studio notes ↓</a></div>
    </div>
    <div className="book-band"><span>From pixel to object</span></div>
    <section className="book-poster" aria-label="Studio campaign">
      <Image src="/editorial/outerwear-campaign.jpg" fill sizes="100vw" alt="A model adjusting an ice-blue hood under studio lights" />
      <span className="book-tab">Campaign / Clothing</span>
      <h2>In<br />motion.</h2>
    </section>
    <section id="studio-story" className="book-story book-paper">
      <nav aria-label="Studio page sections"><a href="#studio-study">Image studies</a><a href="#studio-collection">Shop the edits ↗</a></nav>
      <div className="book-count"><strong>04</strong><span>Shop departments</span></div>
      <div className="book-story-copy"><p>Studio notes</p><h2>Clothing to wear.<br />Prints to live with.<br />Objects to keep.</h2>
      <p>We carry the studio’s pixel language into physical form through clothing, print and accessories, and back to the screen through digital work.</p></div>
    </section>
    <section id="studio-study" className="book-study book-paper" aria-labelledby="study-title">
      <h2 id="study-title">Image studies</h2>
      <figure><Image src="/editorial/motion.jpg" width={510} height={510} alt="A white jacket in motion, seen from the side" /><figcaption>01 / Movement</figcaption></figure>
      <figure><Image src="/editorial/parka.jpg" width={510} height={510} alt="Back view of a pale blue parka" /><figcaption>02 / Silhouette</figcaption></figure>
    </section>
    <dl className="book-facts"><div><dt>Launch market</dt><dd>India</dd></div><div><dt>Shop currency</dt><dd>INR</dd></div></dl>
    <section className="book-statement book-paper"><h2>Clear shapes.<br /><span>Considered details.</span></h2>
      <p>Each release is an invitation to look a little closer at the things you use, keep, and return to.</p></section>
    <section id="studio-collection" className="book-collection"><header><h2>The studio edits</h2><Link href="/shop">View all objects ↗</Link></header>
      <div>{edits.map(edit => <Link key={edit.href} href={edit.href}><Image src={`/editorial/${edit.photo}`} width={500} height={560} sizes="(max-width: 650px) 65vw, 32vw" alt="" /><span>{edit.name} ↗</span></Link>)}</div>
    </section>
    <footer className="book-footer"><nav aria-label="Studio footer"><Link href="/">Home</Link><Link href="/account">Account</Link><Link href="/cart">Bag</Link></nav>
      <Link className="book-endlink" href="/shop">Explore<br />the shop ↗</Link>
      <div className="book-meta"><span>© {new Date().getFullYear()} byphixel</span><a href="#main-content">Back to top ↑</a></div>
    </footer>
  </main>;
}
