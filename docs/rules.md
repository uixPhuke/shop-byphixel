# byphixel Commerce — Project Rules

## Product and business rules

1. Never promise stock, delivery dates, discounts, or refunds from client-controlled data.
2. A product price is authoritative only when read from the server database.
3. Use the explicit price configured for the active market; never calculate a payable total with client-side or live FX conversion.
4. Confirm the selected market against the shipping address before checkout, and keep all order amounts in that market's currency.
5. Inventory changes must be transactional and auditable.
6. Orders store snapshots of product names, prices, options, addresses, taxes, and shipping values.
7. Payment success is confirmed only by a verified provider webhook.
8. Webhooks must be idempotent.
9. Guest checkout must remain available unless a clear business decision changes this.

## Security rules

1. Never commit secrets, API keys, payment credentials, service-role keys, or webhook secrets.
2. Never expose server-only environment variables through `NEXT_PUBLIC_*` variables.
3. Validate all input with a shared schema before business logic.
4. Sanitize user-provided text before storing or rendering HTML.
5. Use authorization checks on every admin and customer-owned resource.
6. Use secure, HTTP-only, same-site cookies for sessions.
7. Rate-limit login, registration, password reset, coupon validation, checkout creation, contact forms, and webhooks.
8. Do not log passwords, tokens, payment details, or complete addresses unnecessarily.
9. Do not store card numbers, CVV, or raw payment credentials.
10. Run dependency, secret, and vulnerability checks in CI.

## Architecture rules

1. Keep the first release as a modular monolith.
2. Use Node.js runtime for database, payment, and webhook handlers.
3. Keep BullMQ workers separate from Vercel request functions.
4. Use HTTP APIs and webhooks before adding Socket.IO.
5. Use one primary media provider; Cloudinary is the default for product media.
6. Keep domain rules inside modules, not inside page components.
7. Keep database access server-side.
8. Use migrations for every schema change.
9. Use idempotency keys for checkout, payments, inventory, and jobs.
10. Keep development, preview, and production environments separate.

## Design rules

1. Use byphixel’s ink, ivory, olive, and lime palette.
2. Use Geist fonts according to `DESIGN-SYSTEM.md`.
3. Use pixel fonts as intentional accents, not as body typography.
4. Never stretch or distort the logo.
5. Product information must remain more prominent than decoration.
6. Do not use motion that blocks shopping, checkout, or accessibility.
7. Respect `prefers-reduced-motion`.
8. Every control needs a visible focus state.
9. Test every layout at narrow mobile widths before desktop polish.
10. Keep React Bits components wrapped locally and replaceable.

## Engineering rules

1. TypeScript strict mode is required.
2. Prefer small, typed modules over large components.
3. Use server components by default; add `use client` only when interaction requires it.
4. Do not duplicate product, price, or order logic across routes.
5. Add tests for money calculations, inventory reservations, discounts, permissions, and webhook handling.
6. Run typecheck, lint, tests, and build before merging.
7. Use descriptive commits and keep pull requests focused.
8. Document irreversible decisions in `ADR.md`.
9. Do not add a dependency when a small local utility is safer and clearer.
10. Keep the storefront, admin, worker, and database boundaries explicit.
