import 'server-only';
import { and, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import { categories, inventoryItems, markets, productCategories, productVariantPrices, productVariants, products } from '@/db/schema';
import { writeAdminAudit } from '@/modules/admin/audit';
import { parseMajorToMinor } from '@/modules/pricing/money';
import type { ProductInput } from './validation';
import { slugify } from './validation';
import { isIndiaLaunchMarket } from '@/modules/markets/policy';

type StaffActor = { userId: string };

async function normalizeProductInput(input: ProductInput) {
  const slug = slugify(input.slug || input.title);
  if (!slug) throw new Error('The product title needs letters or numbers to make a URL slug.');
  if (input.status === 'active' && input.variants.length === 0) throw new Error('Add at least one variant before publishing a product.');

  const requestedMarketIds = [...new Set(input.variants.flatMap((variant) => variant.prices.map((price) => price.marketId)))];
  const activeMarkets = requestedMarketIds.length
    ? await getDb().select().from(markets).where(and(inArray(markets.id, requestedMarketIds), inArray(markets.status, ['draft', 'active']), eq(markets.code, 'IN'), eq(markets.currency, 'INR')))
    : [];
  const launchMarkets = activeMarkets.filter(isIndiaLaunchMarket);
  if (launchMarkets.length !== requestedMarketIds.length) throw new Error('Only the India market can be priced during this launch.');
  const marketById = new Map(launchMarkets.map((market) => [market.id, market]));
  const activeIndiaMarkets = (await getDb().select().from(markets)
    .where(and(eq(markets.code, 'IN'), eq(markets.currency, 'INR'), eq(markets.status, 'active'))))
    .filter(isIndiaLaunchMarket);

  const variants = input.variants.map((variant) => {
    if (input.status === 'active' && variant.prices.length === 0) throw new Error(`Add an INR price for variant ${variant.title}.`);
    const seenMarkets = new Set<string>();
    const prices = variant.prices.map((price) => {
      if (seenMarkets.has(price.marketId)) throw new Error(`Variant ${variant.title} has duplicate prices for a market.`);
      seenMarkets.add(price.marketId);
      const market = marketById.get(price.marketId);
      if (!market) throw new Error('One or more selected markets are unavailable.');
      const priceMinor = parseMajorToMinor(price.price, market.currency);
      const compareAtPriceMinor = price.compareAtPrice ? parseMajorToMinor(price.compareAtPrice, market.currency) : null;
      if (compareAtPriceMinor !== null && compareAtPriceMinor < priceMinor) throw new Error('Compare-at price must be at least the product price.');
      return { marketId: market.id, currency: market.currency, priceMinor, compareAtPriceMinor };
    });
    if (input.status === 'active' && activeIndiaMarkets.some((market) => !seenMarkets.has(market.id))) {
      throw new Error(`Add an INR price for every active market to variant ${variant.title}.`);
    }
    return { ...variant, prices };
  });

  const categoryNames = [...new Set(input.categories.map((name) => name.trim()).filter(Boolean))];
  const categoryValues = categoryNames.map((name) => ({ name, slug: slugify(name) }));
  if (categoryValues.some((category) => !category.slug)) throw new Error('Category names must include letters or numbers.');

  return { ...input, slug, variants, categoryValues };
}

async function saveCategories(tx: Parameters<Parameters<ReturnType<typeof getDb>['transaction']>[0]>[0], productId: string, categoryValues: { name: string; slug: string }[]) {
  await tx.delete(productCategories).where(eq(productCategories.productId, productId));
  for (const category of categoryValues) {
    const [savedCategory] = await tx.insert(categories).values(category)
      .onConflictDoUpdate({ target: categories.slug, set: { name: category.name, updatedAt: new Date() } })
      .returning({ id: categories.id });
    if (savedCategory) await tx.insert(productCategories).values({ productId, categoryId: savedCategory.id }).onConflictDoNothing();
  }
}

export async function createProduct(actor: StaffActor, input: ProductInput) {
  const normalized = await normalizeProductInput(input);
  return getDb().transaction(async (tx) => {
    const now = new Date();
    const [product] = await tx.insert(products).values({
      title: normalized.title,
      slug: normalized.slug,
      description: normalized.description,
      productType: normalized.productType,
      status: normalized.status,
      seoTitle: normalized.seoTitle || null,
      seoDescription: normalized.seoDescription || null,
      publishedAt: normalized.status === 'active' ? now : null,
    }).returning({ id: products.id, slug: products.slug });
    if (!product) throw new Error('Product could not be created.');

    for (const variant of normalized.variants) {
      const [savedVariant] = await tx.insert(productVariants).values({
        productId: product.id,
        sku: variant.sku,
        title: variant.title,
        optionValues: variant.optionValues,
        weightGrams: variant.weightGrams,
        status: 'active',
      }).returning({ id: productVariants.id });
      if (!savedVariant) throw new Error(`Variant ${variant.title} could not be created.`);
      await tx.insert(inventoryItems).values({ variantId: savedVariant.id });
      if (variant.prices.length) {
        await tx.insert(productVariantPrices).values(variant.prices.map((price) => ({ ...price, variantId: savedVariant.id })));
      }
    }

    await saveCategories(tx, product.id, normalized.categoryValues);
    await writeAdminAudit(tx, { actorUserId: actor.userId, action: 'product.created', targetType: 'product', targetId: product.id, details: { slug: product.slug, variantCount: normalized.variants.length } });
    return product;
  });
}

export async function updateProduct(actor: StaffActor, productId: string, input: ProductInput) {
  const normalized = await normalizeProductInput(input);
  return getDb().transaction(async (tx) => {
    const [existingProduct] = await tx.select({ id: products.id, publishedAt: products.publishedAt })
      .from(products).where(eq(products.id, productId)).limit(1);
    if (!existingProduct) return null;
    const now = new Date();
    const [updated] = await tx.update(products).set({
      title: normalized.title,
      slug: normalized.slug,
      description: normalized.description,
      productType: normalized.productType,
      status: normalized.status,
      seoTitle: normalized.seoTitle || null,
      seoDescription: normalized.seoDescription || null,
      publishedAt: normalized.status === 'active' ? (existingProduct.publishedAt ?? now) : null,
      updatedAt: now,
    }).where(eq(products.id, productId)).returning({ id: products.id, slug: products.slug });

    const existingVariants = await tx.select({ id: productVariants.id })
      .from(productVariants).where(eq(productVariants.productId, productId));
    const submittedVariantIds = normalized.variants.flatMap((variant) => variant.id ? [variant.id] : []);
    if (submittedVariantIds.length) {
      const matched = existingVariants.filter((variant) => submittedVariantIds.includes(variant.id));
      if (matched.length !== submittedVariantIds.length) throw new Error('A variant does not belong to this product.');
    }
    const removedVariantIds = existingVariants.map((variant) => variant.id).filter((id) => !submittedVariantIds.includes(id));
    if (removedVariantIds.length) await tx.update(productVariants).set({ status: 'inactive', updatedAt: now }).where(inArray(productVariants.id, removedVariantIds));

    for (const variant of normalized.variants) {
      let variantId = variant.id;
      if (variantId) {
        await tx.update(productVariants).set({
          sku: variant.sku,
          title: variant.title,
          optionValues: variant.optionValues,
          weightGrams: variant.weightGrams,
          status: 'active',
          updatedAt: now,
        }).where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId)));
      } else {
        const [savedVariant] = await tx.insert(productVariants).values({
          productId,
          sku: variant.sku,
          title: variant.title,
          optionValues: variant.optionValues,
          weightGrams: variant.weightGrams,
          status: 'active',
        }).returning({ id: productVariants.id });
        if (!savedVariant) throw new Error(`Variant ${variant.title} could not be created.`);
        variantId = savedVariant.id;
        await tx.insert(inventoryItems).values({ variantId });
      }
      await tx.delete(productVariantPrices).where(eq(productVariantPrices.variantId, variantId));
      if (variant.prices.length) await tx.insert(productVariantPrices).values(variant.prices.map((price) => ({ ...price, variantId })));
    }

    await saveCategories(tx, productId, normalized.categoryValues);
    await writeAdminAudit(tx, { actorUserId: actor.userId, action: 'product.updated', targetType: 'product', targetId: productId, details: { slug: updated?.slug, variantCount: normalized.variants.length } });
    return updated ?? null;
  });
}
