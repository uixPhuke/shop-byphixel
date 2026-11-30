# byphixel Commerce — Architecture

## 1. Architectural direction

Use a modular monolith first. Keep the storefront, API, and domain modules in one deployable codebase while separating responsibilities in code. Extract workers or services only when traffic or workload requires it.

```text
Browser
  ↓
Next.js storefront on Vercel
  ↓
Route Handlers / server actions
  ↓
Domain modules
  ├── Catalog
  ├── Markets / Pricing
  ├── Cart
  ├── Checkout
  ├── Orders
  ├── Inventory
  ├── Customers
  └── Admin
  ↓
Supabase PostgreSQL ← Drizzle ORM
  ↓
Redis / Upstash ← BullMQ worker on Render or Fly.io
```

External services:

- Stripe Checkout or Razorpay hosted checkout for payments.
- Cloudinary for product image upload, responsive transformations, and delivery.
- Resend for transactional email.
- Zoho Mail for business correspondence.
- Sentry and Vercel logs for observability.
- GitHub → Vercel for previews and production deploys.

## 2. Application layers

### Presentation

- Next.js App Router and React Server Components by default.
- Client components only for interactive cart, filters, galleries, account forms, and admin controls.
- Server-side data fetching for product pages and SEO metadata.
- React Bits components may be used as visual primitives after accessibility and bundle-size review.

### Domain

Business rules live in named modules rather than inside page components. Examples:

- `modules/catalog`
- `modules/markets` and `modules/pricing`
- `modules/cart`
- `modules/checkout`
- `modules/orders`
- `modules/inventory`
- `modules/customers`
- `modules/discounts`
- `modules/shipping`

### Data

- Supabase provides managed PostgreSQL.
- Drizzle owns schema definitions and migrations.
- Supabase Auth owns identity and sessions.
- Row Level Security protects customer-owned rows where client access is allowed.
- Service-role credentials are server-only.

### Market and price resolution

- Resolve the customer's selected market on the server and verify it against the shipping address before checkout.
- Read variant prices from the active market's price records; never calculate a checkout price from IP geolocation or a client-provided exchange rate.
- Persist the market and currency on carts and orders so every total and historical snapshot stays in one currency.
- Keep a market unavailable for checkout until its payment, tax, and shipping configuration is complete.

## 3. Runtime and deployment

- Use Node.js runtime for payment, database, and webhook handlers.
- Deploy the Next.js application to Vercel.
- Deploy BullMQ workers to a persistent Node.js host such as Render or Fly.io.
- Do not run persistent Socket.IO servers inside Vercel functions.
- Use Vercel CDN, WAF, DDoS mitigation, and rate-limit rules at the edge.
- Use Redis-backed application limits for sensitive operations such as login, checkout creation, coupon validation, and webhooks.

## 4. Media architecture

Cloudinary is the primary media system for product photography, poster previews, and campaign assets.

Upload flow:

1. Admin requests a signed upload from the server.
2. Browser uploads directly to Cloudinary.
3. Server stores the Cloudinary public ID and metadata in PostgreSQL.
4. Storefront requests responsive, format-optimized transformations.

Never trust a client-provided price, inventory value, Cloudinary public ID, or product status.

## 5. Background jobs

BullMQ jobs should be idempotent and retryable.

Initial queues:

- `email.order-confirmation`
- `email.shipping-update`
- `inventory.reconcile`
- `payment.webhook-retry`
- `media.generate-preview`
- `cart.expire`

Every job should include an idempotency key, attempt count, structured logs, and a dead-letter path.

## 6. Payment flow

1. Server validates cart lines against the database.
2. Server creates a hosted checkout session using current product prices.
3. Customer completes payment with Stripe or Razorpay.
4. Provider sends a signed webhook.
5. Server verifies the signature and idempotency key.
6. Server creates or updates the order and reserves inventory transactionally.
7. BullMQ sends confirmation and fulfilment jobs.

Never mark an order paid from a browser redirect alone. Never store card numbers or CVV data.

## 7. Realtime and sockets

Do not add Socket.IO for the first release. Use normal requests and signed webhooks for storefront commerce.

Add Supabase Realtime later for admin inventory dashboards or order-status screens. Use Socket.IO only if a genuine persistent two-way interaction appears and host it as a separate Node.js service.

