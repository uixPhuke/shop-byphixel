import type { MetadataRoute } from 'next';
import { getCatalogPage, getPublicCategories } from '@/modules/catalog/repository';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://byphixel.com';
  const [catalog, categories] = await Promise.all([getCatalogPage({ marketId: null, currency: null, pageSize: 48 }), getPublicCategories()]);
  const entries: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/shop`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/about`, changeFrequency: 'monthly', priority: 0.5 },
    ...categories.map(({ slug, updatedAt }) => ({ url: `${baseUrl}/shop/${slug}`, lastModified: updatedAt, changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...catalog.items.map(({ slug, updatedAt }) => ({ url: `${baseUrl}/products/${slug}`, lastModified: updatedAt, changeFrequency: 'weekly' as const, priority: 0.8 })),
  ];
  return entries;
}
