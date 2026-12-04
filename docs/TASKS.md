# byphixel Commerce — Build Tasks

## Phase 0 — Decisions and setup

- [x] Set and enforce the initial storefront scope as India only (`IN` / INR); future international expansion remains supported by the market model.
- [x] Keep the India market draft while prices are prepared; require complete active variant INR prices and an active India shipping zone before activation.
- [x] Define the initial India market as `IN` / INR. (See `MARKET-STRATEGY.md`; it stays draft until product prices, tax, shipping, and payment are configured.)
- [x] Select Stripe hosted Checkout as the implementation default. (The integration, signature-verified webhooks, idempotency, and refund flow are implemented; business-entity eligibility and live account activation remain launch gates.)
- [ ] Approve India delivery coverage, tax treatment, and shipping rates using the merchant entity's registrations and carrier rates.
- [x] Create a separate `byphixel-commerce` app or monorepo workspace.
- [x] Provide a Docker Compose development stack for the storefront, PostgreSQL, and Redis.
- [x] Add the supplied `logo.webp` to the brand assets. (1080×500 WebP with alpha, aspect ratio preserved.)
- [ ] Confirm the supplied logo's usage rights before public launch.
- [x] Create an isolated Supabase development project. (`byphixel Commerce` is a separate free organization; `byphixel-development` is Healthy in Mumbai, with automatic Data API grants off and default RLS on.)
- [x] Create a separate Supabase production project. (`byphixel Production` contains the healthy project `byphixel@gmail.com's Project` at `https://ctlbsujgjgvujhrxudox.supabase.co`, isolated from development.)
- [x] Create Cloudinary product environment. (Verified in the new isolated Cloudinary account; product environment cloud name is `as1g7hja`. The cloud name is configured in Vercel Production; API key and secret still require secure entry from the Cloudinary API-keys screen.)
- [x] Create Redis/Upstash database. (`byphixel-preview` was created on the free tier in GCP Tokyo in the alternate account; keep production Redis separate and do not store its credentials in Git.)
- [x] Create Resend sending domain. (`byphixel.com` is verified and ready to send in the existing Resend account; preview and production API keys still need to be separated.)
- [x] Identify the Zoho Mail business inbox and verify domain routing. (Owner supplied `contact@byphixel.com`; public MX records point to Zoho India.)
- [x] Verify Zoho inbox access and receiving for `contact@byphixel.com`. (Signed-in Zoho Mail inbox is visible and shows received mail; outbound test remains a launch check until an approved recipient is provided.)
- [ ] Send a controlled outbound Zoho test email and confirm delivery/reply for `contact@byphixel.com`. (Two self-test attempts did not appear in Sent or Inbox; outbound sending needs to be enabled or checked in Zoho Mail admin before this can be marked complete.)
- [x] Connect GitHub and Vercel preview deployments. (The separate `shop-byphixel` Vercel project automatically built `phase0-preview-check` as a Ready Preview deployment; the storefront loaded at `https://shop-byphixel-git-phase0-preview-check-uixphukes-projects.vercel.app/`. Preview service credentials and catalog data remain to be configured.)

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

- [x] Build guest cart with secure session token.
- [x] Add signed-in cart merge behavior.
- [x] Validate prices and stock on every cart mutation.
- [x] Add transactional stock reservation.
- [x] Create hosted Stripe checkout sessions server-side.
- [x] Verify signed payment webhooks.
- [x] Add webhook idempotency table.
- [x] Create immutable order and order-item snapshots.

## Phase 4 — Operations

- [x] Add BullMQ queues and persistent worker service.
- [x] Add order-confirmation email.
- [x] Add shipping and refund email flows.
- [x] Add admin order list and status transitions.
- [x] Add inventory adjustment and movement history.
- [x] Add refunds and cancellation rules.
- [x] Add discount codes and campaign windows.
- [x] Add shipping zones and delivery estimates.

## Phase 5 — Security and performance

- [ ] Configure Vercel WAF rate rules for auth, cart, checkout, and webhook paths. (A code-defined challenge rule protects commerce/admin paths from common command-line clients; provider-compatible webhook rate treatment remains in Vercel settings.)
- [x] Add Redis rate limits per IP, cart session, account, and route.
- [ ] Configure bot and abuse monitoring. (Structured rate-limit events are logged; Vercel bot controls and production alert routing require environment setup.)
- [x] Add CSRF protection for state-changing browser requests.
- [x] Add authorization coverage guard for every admin route and admin-only operation.
- [x] Add safe backup and isolated-restore scripts; complete a local Docker backup/restore drill with PostgreSQL 16 client tools and verify restored migration history plus product, market, and order counts. Production backup schedules and restore evidence still require a managed recovery environment.
- [ ] Run load test for product pages and checkout creation. (Preview-only k6 scripts are provided; a configured Vercel preview is required to execute them.)
- [x] Add concurrency test for limited inventory reservation.
- [x] Add dependency and secret scanning in CI.

## Phase 6 — Launch

- [ ] Run full rendered accessibility audit. (Local axe-core WCAG 2.2 A/AA checks reported zero violations on customer routes at 375px and 1440px; layout metrics passed at 375/768/1440px for homepage, shop, product, category, and cart states. Admin-only screens, complete keyboard coverage, and a VoiceOver/NVDA pass remain outstanding.)
- [ ] Run mobile checkout test on real devices.
- [ ] Test payment success, failure, cancellation, refund, and duplicate webhook cases.
- [ ] Verify shipping, tax, legal pages, receipts, and support email.
- [ ] Set production environment variables.
- [ ] Configure `shop.byphixel.com` or the selected store route.
- [ ] Enable monitoring alerts.
- [x] Create a rollback and incident-response checklist.

