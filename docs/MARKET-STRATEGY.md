# India launch market strategy

**Current scope: India only.** International market tables and pricing are deferred. The app supports multiple markets, but do not configure, activate, or advertise non-India markets for this launch. Checkout stays disabled until the India-specific payment, tax, shipping, and support setup is verified.

## Initial market

| Code | Country | Currency | Launch scope |
| --- | --- | --- | --- |
| IN | India (`IN`) | INR | India delivery destinations approved by the merchant and carrier. |

- Enter fixed INR prices for every sellable variant. Do not derive prices from live FX rates.
- Confirm whether displayed prices include applicable taxes and set each shipping zone's `taxInclusive` flag accordingly.
- Configure tax using the merchant's registrations and applicable Indian requirements. Do not guess a tax rate or apply one rate to every product type.
- Configure only serviceable Indian destinations, carrier rates, delivery estimates, and return rules. Uncovered destinations must not pass checkout validation.
- Verify the payment provider can onboard the merchant entity and support the required domestic payment methods, settlement account, refunds, and webhook flow. Stripe is the current implementation default; switch to Razorpay only if account eligibility or payment-method needs require it, then complete equivalent payment and webhook drills.

## Deferred international expansion

Keep the multi-market schema and fixed per-market prices for future use. Add a country only after reviewing provider acceptance and settlement, local pricing, taxes, shipping and customs, delivery estimates, returns, support, and required customer disclosures. A future `ROW` fallback must never silently enable checkout for unreviewed destinations. Never convert a payable total using an IP address or live FX rate.

## Activation sequence

1. Confirm the merchant entity and Indian business and tax registrations.
2. Configure the `IN` market in draft with country `IN` and currency `INR`.
3. Add INR prices to every variant intended for sale.
4. Configure approved India shipping zones, tax treatment, delivery estimates, and returns.
5. Verify the payment account and preview success, failure, cancellation, refund, and duplicate webhook behavior.
6. Publish approved Terms, Privacy, Shipping, Returns, and support contact information.
7. Complete preview accessibility, mobile, backup-restore, WAF, monitoring, and rollback checks.
8. Enable `CHECKOUT_ENABLED=true` only after the release owner records sign-off.
