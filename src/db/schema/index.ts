import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
};

export const productStatus = pgEnum('product_status', ['draft', 'active', 'archived']);
export const productType = pgEnum('product_type', ['apparel', 'poster', 'accessory', 'digital']);
export const marketStatus = pgEnum('market_status', ['draft', 'active', 'disabled']);
export const variantStatus = pgEnum('variant_status', ['active', 'inactive']);
export const mediaRole = pgEnum('media_role', ['hero', 'gallery', 'detail', 'size-guide']);
export const inventoryMovementType = pgEnum('inventory_movement_type', ['purchase', 'reservation', 'release', 'adjustment', 'return']);
export const staffRoleName = pgEnum('staff_role_name', ['staff', 'admin']);

export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 180 }).notNull().unique(),
  title: varchar('title', { length: 240 }).notNull(),
  description: text('description').notNull().default(''),
  status: productStatus('status').notNull().default('draft'),
  productType: productType('product_type').notNull(),
  seoTitle: varchar('seo_title', { length: 240 }),
  seoDescription: varchar('seo_description', { length: 320 }),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  ...timestamps,
}, (table) => [
  index('products_status_published_idx').on(table.status, table.publishedAt),
  index('products_title_idx').on(table.title),
]);

export const productVariants = pgTable('product_variants', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  sku: varchar('sku', { length: 100 }).notNull().unique(),
  title: varchar('title', { length: 180 }).notNull(),
  optionValues: jsonb('option_values').$type<Record<string, string>>().notNull().default({}),
  weightGrams: integer('weight_grams'),
  status: variantStatus('status').notNull().default('active'),
  ...timestamps,
}, (table) => [index('product_variants_product_status_idx').on(table.productId, table.status)]);

export const markets = pgTable('markets', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: varchar('code', { length: 32 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  currency: varchar('currency', { length: 3 }).notNull(),
  countries: jsonb('countries').$type<string[]>().notNull().default([]),
  status: marketStatus('status').notNull().default('draft'),
  ...timestamps,
}, (table) => [index('markets_status_idx').on(table.status)]);

export const productVariantPrices = pgTable('product_variant_prices', {
  id: uuid('id').primaryKey().defaultRandom(),
  variantId: uuid('variant_id').notNull().references(() => productVariants.id, { onDelete: 'cascade' }),
  marketId: uuid('market_id').notNull().references(() => markets.id, { onDelete: 'cascade' }),
  priceMinor: integer('price_minor').notNull(),
  compareAtPriceMinor: integer('compare_at_price_minor'),
  currency: varchar('currency', { length: 3 }).notNull(),
  ...timestamps,
}, (table) => [
  uniqueIndex('product_variant_prices_variant_market_unique').on(table.variantId, table.marketId),
  check('product_variant_prices_positive_price_check', sql`${table.priceMinor} >= 0`),
  check('product_variant_prices_compare_price_check', sql`${table.compareAtPriceMinor} is null or ${table.compareAtPriceMinor} >= ${table.priceMinor}`),
]);

export const productMedia = pgTable('product_media', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').references(() => products.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'cascade' }),
  cloudinaryPublicId: varchar('cloudinary_public_id', { length: 255 }).notNull().unique(),
  altText: varchar('alt_text', { length: 240 }).notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  role: mediaRole('role').notNull().default('gallery'),
  ...timestamps,
}, (table) => [
  check('product_media_parent_check', sql`(${table.productId} is not null) or (${table.variantId} is not null)`),
  index('product_media_product_order_idx').on(table.productId, table.sortOrder),
  index('product_media_variant_order_idx').on(table.variantId, table.sortOrder),
]);

export const inventoryItems = pgTable('inventory_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  variantId: uuid('variant_id').notNull().unique().references(() => productVariants.id, { onDelete: 'cascade' }),
  availableQuantity: integer('available_quantity').notNull().default(0),
  reservedQuantity: integer('reserved_quantity').notNull().default(0),
  lowStockThreshold: integer('low_stock_threshold').notNull().default(0),
  version: integer('version').notNull().default(0),
  ...timestamps,
}, (table) => [
  check('inventory_available_nonnegative_check', sql`${table.availableQuantity} >= 0`),
  check('inventory_reserved_nonnegative_check', sql`${table.reservedQuantity} >= 0`),
  check('inventory_threshold_nonnegative_check', sql`${table.lowStockThreshold} >= 0`),
]);

export const inventoryMovements = pgTable('inventory_movements', {
  id: uuid('id').primaryKey().defaultRandom(),
  inventoryItemId: uuid('inventory_item_id').notNull().references(() => inventoryItems.id, { onDelete: 'cascade' }),
  type: inventoryMovementType('type').notNull(),
  quantityDelta: integer('quantity_delta').notNull(),
  referenceType: varchar('reference_type', { length: 80 }),
  referenceId: uuid('reference_id'),
  reason: varchar('reason', { length: 500 }).notNull(),
  createdBy: uuid('created_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('inventory_movements_item_date_idx').on(table.inventoryItemId, table.createdAt)]);

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 140 }).notNull().unique(),
  name: varchar('name', { length: 140 }).notNull(),
  description: text('description').notNull().default(''),
  ...timestamps,
});

export const productCategories = pgTable('product_categories', {
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('product_categories_product_category_unique').on(table.productId, table.categoryId),
  index('product_categories_category_idx').on(table.categoryId),
]);

export const collections = pgTable('collections', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 140 }).notNull().unique(),
  title: varchar('title', { length: 180 }).notNull(),
  description: text('description').notNull().default(''),
  status: productStatus('status').notNull().default('draft'),
  sortOrder: integer('sort_order').notNull().default(0),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  ...timestamps,
}, (table) => [index('collections_status_order_idx').on(table.status, table.sortOrder)]);

export const collectionProducts = pgTable('collection_products', {
  collectionId: uuid('collection_id').notNull().references(() => collections.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('collection_products_collection_product_unique').on(table.collectionId, table.productId),
  index('collection_products_collection_order_idx').on(table.collectionId, table.sortOrder),
]);

export const staffRoles = pgTable('staff_roles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  role: staffRoleName('role').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  ...timestamps,
}, (table) => [
  uniqueIndex('staff_roles_user_role_unique').on(table.userId, table.role),
  index('staff_roles_user_active_idx').on(table.userId, table.isActive),
]);

export const adminAuditEvents = pgTable('admin_audit_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorUserId: uuid('actor_user_id').notNull(),
  action: varchar('action', { length: 100 }).notNull(),
  targetType: varchar('target_type', { length: 100 }).notNull(),
  targetId: uuid('target_id'),
  details: jsonb('details').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('admin_audit_events_actor_date_idx').on(table.actorUserId, table.createdAt)]);
