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
export const orderStatus = pgEnum('order_status', ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded', 'partially_refunded']);
export const paymentStatus = pgEnum('payment_status', ['unpaid', 'pending', 'paid', 'failed', 'partially_refunded', 'refunded']);
export const fulfilmentStatus = pgEnum('fulfilment_status', ['unfulfilled', 'processing', 'shipped', 'delivered', 'cancelled']);
export const webhookStatus = pgEnum('webhook_status', ['received', 'processing', 'processed', 'failed']);
export const discountType = pgEnum('discount_type', ['fixed', 'percentage']);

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

export const carts = pgTable('carts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id'),
  sessionTokenHash: varchar('session_token_hash', { length: 64 }).notNull().unique(),
  marketId: uuid('market_id').notNull().references(() => markets.id),
  currency: varchar('currency', { length: 3 }).notNull(),
  discountCodeId: uuid('discount_code_id'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  ...timestamps,
}, (table) => [index('carts_user_expiry_idx').on(table.userId, table.expiresAt)]);

export const cartItems = pgTable('cart_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  cartId: uuid('cart_id').notNull().references(() => carts.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').notNull().references(() => productVariants.id),
  quantity: integer('quantity').notNull(),
  unitPriceSnapshotMinor: integer('unit_price_snapshot_minor').notNull(),
  ...timestamps,
}, (table) => [
  uniqueIndex('cart_items_cart_variant_unique').on(table.cartId, table.variantId),
  check('cart_items_quantity_check', sql`${table.quantity} between 1 and 20`),
  index('cart_items_cart_idx').on(table.cartId),
]);

export const shippingZones = pgTable('shipping_zones', {
  id: uuid('id').primaryKey().defaultRandom(),
  marketId: uuid('market_id').notNull().references(() => markets.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 140 }).notNull(),
  countries: jsonb('countries').$type<string[]>().notNull(),
  regionCodes: jsonb('region_codes').$type<string[]>().notNull().default([]),
  rateMinor: integer('rate_minor').notNull(),
  currency: varchar('currency', { length: 3 }).notNull(),
  minSubtotalMinor: integer('min_subtotal_minor').notNull().default(0),
  taxRateBasisPoints: integer('tax_rate_basis_points').notNull().default(0),
  taxInclusive: boolean('tax_inclusive').notNull().default(false),
  taxShipping: boolean('tax_shipping').notNull().default(false),
  active: boolean('active').notNull().default(false),
  ...timestamps,
}, (table) => [
  check('shipping_zones_rate_nonnegative_check', sql`${table.rateMinor} >= 0`),
  check('shipping_zones_subtotal_nonnegative_check', sql`${table.minSubtotalMinor} >= 0`),
  check('shipping_zones_tax_check', sql`${table.taxRateBasisPoints} between 0 and 10000`),
  index('shipping_zones_market_active_idx').on(table.marketId, table.active),
]);

export const discountCodes = pgTable('discount_codes', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: varchar('code', { length: 48 }).notNull().unique(),
  type: discountType('type').notNull(),
  value: integer('value').notNull(),
  currency: varchar('currency', { length: 3 }),
  minimumSubtotalMinor: integer('minimum_subtotal_minor').notNull().default(0),
  maximumRedemptions: integer('maximum_redemptions'),
  redemptionCount: integer('redemption_count').notNull().default(0),
  startsAt: timestamp('starts_at', { withTimezone: true }),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  active: boolean('active').notNull().default(false),
  ...timestamps,
}, (table) => [
  check('discount_codes_value_positive_check', sql`${table.value} > 0`),
  check('discount_codes_percent_check', sql`${table.type} <> 'percentage' or ${table.value} <= 10000`),
  check('discount_codes_redemptions_check', sql`${table.redemptionCount} >= 0`),
]);

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderNumber: varchar('order_number', { length: 32 }).notNull().unique(),
  cartId: uuid('cart_id').references(() => carts.id),
  userId: uuid('user_id'),
  email: varchar('email', { length: 320 }).notNull(),
  status: orderStatus('status').notNull().default('pending'),
  paymentStatus: paymentStatus('payment_status').notNull().default('pending'),
  fulfilmentStatus: fulfilmentStatus('fulfilment_status').notNull().default('unfulfilled'),
  subtotalMinor: integer('subtotal_minor').notNull(),
  discountMinor: integer('discount_minor').notNull().default(0),
  shippingMinor: integer('shipping_minor').notNull(),
  taxMinor: integer('tax_minor').notNull(),
  taxInclusive: boolean('tax_inclusive').notNull().default(false),
  totalMinor: integer('total_minor').notNull(),
  currency: varchar('currency', { length: 3 }).notNull(),
  marketId: uuid('market_id').references(() => markets.id),
  marketCodeSnapshot: varchar('market_code_snapshot', { length: 32 }),
  shippingAddressSnapshot: jsonb('shipping_address_snapshot').$type<Record<string, string>>().notNull(),
  billingAddressSnapshot: jsonb('billing_address_snapshot').$type<Record<string, string> | null>(),
  discountCodeSnapshot: varchar('discount_code_snapshot', { length: 48 }),
  idempotencyKey: varchar('idempotency_key', { length: 100 }).notNull().unique(),
  checkoutExpiresAt: timestamp('checkout_expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  placedAt: timestamp('placed_at', { withTimezone: true }),
}, (table) => [
  check('orders_totals_nonnegative_check', sql`${table.subtotalMinor} >= 0 and ${table.discountMinor} >= 0 and ${table.shippingMinor} >= 0 and ${table.taxMinor} >= 0 and ${table.totalMinor} >= 0`),
  uniqueIndex('orders_open_cart_unique').on(table.cartId).where(sql`${table.paymentStatus} = 'pending'`),
  index('orders_user_created_idx').on(table.userId, table.createdAt),
  index('orders_status_created_idx').on(table.status, table.createdAt),
]);

export const orderItems = pgTable('order_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
  inventoryItemId: uuid('inventory_item_id').references(() => inventoryItems.id),
  skuSnapshot: varchar('sku_snapshot', { length: 100 }).notNull(),
  titleSnapshot: varchar('title_snapshot', { length: 240 }).notNull(),
  optionValuesSnapshot: jsonb('option_values_snapshot').$type<Record<string, string>>().notNull(),
  unitPriceMinor: integer('unit_price_minor').notNull(),
  quantity: integer('quantity').notNull(),
  totalMinor: integer('total_minor').notNull(),
}, (table) => [
  check('order_items_quantity_positive_check', sql`${table.quantity} > 0`),
  index('order_items_order_idx').on(table.orderId),
]);

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  provider: varchar('provider', { length: 32 }).notNull(),
  providerPaymentId: varchar('provider_payment_id', { length: 255 }).unique(),
  status: paymentStatus('status').notNull().default('pending'),
  amountMinor: integer('amount_minor').notNull(),
  currency: varchar('currency', { length: 3 }).notNull(),
  rawEventId: varchar('raw_event_id', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('payments_order_idx').on(table.orderId)]);

export const webhookEvents = pgTable('webhook_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  provider: varchar('provider', { length: 32 }).notNull(),
  providerEventId: varchar('provider_event_id', { length: 255 }).notNull(),
  eventType: varchar('event_type', { length: 160 }).notNull(),
  payloadHash: varchar('payload_hash', { length: 64 }).notNull(),
  status: webhookStatus('status').notNull().default('received'),
  processedAt: timestamp('processed_at', { withTimezone: true }),
  errorMessage: varchar('error_message', { length: 500 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('webhook_events_provider_event_unique').on(table.provider, table.providerEventId)]);

export const refunds = pgTable('refunds', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id),
  paymentId: uuid('payment_id').notNull().references(() => payments.id),
  providerRefundId: varchar('provider_refund_id', { length: 255 }).unique(),
  idempotencyKey: varchar('idempotency_key', { length: 100 }).notNull().unique(),
  amountMinor: integer('amount_minor').notNull(),
  currency: varchar('currency', { length: 3 }).notNull(),
  reason: varchar('reason', { length: 500 }).notNull(),
  status: varchar('status', { length: 32 }).notNull().default('pending'),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [check('refunds_amount_positive_check', sql`${table.amountMinor} > 0`), index('refunds_order_idx').on(table.orderId)]);

export const discountRedemptions = pgTable('discount_redemptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  discountCodeId: uuid('discount_code_id').notNull().references(() => discountCodes.id),
  orderId: uuid('order_id').notNull().references(() => orders.id),
  amountMinor: integer('amount_minor').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('discount_redemptions_order_unique').on(table.orderId)]);

export const orderEvents = pgTable('order_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  actorUserId: uuid('actor_user_id'),
  type: varchar('type', { length: 100 }).notNull(),
  details: jsonb('details').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('order_events_order_date_idx').on(table.orderId, table.createdAt)]);

export const outboxEvents = pgTable('outbox_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  eventType: varchar('event_type', { length: 160 }).notNull(),
  idempotencyKey: varchar('idempotency_key', { length: 200 }).notNull().unique(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  attempts: integer('attempts').notNull().default(0),
  availableAt: timestamp('available_at', { withTimezone: true }).notNull().defaultNow(),
  claimedAt: timestamp('claimed_at', { withTimezone: true }),
  processedAt: timestamp('processed_at', { withTimezone: true }),
  deadLetteredAt: timestamp('dead_lettered_at', { withTimezone: true }),
  lastError: varchar('last_error', { length: 500 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('outbox_events_ready_idx').on(table.processedAt, table.availableAt)]);

export const shipments = pgTable('shipments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id),
  carrier: varchar('carrier', { length: 100 }),
  trackingNumber: varchar('tracking_number', { length: 180 }),
  trackingUrl: varchar('tracking_url', { length: 500 }),
  status: varchar('status', { length: 32 }).notNull().default('pending'),
  shippedAt: timestamp('shipped_at', { withTimezone: true }),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('shipments_order_idx').on(table.orderId)]);

export const customerAddresses = pgTable('customer_addresses', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  name: varchar('name', { length: 160 }).notNull(),
  line1: varchar('line1', { length: 180 }).notNull(),
  line2: varchar('line2', { length: 180 }).notNull().default(''),
  city: varchar('city', { length: 120 }).notNull(),
  region: varchar('region', { length: 120 }).notNull(),
  postalCode: varchar('postal_code', { length: 30 }).notNull(),
  country: varchar('country', { length: 2 }).notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  ...timestamps,
}, (table) => [index('customer_addresses_user_idx').on(table.userId, table.isDefault)]);
