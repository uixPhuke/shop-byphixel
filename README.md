# byphixel Commerce

Foundation for the byphixel store, built as a Next.js App Router modular monolith.

## Local setup

1. Use Node.js 22.13 or later and pnpm 11.25.0.
2. Copy `.env.example` to `.env.local` and fill in the development Supabase project values. Set `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` to render uploaded product images and the matching server-only Cloudinary API credentials to enable admin uploads.
3. Run `pnpm install`, then `pnpm dev`.

## Run with Docker

With Docker Desktop running, use `docker compose up --build` and open [http://localhost:3000](http://localhost:3000). Compose starts the storefront, a local PostgreSQL database, and Redis; it applies the checked-in Drizzle migrations before starting Next.js. Checkout remains disabled. The local database port is `5433` and Redis is `6380` to avoid clashing with common local services. This compose file is for development only.

Email/password and Google OAuth sessions are created and managed by server route handlers with secure, HTTP-only cookies. Configure Google as an OAuth provider in the Supabase dashboard. In Google Cloud, the authorized redirect URI is the callback URL shown by Supabase; in Supabase Auth, allow `http://localhost:3000/auth/callback` as a redirect URL. Set `NEXT_PUBLIC_APP_URL` separately for local, preview, and production deployments. Email confirmation behavior is configured in Supabase Auth.

`DATABASE_URL` is server-only. Generate migrations with `pnpm db:generate` and apply them with `pnpm db:migrate`; do not use `drizzle-kit push` for deployed environments. The initial launch is India only (`IN` / INR). Product prices are entered as fixed amounts for the selected market; no live exchange-rate conversion is applied. Vercel's country header may suggest India, while checkout validates the shipping destination against the selected market and configured shipping zones. International market activation is currently blocked by launch policy. See [`docs/MARKET-STRATEGY.md`](docs/MARKET-STRATEGY.md) before configuring the India market.

To grant the first administrator, create the user through Supabase Auth, then insert the returned user UUID using the SQL editor on the development database:

```sql
insert into staff_roles (user_id, role, is_active)
values ('SUPABASE_AUTH_USER_UUID', 'admin', true);
```

Repeat through the separately managed production database only after deployment setup. Never expose the database connection string in browser code.

## Checks

- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build` (Webpack builder; `next build` with Turbopack stalled during this cold local build)

## Security notes

- Only Supabase project URL and publishable/anonymous key are exposed to the app. Never add a Supabase service-role or secret key to `NEXT_PUBLIC_*`.
- Payment details are delegated to a hosted provider; this app does not collect card numbers or CVV.
- OAuth, cart, checkout, saved-address changes, and admin mutations use same-origin checks; Supabase OAuth uses PKCE. Upstash rate limits are enforced in application routes, while Vercel WAF still requires project-level setup. Hosted Stripe checkout keeps payment details off this application. Review [the operations runbook](docs/OPERATIONS.md) and remaining launch gates in `docs/TASKS.md` before enabling sales.
