# byphixel Commerce — Build Tasks

## Phase 0 — Decisions and setup

- [x] Set target storefront coverage to worldwide with market-specific local pricing.
- [ ] Define country/region market groups, supported currencies, tax treatment, and shipping coverage.
- [ ] Confirm Stripe or Razorpay availability for the business entity.
- [x] Create a separate `byphixel-commerce` app or monorepo workspace.
- [ ] Add the supplied `logo.webp` to the brand assets after checking its license and dimensions.
- [ ] Create Supabase project and separate development/production environments.
- [ ] Create Cloudinary product environment.
- [ ] Create Redis/Upstash database.
- [ ] Create Resend sending domain and Zoho Mail inbox.
- [ ] Connect GitHub and Vercel preview deployments.

## Phase 1 — Foundation

- [x] Configure Next.js, TypeScript, Geist fonts, and byphixel tokens.
- [x] Configure Drizzle schema and migration workflow.
- [x] Configure Supabase server and Route Handler clients with HTTP-only cookie sessions.
- [x] Add Google OAuth and email authentication routes.
- [x] Add security headers and Content Security Policy.
- [x] Add structured logging and Sentry wiring.
- [x] Add input validation helpers with Zod.
- [x] Add test runner and fixture database.

## Phase 2 — Catalog

- [x] Create products, variants, options, media, collections, inventory, markets, and market-specific price tables.
- [x] Build admin product list and editor.
- [x] Add signed Cloudinary upload flow.
- [x] Build product detail page with responsive gallery.
- [x] Build category pages, search, filters, sorting, and pagination.
- [x] Add SEO metadata, Product structured data, canonical URLs, and sitemap entries.

## Phase 3 — Cart and checkout

- [ ] Build guest cart with secure session token.
- [ ] Add signed-in cart merge behavior.
- [ ] Validate prices and stock on every cart mutation.
- [ ] Add transactional stock reservation.
- [ ] Create hosted Stripe/Razorpay checkout sessions server-side.
- [ ] Verify signed payment webhooks.
- [ ] Add webhook idempotency table.
- [ ] Create immutable order and order-item snapshots.

## Phase 4 — Operations

- [ ] Add BullMQ queues and persistent worker service.
- [ ] Add order-confirmation email.
- [ ] Add shipping and refund email flows.
- [ ] Add admin order list and status transitions.
- [ ] Add inventory adjustment and movement history.
- [ ] Add refunds and cancellation rules.
- [ ] Add discount codes and campaign windows.
- [ ] Add shipping zones and delivery estimates.

## Phase 5 — Security and performance

- [ ] Configure Vercel WAF rules for auth, cart, checkout, and webhook paths.
- [ ] Add Redis rate limits per IP, session, account, and route.
- [ ] Add bot and abuse monitoring.
- [ ] Add CSRF protection for state-changing browser requests.
- [ ] Add authorization tests for every admin route.
- [ ] Add database backups and restore test.
- [ ] Add load test for product pages and checkout creation.
- [ ] Add concurrency tests for limited inventory.
- [ ] Add dependency and secret scanning in CI.

## Phase 6 — Launch

- [ ] Run accessibility audit.
- [ ] Run mobile checkout test on real devices.
- [ ] Test payment success, failure, cancellation, refund, and duplicate webhook cases.
- [ ] Verify shipping, tax, legal pages, receipts, and support email.
- [ ] Set production environment variables.
- [ ] Configure `shop.byphixel.com` or the selected store route.
- [ ] Enable monitoring alerts.
- [ ] Create a rollback and incident-response checklist.

