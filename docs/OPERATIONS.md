# Operations and launch runbook

This repository contains the application and deployable worker code. Do not activate a market until payment, tax, shipping, customer support, and data-retention policies have been reviewed for the countries in that market.

## Environment separation

Create independent Supabase projects, Cloudinary credentials, Upstash databases, Stripe keys/webhook endpoints, Resend sending domains, Sentry projects, and Vercel environments for development, preview, and production. Keep every secret in the relevant platform's encrypted environment settings. Never use production customer data or credentials in preview.

Required server variables are listed in `.env.example`. `NEXT_PUBLIC_*` values are public by design. `DATABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, Cloudinary API credentials, Upstash tokens, `REDIS_URL`, Resend keys, and `SENTRY_DSN` must stay server-side. `CHECKOUT_ENABLED` must remain false until market rules, legal/support content, and preview drills are approved.

## Persistent worker

Run the BullMQ worker as a separate persistent Node service, such as a Render background worker. Use `pnpm install --frozen-lockfile` for the build and `pnpm worker` to start it. Configure `DATABASE_URL`, `REDIS_URL`, `STRIPE_SECRET_KEY`, `RESEND_API_KEY`, and `EMAIL_FROM`. Set Redis `maxmemory-policy` to `noeviction`, enable TLS, and monitor the worker process and BullMQ failed jobs. The application writes durable events to `outbox_events`; the worker scans and queues them, retries with backoff, and marks repeated failures for manual review using `dead_lettered_at`.

Configure the Stripe endpoint as `POST /api/webhooks/stripe` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, `checkout.session.async_payment_failed`, and `refund.updated`. Copy the endpoint's signing secret only to `STRIPE_WEBHOOK_SECRET`. The success redirect is informational; signed webhook processing remains authoritative.

## Vercel WAF and rate limits

The repository's `vercel.json` challenges common command-line HTTP clients on commerce and admin API paths. Vercel supports `challenge` and `deny` actions in this config; rate limiting and dashboard observability still need account/project setup. Review false positives in preview before production. Vercel documents code-defined WAF custom rules in `vercel.json` and their supported actions in its [custom rules guide](https://vercel.com/docs/vercel-firewall/vercel-waf/custom-rules).

Configure Vercel Firewall rate rules and monitoring in each environment:

- Apply managed bot protection and rate limits to `/api/auth/*`, `/api/cart`, `/api/cart/discount`, `/api/checkout`, and `/api/account/*`.
- Apply strict rate limits to `/api/admin/*`; require the application staff role for every admin operation.
- Allow Stripe webhook traffic to `/api/webhooks/stripe` while retaining application signature verification and a generous provider-compatible request limit.
- Set a small request body limit on JSON APIs, and a separate limit suitable for Stripe's signed webhook payloads.
- Monitor blocked requests and tune rules in preview before production.

The application also uses atomic Upstash Redis rate limits keyed by IP and, where available, hashed cart session, account identity, and route. Raw cart tokens and account identifiers are never used as Redis keys. Production authentication, cart, checkout, and admin requests fail closed when those credentials are missing.

## Database backup and restore

Use Supabase's scheduled backups or point-in-time recovery for production. Restrict backup access and retention to the data-retention policy for customer addresses and orders. Verify backup completion daily.

For an operator-managed logical backup, run from a trusted machine with the environment's protected `DATABASE_URL`. The scripts set restrictive file permissions, verify the archive index, and require a separate recovery endpoint before a restore:

Use `pg_dump`/`pg_restore` from the same PostgreSQL major version as the source and recovery databases; the scripts reject mismatches before writing or restoring an archive. Keep the recovery project on a separate endpoint and credentials from the source.

```sh
./scripts/db/backup.sh
```

Restore only into a separate, access-controlled recovery project first:

```sh
RECOVERY_RESTORE_ACK=restore-to-isolated-recovery-database ./scripts/db/restore-to-recovery.sh byphixel-YYYYMMDDTHHMMSSZ.dump
```

After restoring, verify migration history, staff roles, product and market counts, order totals, and a read-only storefront query. Record the restore duration and any missing secrets in the incident log. Do not test a restore against production.

## Release and rollback

1. Review the focused local commit and migration SQL.
2. Deploy to preview with preview-only services and run the preview checkout/provider test mode.
3. Apply Drizzle migrations as a controlled release step with `pnpm db:migrate`; never use `drizzle-kit push` in deployed environments.
4. Verify storefront, auth, product image transformations, worker health, webhooks, email, Sentry events, and WAF counters.
5. Promote to production only after payment settlement, tax, shipping, privacy, refund, and support procedures are confirmed.
6. For a bad application release, roll back the Vercel deployment. For a data migration, use a forward corrective migration; restore a database backup only under the incident lead's direction after assessing writes since the backup.

## Monitoring and incident response

Before production, assign a primary incident lead and backup, and configure alert delivery to the on-call channel. In Sentry, alert on new unhandled production errors and sustained error-rate increases. Also alert on checkout-session creation failures, webhook 5xx responses, worker downtime, growing failed/dead-letter jobs, and database connection exhaustion. Keep alert payloads free of addresses, emails, cart tokens, payment identifiers, and secrets.

For a checkout or payment incident:

1. The incident lead records start time, affected environment, current release, and observed symptoms.
2. If orders or inventory may be inconsistent, set `CHECKOUT_ENABLED=false` in the affected environment. Do not disable signature verification or manually mark an order paid.
3. Check Stripe event delivery, webhook response codes, application logs by request/event ID, database order/payment/inventory movement rows, and worker dead-letter events.
4. Reconcile provider payment/refund state against local order snapshots before applying a corrective database change. Keep an audit record for every manual correction.
5. Roll back the application for a code regression. Use a forward database correction for schema/data issues; restore only to a separate recovery project unless the incident lead approves a production recovery plan.
6. Re-enable checkout only after the incident lead confirms totals, payment state, inventory, webhook delivery, and worker health. Record cause, customer impact, remediation, and follow-up owner.

`CHECKOUT_ENABLED` defaults to false. The deployment must set it true only after the production activation checklist is signed.

## Current launch gates

- Confirm the business entity can accept Stripe payments in its country; choose another supported hosted provider if needed.
- Define each market's country list, currency, tax basis/treatment, tax registration, shipping/carrier coverage, delivery estimates, returns, and customs policy.
- Configure and test real development/production service accounts, credentials, WAF rules, backup schedules, and alerts.
- Provide approved privacy, terms, shipping, and returns content plus the customer support address.
- Complete test-mode payment success, failure, cancellation, expiration, refund, duplicate webhook, and inventory contention drills.
- Confirm legal logo/license provenance and the final store domain.
