import type { Metadata } from 'next';
import type { Route } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { StoreHeader } from '@/components/store-header';
import { ProductCard } from '@/components/product-card';
import { AddToCart } from '@/components/add-to-cart';
import { cloudinaryImageUrl } from '@/lib/cloudinary-url';
import { getCatalogPage, getPublicProduct } from '@/modules/catalog/repository';
import { getSelectedMarket } from '@/modules/markets/service';
import { currencyFractionDigits, formatMoneyMinor } from '@/modules/pricing/money';
import { StoreFooter } from '@/components/store-footer';

type Props = { params: Promise<{ slug: string }> };
async function getProduct(slug: string) {
  const market = await getSelectedMarket();
  const product = await getPublicProduct(slug, market?.id ?? null, market?.currency ?? null);
  return { market, product };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProduct(slug);
  if (!product) return { title: 'Piece not found' };
  const image = cloudinaryImageUrl(product.media.find((media) => media.role === 'hero')?.publicId ?? product.media[0]?.publicId, 1200);
  return { title: product.seoTitle || product.title, description: product.seoDescription || product.description.slice(0, 160), alternates: { canonical: `/products/${product.slug}` }, openGraph: { title: product.seoTitle || product.title, description: product.seoDescription || product.description.slice(0, 160), ...(image ? { images: [image] } : {}) } };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const { market, product } = await getProduct(slug);
  if (!product) notFound();
  const related = product.categories[0] ? await getCatalogPage({ marketId: market?.id ?? null, currency: market?.currency ?? null, category: product.categories[0].slug, pageSize: 5 }) : null;
  const hero = product.media.find((media) => media.role === 'hero') ?? product.media[0];
  const price = product.variants.map((variant) => variant.priceMinor).filter((value): value is number => value !== null).sort((left, right) => left - right)[0] ?? null;
  const currency = product.variants.find((variant) => variant.currency)?.currency ?? market?.currency ?? null;
  const digits = currency ? currencyFractionDigits(currency) : 2;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://byphixel.com';
  const schema = { '@context': 'https://schema.org', '@type': 'Product', name: product.title, description: product.description, sku: product.variants[0]?.sku, image: product.media.map((media) => cloudinaryImageUrl(media.publicId, 1200)).filter(Boolean), category: product.categories.map((category) => category.name).join(', '), ...(price !== null && currency ? { offers: { '@type': 'Offer', price: (price / (10 ** digits)).toFixed(digits), priceCurrency: currency, availability: product.variants.some((variant) => (variant.availableQuantity ?? 0) > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: `${siteUrl}/products/${product.slug}` } } : {}) };
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const json = JSON.stringify(schema).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
  return <main id="main-content" tabIndex={-1} className="min-h-screen bg-ink text-paper"><StoreHeader returnTo={`/products/${product.slug}`} />
    <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: json }} />
    <div className="mx-auto max-w-[1440px] px-5 pb-20 md:px-10"><p className="mb-7 text-xs text-muted"><Link href="/shop" className="hover:text-accent">Shop</Link> / {product.categories[0] && <>{product.categories[0].name} / </>}{product.title}</p>
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12"><section aria-label="Product images" className="grid grid-cols-2 gap-2 lg:col-span-7">{product.media.length ? product.media.map((media) => { const source = cloudinaryImageUrl(media.publicId, 1200); return source ? <figure key={media.id} className={`relative overflow-hidden rounded-xl bg-surface ${media.id === hero?.id ? 'col-span-2 aspect-[4/5] md:aspect-[5/4]' : 'aspect-square'}`}><Image src={source} alt={media.altText} fill priority={media.id === hero?.id} sizes="(max-width: 1024px) 100vw, 58vw" className="object-cover" /></figure> : null; }) : <div className="pixel-grid col-span-2 flex aspect-[4/5] items-end border border-line p-6 md:aspect-[5/4]"><span className="pixel-label text-xs uppercase text-accent">Byphixel / {product.productType}</span></div>}</section>
        <section className="lg:col-span-5 lg:sticky lg:top-8 lg:self-start"><div className="border-b border-line pb-6"><p className="pixel-label mb-4 text-[10px] uppercase text-accent">{product.categories[0]?.name ?? product.productType}</p><h1 className="dot-display text-4xl tracking-tight md:text-6xl">{product.title}</h1><p className="mt-4 text-xl">{formatMoneyMinor(price, currency) ?? <span className="text-base text-muted">India / INR pricing is being prepared</span>}</p>{market && <p className="mt-1 text-xs text-muted">Priced for {market.name} · {market.currency}</p>}</div>
          <div className="prose prose-invert max-w-none py-6 text-sm leading-7 text-muted">{product.description.split('\n').filter(Boolean).map((paragraph, index) => <p key={index} className="mb-4">{paragraph}</p>)}</div>
          <div className="space-y-3 border-y border-line py-5">{product.variants.map((variant) => <div key={variant.id} className="flex items-center justify-between gap-4 border border-line px-4 py-3"><div><p className="text-sm">{variant.title}</p>{Object.entries(variant.optionValues).length > 0 && <p className="mt-1 font-mono text-[10px] text-muted">{Object.entries(variant.optionValues).map(([name, value]) => `${name}: ${value}`).join(' · ')}</p>}</div><div className="text-right"><p className="text-sm">{formatMoneyMinor(variant.priceMinor, variant.currency)}</p><p className={`mt-1 text-[10px] uppercase ${variant.availableQuantity ? 'text-accent' : 'text-muted'}`}>{variant.availableQuantity ? 'In stock' : 'Currently unavailable'}</p></div></div>)}</div>
          <p className="mt-5 text-xs leading-5 text-muted">India launch · INR pricing. Delivery availability, shipping, and applicable taxes are confirmed before payment.</p>
          <AddToCart variants={product.variants.map((variant) => ({ id: variant.id, sku: variant.sku, title: variant.title, optionValues: variant.optionValues, priceMinor: variant.priceMinor, currency: variant.currency, availableQuantity: variant.availableQuantity }))} />
          <Link href="/shop" className="mt-5 inline-flex border-b border-line pb-1 text-xs text-muted hover:text-accent">Continue exploring</Link>
        </section></div></div>
    {related && related.items.filter((item) => item.slug !== product.slug).length > 0 && <section className="mx-auto max-w-[1440px] px-5 pb-20 md:px-10"><div className="mb-7 flex items-end justify-between border-b border-line pb-4"><div><p className="pixel-label mb-3 text-[10px] uppercase text-accent">More from {product.categories[0]?.name}</p><h2 className="text-2xl md:text-3xl">Keep exploring.</h2></div><Link href={`/shop/${product.categories[0].slug}` as Route} className="text-xs text-muted hover:text-accent">View collection ↗</Link></div><div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{related.items.filter((item) => item.slug !== product.slug).slice(0, 4).map((item) => <ProductCard key={item.id} item={item} />)}</div></section>}
    <StoreFooter />
  </main>;
}
