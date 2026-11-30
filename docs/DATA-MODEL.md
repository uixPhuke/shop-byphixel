# byphixel Commerce — Data Model

## 1. Rules

- Store money as integer minor units, never floating-point values.
- Store currency on every money-bearing record.
- Never trust prices, discounts, stock, or totals sent by the browser.
- Keep immutable order snapshots so later product edits do not change historical orders.
- Use UUID or ULID identifiers.
- Add `created_at` and `updated_at` to every mutable table.
- Use soft deletion for catalog records where historical references must remain valid.

## 2. Core tables

### `products`

- `id`
- `slug` unique
- `title`
- `description`
- `status` — draft, active, archived
- `product_type` — apparel, poster, accessory, digital
- `seo_title`
- `seo_description`
- `published_at`

### `product_variants`

- `id`
- `product_id`
- `sku` unique
- `title`
- `option_values` JSON — size, color, format
- `weight_grams`
- `status`

### `markets`

- `id`
- `code` unique — stable market identifier
- `name`
- `currency` — ISO 4217 code
- `countries` JSON — ISO country codes included in the market
- `status` — draft, active, disabled
- `created_at`
- `updated_at`

### `product_variant_prices`

- `id`
- `variant_id`
- `market_id`
- `price_minor`
- `compare_at_price_minor` nullable
- `currency`
- `created_at`
- `updated_at`

Prices are explicitly configured per market. Do not derive checkout prices by converting a base currency. Store the currency on every price record and require it to match the market currency.

### `product_media`

- `id`
- `product_id` or `variant_id`
- `cloudinary_public_id`
- `alt_text`
- `sort_order`
- `role` — hero, gallery, detail, size-guide

### `inventory_items`

- `id`
- `variant_id`
- `available_quantity`
- `reserved_quantity`
- `low_stock_threshold`
- `version`

### `inventory_movements`

- `id`
- `inventory_item_id`
- `type` — purchase, reservation, release, adjustment, return
- `quantity_delta`
- `reference_type`
- `reference_id`
- `reason`
- `created_by`

### `carts`

- `id`
- `user_id` nullable
- `session_token_hash`
- `currency`
- `market_id`
- `expires_at`

### `cart_items`

- `id`
- `cart_id`
- `variant_id`
- `quantity`
- `unit_price_snapshot_minor`

### `orders`

- `id`
- `order_number` unique
- `user_id` nullable
- `email`
- `status`
- `payment_status`
- `fulfilment_status`
- `subtotal_minor`
- `discount_minor`
- `shipping_minor`
- `tax_minor`
- `total_minor`
- `currency`
- `market_id` nullable
- `market_code_snapshot` nullable
- `shipping_address_snapshot` JSON
- `billing_address_snapshot` JSON
- `placed_at`

### `order_items`

- `id`
- `order_id`
- `variant_id` nullable
- `sku_snapshot`
- `title_snapshot`
- `option_values_snapshot` JSON
- `unit_price_minor`
- `quantity`
- `total_minor`

### `payments`

- `id`
- `order_id`
- `provider`
- `provider_payment_id` unique
- `status`
- `amount_minor`
- `currency`
- `raw_event_id` nullable

### `webhook_events`

- `id`
- `provider`
- `provider_event_id` unique
- `event_type`
- `payload_hash`
- `status`
- `processed_at`
- `error_message`

## 3. Identity and authorization

Supabase Auth owns authentication identities. Application tables may include:

- `profiles`
- `addresses`
- `staff_roles`
- `admin_audit_events`

Never copy provider access tokens into ordinary profile fields. Store only the minimum profile information required by the store.

## 4. Important constraints

- Unique SKU and product slug.
- Unique `(variant_id, market_id)` price record.
- A market's currency must match each active product price, cart, and order currency.
- Unique provider webhook event ID.
- Non-negative available inventory.
- Transactional reservation and release operations.
- Order totals calculated on the server.
- Foreign keys for every relationship.
- Index product status, slug, SKU, order number, user ID, and created date.

