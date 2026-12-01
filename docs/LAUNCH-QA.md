# Launch QA and sign-off

Use a preview environment with test credentials. Never use production for payment, refund, inventory-race, or failure-injection drills. Record the build SHA, environment, browser/device, test order IDs, outcome, and operator for each run. Redact email addresses, shipping details, session IDs, and provider secrets from recordings.

## Accessibility review

Repository baseline: semantic `main`, heading hierarchy, connected form labels, descriptive product media text, visible focus treatment, reduced-motion styles, a keyboard skip link, and a custom accessible 404 page are implemented. Palette contrast tests cover primary text colors on ink/olive backgrounds, and the sign-in page's skip-link keyboard flow was checked in a narrow browser view. The UI should still receive a rendered WCAG 2.2 AA audit before launch; source review and automated checks do not replace keyboard and assistive-technology testing.

## Local preflight — 2026-12-01

- Docker development stack started with healthy PostgreSQL and Redis containers; Drizzle migrations applied.
- Checked layout metrics at 375×812, 768×1024, and 1440×900 for the homepage, shop, sign-in, product, category, and cart (empty and populated) states; none had horizontal overflow.
- Ran axe-core WCAG 2.2 A/AA rules on home, shop, category, product, cart, sign-in, account, about, and checkout return at 375px and 1440px; zero violations were reported. The product/category/cart checks used temporary local-only data, which was removed after the audit.
- Exercised the India product page with a temporary INR market and product. The first add-to-bag persisted into the guest cart; checkout stayed unavailable while `CHECKOUT_ENABLED=false`. The temporary product, market, shipping zone, and cart rows were removed afterward.
- Keyboard Tab reached the skip link first on sign-in; it displayed a solid focus outline and a 135×44px target. Header and footer text links were raised to at least 24px high.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (12 files / 28 tests), and `pnpm build` passed inside Docker.
- PostgreSQL 16 local backup and isolated restore drill passed; migration history and empty product, market, and order counts were checked. The temporary recovery database and dump were removed.

This is a local preflight, not a release sign-off. The catalog is empty and checkout is disabled. A screen-reader and full keyboard pass (especially admin workflows), real-device checkout, viewport screenshots, and preview payment drills remain outstanding.

Preview audit:

- [ ] Run axe (or equivalent) on home, shop, category, product, cart, sign-in, account, checkout return, and admin pages.
- [ ] Keyboard-only pass: skip link, header and market selector, catalog filters, product variant and cart actions, checkout form, account addresses, and admin forms.
- [ ] Screen-reader pass with VoiceOver or NVDA: landmarks, labels, errors, status updates, and image alternatives.
- [ ] Confirm contrast and focus visibility in normal, hover, disabled, and error states.
- [ ] Confirm reduced-motion preference removes nonessential entrance animation.

## Responsive and real-device pass

Use 375×812, 768×1024, and 1440×900 viewports for layout review. Complete the payment flow on at least one current iOS Safari device and one Android Chrome device using the provider's test mode.

- [ ] No horizontal overflow, clipped controls, or unreadable product/price details.
- [ ] India launch selects `IN` / INR clearly and never silently changes displayed currency; non-India destinations cannot reach checkout.
- [ ] Address fields use the right mobile keyboard and autocomplete behavior.
- [ ] Hosted checkout opens and returns correctly; browser back/cancel preserves the cart.
- [ ] Focus remains visible and usable with software keyboard and screen zoom enabled.
- [ ] Capture screenshots at all three viewport sizes and attach them to the release record.

## Payment and inventory drills

Create a disposable test market/product with one or two units of stock. Configure the Stripe test endpoint and webhook secret only in preview.

- [ ] Successful payment marks order paid once, consumes the reservation once, clears the cart, and queues one confirmation email.
- [ ] Declined/failed payment does not mark the order paid; released stock and discount redemption counters are correct.
- [ ] Customer cancellation returns to the cart without losing lines.
- [ ] Session expiry releases inventory and discount redemption exactly once.
- [ ] Duplicate and out-of-order signed webhook delivery does not duplicate email or inventory movement.
- [ ] Invalid webhook signature is rejected and causes no order mutation.
- [ ] Full and partial refunds update local state only after provider confirmation and notify once.
- [ ] Two concurrent checkouts for the last unit produce at most one payable order.
- [ ] Currency, amount, inclusive/exclusive tax, and shipping values match the configured market and provider session.
- [ ] Delete disposable data through normal admin recovery paths and retain the test evidence without PII.

## Production activation checklist

- [ ] Select business entity, hosted payment provider, support mailbox, and customer-facing store domain.
- [ ] Approve India delivery coverage, INR prices, Indian tax registrations/treatment, shipping/carrier rates, delivery estimates, returns, and customer disclosures. International markets remain inactive for this launch.
- [ ] Publish approved Terms, Privacy, Shipping, and Returns policies; link them from checkout and the footer.
- [ ] Provision separate development, preview, and production projects/credentials for Supabase, Cloudinary, Upstash, Stripe, Resend, Sentry, Vercel, and the persistent worker host.
- [ ] Configure WAF and body-size/rate rules in Vercel preview, inspect false positives, then apply the reviewed rules to production.
- [ ] Schedule database backups, verify retention/access, and restore one backup into a separate recovery project.
- [ ] Enable Sentry alerts for new production errors, checkout/webhook failures, and worker dead-letter growth; route alerts to the named on-call owner.
- [ ] Verify email sender authentication and customer support reply handling.
- [ ] Run migration, storefront, auth, checkout, webhook, worker, monitoring, and rollback checks in preview.
- [ ] Set `CHECKOUT_ENABLED=true` only after the release owner signs all gates above.

Preview load scripts live in `scripts/k6/`. They reject non-HTTPS `vercel.app` base URLs. Install k6 locally, then run `k6 run -e BASE_URL=https://<preview>.vercel.app scripts/k6/storefront.js` with the rate and duration appropriate for the preview. Run checkout creation only with `CHECKOUT_ENABLED=true` in an isolated preview using one distinct disposable cart per virtual user (`CART_COOKIES`) and preview-only Stripe/Resend services: `k6 run -e BASE_URL=https://<preview>.vercel.app -e CART_COOKIES=<cart-cookie-1>,<cart-cookie-2> -e VUS=2 scripts/k6/checkout-create.js`. These scripts were not run without a configured preview.

## Release record

| Field | Value |
| --- | --- |
| Release commit | |
| Environment | |
| QA operator | |
| Accessibility evidence | |
| Device/browser evidence | |
| Payment drill evidence | |
| Backup restore evidence | |
| WAF review | |
| Release decision and approver | |
