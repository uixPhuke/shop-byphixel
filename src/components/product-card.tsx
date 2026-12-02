import Image from 'next/image';
import Link from 'next/link';
import { cloudinaryImageUrl } from '@/lib/cloudinary-url';
import { formatMoneyMinor } from '@/modules/pricing/money';

export function ProductCard({ item }: { item: { slug: string; title: string; productType: string; description: string; priceMinor: number | null; currency: string | null; heroImage: string | null } }) {
  const image = cloudinaryImageUrl(item.heroImage, 900);
  return <article className="product-tile group min-w-0">
    <Link href={`/products/${item.slug}`} className="block focus-visible:outline-accent">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface">
        {image ? <Image src={image} alt="" fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.025]" /> : <div className="pixel-grid flex h-full items-end p-4"><span className="pixel-label text-[10px] uppercase text-accent">Byphixel / {item.productType}</span></div>}
      </div>
      <div className="flex flex-col gap-2 px-4 py-4 text-ink"><div><p className="tile-type">{item.productType === 'apparel' ? 'Clothing' : item.productType}</p><h3 className="break-words text-sm tracking-tight md:text-base">{item.title}</h3><p className="mt-1 line-clamp-2 text-xs leading-5 text-[#474943]">{item.description}</p></div><span className="shrink-0 text-sm font-medium text-ink">{formatMoneyMinor(item.priceMinor, item.currency) ?? 'See details'}</span></div>
    </Link>
  </article>;
}
