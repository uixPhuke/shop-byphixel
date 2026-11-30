import 'server-only';
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import { getDb } from '@/db';
import { categories, markets, productCategories, productMedia, productVariantPrices, productVariants, products } from '@/db/schema';
import { indiaLaunchMarket } from '@/modules/markets/policy';

export async function listAdminProducts() {
  if (!process.env.DATABASE_URL) return [];
  return getDb().select({
    id: products.id,
    title: products.title,
    slug: products.slug,
    status: products.status,
    productType: products.productType,
    updatedAt: products.updatedAt,
  }).from(products).where(isNull(products.deletedAt))
    .orderBy(desc(products.updatedAt)).limit(100);
}

export async function getAdminProduct(id: string) {
  if (!process.env.DATABASE_URL) return null;
  const db = getDb();
  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!product) return null;
  const [variants, categoryRows, allMarkets, media] = await Promise.all([
    db.select({
      id: productVariants.id,
      sku: productVariants.sku,
      title: productVariants.title,
      optionValues: productVariants.optionValues,
      weightGrams: productVariants.weightGrams,
      status: productVariants.status,
    }).from(productVariants).where(eq(productVariants.productId, id)).orderBy(asc(productVariants.title)),
    db.select({ name: categories.name }).from(productCategories)
      .innerJoin(categories, eq(categories.id, productCategories.categoryId))
      .where(eq(productCategories.productId, id)),
    db.select().from(markets).where(and(eq(markets.code, indiaLaunchMarket.code), eq(markets.currency, indiaLaunchMarket.currency), inArray(markets.status, ['draft', 'active']))).orderBy(asc(markets.name)),
    db.select({ id: productMedia.id, publicId: productMedia.cloudinaryPublicId, altText: productMedia.altText, role: productMedia.role }).from(productMedia).where(eq(productMedia.productId, id)).orderBy(asc(productMedia.sortOrder)),
  ]);
  const prices = variants.length
    ? await db.select().from(productVariantPrices).where(inArray(productVariantPrices.variantId, variants.map((variant) => variant.id)))
    : [];
  const completeVariants = variants.map((variant) => ({
    ...variant,
    prices: prices.filter((price) => price.variantId === variant.id),
  }));
  return { ...product, variants: completeVariants, media, categories: categoryRows.map((row) => row.name), markets: allMarkets };
}
