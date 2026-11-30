# Proposed market strategy

**Status: implementation proposal, not tax, legal, or logistics approval.** These groups provide a practical starting point for entering fixed local prices. They must remain draft until the business entity, payment account, tax treatment, shipping rates, customs terms, and customer policies are confirmed. The app currently defaults checkout to disabled.

## Market groups

| Code | Countries | Currency | Rationale |
| --- | --- | --- | --- |
| IN | India (`IN`) | INR | Home-market candidate, subject to merchant entity and domestic payment setup. |
| US | United States (`US`) | USD | Dedicated pricing and shipping configuration. |
| CA | Canada (`CA`) | CAD | Dedicated pricing and shipping configuration. |
| GB | United Kingdom (`GB`) | GBP | Dedicated pricing and shipping configuration. |
| EU | Euro-area countries | EUR | One price currency; shipping and tax rules still need country-level configuration. |
| AU | Australia (`AU`) | AUD | Dedicated pricing and shipping configuration. |
| NZ | New Zealand (`NZ`) | NZD | Dedicated pricing and shipping configuration. |
| JP | Japan (`JP`) | JPY | Dedicated pricing and shipping configuration. |
| SG | Singapore (`SG`) | SGD | Dedicated pricing and shipping configuration. |
| ROW | Other approved destinations | USD | Fallback only for destinations the merchant has explicitly approved for delivery. |

The euro-area group currently uses these ISO country codes: `AT, BE, BG, CY, DE, EE, ES, FI, FR, GR, HR, IE, IT, LT, LU, LV, MT, NL, PT, SI, SK`. Bulgaria adopted the euro on 1 January 2026 ([European Commission](https://economy-finance.ec.europa.eu/euro/eu-countries-and-euro/bulgaria-and-euro_en)). Confirm the planned transition-period dual price display obligations before selling to Bulgaria. Do not treat `EU` as a country code; use a market code such as `EU` with the country list above.

This is deliberately a small launch set. Add other countries only after a landed-cost review. `ROW` must not become an “everything else” route that silently offers checkout to countries without approved shipping, tax, or payment coverage. Unassigned countries should see an unavailable-market message.

## Pricing and tax rules

- Enter and maintain a fixed amount for every sellable variant in each active market. Do not derive selling prices from live FX rates.
- Use each market's ISO 4217 currency and the app's currency-aware minor-unit conversion. Do not assume every currency has two decimal places.
- Keep markets in draft while any sellable variant lacks a price, or while tax, shipping, payment, or policy coverage is unknown.
- Configure tax per approved shipping zone from the merchant's registrations and applicable rules. Do not copy one tax rate across a region or infer tax from the shopper's IP.
- Whether prices include tax is a market decision. Set `taxInclusive` deliberately and verify the hosted checkout amount against the order snapshot before launch.
- Treat customs, duties, and import fees according to the approved customer-facing policy. Do not promise DDP or DDU treatment until carrier and merchant arrangements support it.

## Payment decision

Stripe hosted Checkout is the current code default because the server-side session creation, amount/currency verification, signed webhook processing, idempotency, and refund flow already use it. This is an engineering choice, not confirmation that the merchant entity can onboard or accept every proposed currency. Before enabling checkout, verify the business account's eligibility, settlement currencies, supported payment methods, payout bank, and international-card settings. If Stripe cannot support the approved entity and markets, make a deliberate provider change to Razorpay and complete equivalent success, failure, cancellation, refund, currency, and webhook drills before launch.

## Activation sequence

1. Confirm the legal merchant entity and its home country.
2. Approve destination countries and activate only their markets.
3. Add market-specific prices for every active variant.
4. Create shipping zones and rates for every deliverable address; exclude the rest.
5. Configure tax treatment and customs policy with qualified business advice.
6. Verify payment provider, supported currencies, settlement, and test-mode webhook delivery.
7. Publish approved Terms, Privacy, Shipping, and Returns policies and support contact.
8. Run preview accessibility, device, payment, backup-restore, WAF, monitoring, and rollback checks.
9. Enable `CHECKOUT_ENABLED=true` only after the release owner records sign-off.
