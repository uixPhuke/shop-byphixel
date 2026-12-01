import { StoreHeader } from '@/components/store-header';
import { StoreFooter } from '@/components/store-footer';
import Link from 'next/link';

export default function NotFoundPage() {
  return <main id="main-content" tabIndex={-1} className="bg-ink text-paper"><StoreHeader /><section className="pixel-grid flex min-h-[60vh] flex-col items-center justify-center bg-ink px-6 text-center text-paper">
    <p className="pixel-label mb-5 text-[10px] uppercase text-accent">Byphixel / 404</p>
    <h1 className="serif-display text-5xl md:text-7xl">This piece is elsewhere.</h1>
    <p className="mt-5 max-w-md text-sm leading-6 text-muted">The page may have moved, or the link may be incomplete.</p>
    <Link href="/" className="mt-8 border border-accent px-5 py-3 text-xs uppercase text-accent hover:bg-accent hover:text-ink">Return to the studio</Link>
  </section><StoreFooter /></main>;
}
