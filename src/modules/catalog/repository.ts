import 'server-only';
import { and, asc, countDistinct, desc, eq, exists, ilike, isNull, lte, sql, type SQL } from 'drizzle-orm';
import { getDb } from '@/db';
import { categories, inventoryItems, markets, productCategories, productMedia, productVariantPrices, productVariants, products } from '@/db/schema';

export type CatalogSort = 'newest' | 'title' | 'price-asc' | 'price-desc';
export type CatalogProductType = 'apparel' | 'poster' | 'accessory' | 'digital';

export type CatalogQuery = {
  marketId: string | null;
  currency: string | null;
  search?: string;
  category?: string;
  type?: CatalogProductType;
  sort?: CatalogSort;
  page?: number;
  pageSize?: number;
};

function publicProductFilters(search?: string, category?: string, type?: CatalogProductType): SQL[] {
  const filters: SQL[] = [
    eq(products.status, 'active'),
    isNull(products.deletedAt),
    lte(products.publishedAt, new Date()),
  ];
  if (search) filters.push(ilike(products.title, `%${search.replace(/[\\%_]/g, '\\$&')}%`));
  if (type) filters.push(eq(products.productType, type));
  if (category) {
    filters.push(exists(
      getDb().select({ productId: productCategories.productId })
        .from(productCategories)
        .innerJoin(categories, eq(categories.id, productCategories.categoryId))
        .where(and(eq(productCategories.productId, products.id), eq(categories.slug, category))),
    ));
  }
  return filters;
}

function priceExpression(marketId: string | null) {
  if (!marketId) return sql<number | null>`null`;
  return sql<number | null>`(
    select min(pvp.price_minor)::int
    from product_variant_prices pvp
    inner join product_variants pv on pv.id = pvp.variant_id
    where pv.product_id = ${outerProductId}
      and pv.status = 'active'
      and pvp.market_id = ${marketId}::uuid
  )`;
}

const outerProductId = sql.raw('"products"."id"');
const heroImageExpression = sql<string | null>`(
  select pm.cloudinary_public_id
  from product_media pm
  where pm.product_id = ${outerProductId}
  order by case when pm.role = 'hero' then 0 else 1 end, pm.sort_order asc
  limit 1
)`;

export async function getCatalogPage(query: CatalogQuery) {
  const pageSize = Math.min(Math.max(query.pageSize ?? 24, 1), 48);
  const page = Math.max(query.page ?? 1, 1);
  if (!process.env.DATABASE_URL) return { items: [], total: 0, page, pageSize };
  const db = getDb();
  const filters = publicProductFilters(query.search, query.category, query.type);
  const [countRow] = await db.select({ total: countDistinct(products.id) }).from(products).where(and(...filters));
  const priceMinor = priceExpression(query.marketId);
  const sort = query.sort ?? 'newest';
  const orderBy = sort === 'title'
    ? [asc(products.title)]
    : sort === 'price-asc'
      ? [asc(priceMinor), asc(products.title)]
      : sort === 'price-desc'
        ? [desc(priceMinor), asc(products.title)]
        : [desc(products.publishedAt)];

  const items = await db.select({
    id: products.id,
    updatedAt: products.updatedAt,
    slug: products.slug,
    title: products.title,
    productType: products.productType,
    description: products.description,
    priceMinor,
    currency: query.currency ? sql<string>`${query.currency}` : sql<string | null>`null`,
    heroImage: heroImageExpression,
  }).from(products)
    .where(and(...filters))
    .orderBy(...orderBy)
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { items, total: countRow?.total ?? 0, page, pageSize };
}

export async function getPublicProduct(slug: string, marketId: string | null, currency: string | null) {
  if (!process.env.DATABASE_URL) return null;
  const db = getDb();
  const [product] = await db.select().from(products).where(and(
    eq(products.slug, slug),
    eq(products.status, 'active'),
    isNull(products.deletedAt),
    lte(products.publishedAt, new Date()),
  )).limit(1);
  if (!product) return null;

  const variants = await db.select({
    id: productVariants.id,
    sku: productVariants.sku,
    title: productVariants.title,
    optionValues: productVariants.optionValues,
    weightGrams: productVariants.weightGrams,
    status: productVariants.status,
    priceMinor: productVariantPrices.priceMinor,
    compareAtPriceMinor: productVariantPrices.compareAtPriceMinor,
    currency: marketId ? markets.currency : sql<string | null>`null`,
    availableQuantity: inventoryItems.availableQuantity,
  }).from(productVariants)
    .leftJoin(productVariantPrices, and(
      eq(productVariantPrices.variantId, productVariants.id),
      marketId ? eq(productVariantPrices.marketId, marketId) : sql`false`,
    ))
    .leftJoin(markets, eq(markets.id, productVariantPrices.marketId))
    .leftJoin(inventoryItems, eq(inventoryItems.variantId, productVariants.id))
    .where(and(eq(productVariants.productId, product.id), eq(productVariants.status, 'active')))
    .orderBy(asc(productVariants.title));

  const media = await db.select({
    id: productMedia.id,
    publicId: productMedia.cloudinaryPublicId,
    altText: productMedia.altText,
    role: productMedia.role,
    sortOrder: productMedia.sortOrder,
  }).from(productMedia).where(eq(productMedia.productId, product.id))
    .orderBy(asc(productMedia.sortOrder));

  const productCategoryRows = await db.select({ slug: categories.slug, name: categories.name })
    .from(productCategories)
    .innerJoin(categories, eq(categories.id, productCategories.categoryId))
    .where(eq(productCategories.productId, product.id));

  return { ...product, variants: variants.map((variant) => ({ ...variant, currency: variant.currency ?? currency })), media, categories: productCategoryRows };
}

export async function getPublicCategories() {
  if (!process.env.DATABASE_URL) return [];
  return getDb().select({ id: categories.id, slug: categories.slug, name: categories.name, updatedAt: categories.updatedAt })
    .from(categories).orderBy(asc(categories.name));
}
