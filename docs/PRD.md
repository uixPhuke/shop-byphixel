# byphixel Commerce — Product Requirements Document

## 1. Product summary

Build a distinctive, pixel-led e-commerce experience for byphixel. The store will sell clothing, posters, accessories, art objects, and other design-related products while preserving byphixel’s existing visual language: deep ink, ivory, lime, editorial typography, and expressive motion.

The storefront should feel like a designed digital world first and a conventional store second. Shopping must still be fast, clear, accessible, and trustworthy.

## 2. Goals

- Sell physical design products online.
- Launch in India only with explicit INR prices. Keep the market model ready for international expansion, but do not activate or advertise non-India destinations during the India-only launch.
- Support products with variants such as size, color, edition, and format.
- Make product discovery visual and playful without harming usability.
- Provide a fast mobile-first shopping experience.
- Support secure guest checkout and optional customer accounts.
- Give the owner a reliable admin workflow for products, stock, orders, discounts, and fulfilment.
- Keep the architecture flexible enough for limited editions, drops, pre-orders, and digital products later.

## 3. Initial product scope

### Storefront

- Home page with pixel-led brand introduction.
- Shop index with categories, search, filters, sorting, and pagination.
- Product detail pages with gallery, variants, price, stock state, size information, care information, and shipping notes.
- A market selector that controls the displayed currency and market-specific product prices.
- Cart drawer and full cart page.
- Guest checkout.
- Optional account sign-in with Google and email.
- Order confirmation and order status page.
- About, shipping, returns, privacy, and terms pages.
- Responsive mobile navigation.

### Commerce operations

- Product and variant management.
- Inventory quantities and inventory movement history.
- Order lifecycle: pending, paid, processing, shipped, delivered, cancelled, refunded.
- Discount codes and campaign windows.
- Shipping zones and rates.
- Tax configuration appropriate to the selling region.
- Admin roles and audit history.
- Email notifications for orders, payment status, shipping, and refunds.

## 4. Product types

- Apparel: size, color, material, fit, care instructions.
- Posters and prints: paper, dimensions, finish, edition number.
- Accessories: color, material, dimensions.
- Limited editions: inventory cap, release time, one-per-customer rules.
- Digital products later: protected download links and download limits.

## 5. India launch and future international pricing

- The initial storefront targets India only (`IN`) and uses INR pricing.
- International markets are a later phase and remain inactive until country coverage, local pricing, payment acceptance, tax treatment, shipping, customs, and customer policies are approved.
- Each active market represents one or more countries/regions and has a currency.
- Product variants may have a separately configured price for each market. Market prices are authoritative fixed prices; currency conversion is not used to calculate checkout totals.
- Customers can select a market. The selected market is confirmed against the shipping address before checkout totals are calculated.
- IP geolocation may suggest a market, but it must not silently determine the price or override a customer's explicit selection.
- A market cannot be used for checkout until its payment provider, tax treatment, and shipping rates are configured.

## 6. Non-goals for the first release

- Marketplace or multi-vendor selling.
- Complex loyalty points.
- Subscription commerce.
- Live chat or Socket.IO features in the customer storefront.
- Fully custom payment-card handling.
- Native mobile apps.

## 7. Success criteria

- A visitor can find a product, select a valid variant, pay, and receive confirmation without assistance.
- Inventory cannot become negative through normal concurrent checkout attempts.
- Failed payments do not create paid orders.
- Duplicate webhooks do not duplicate orders, emails, or fulfilment actions.
- Product images load quickly on mobile and desktop.
- Keyboard navigation, visible focus, semantic labels, and reduced-motion behavior work across the store.
- The store can be deployed from GitHub with a repeatable production build.

## 8. User roles

- **Visitor:** browses products and uses guest checkout.
- **Customer:** manages profile, addresses, and order history.
- **Staff:** manages products, inventory, fulfilment, and support tasks.
- **Admin:** manages staff access, settings, discounts, and audit records.

## 9. Launch phases

### Phase 1 — Foundation

Catalog, product pages, cart, guest checkout, payments, order records, email confirmation, admin product management, and responsive design.

### Phase 2 — Operations

Customer accounts, Google sign-in, inventory history, shipping automation, discounts, refunds, admin roles, analytics, and monitoring.

### Phase 3 — Brand experiences

Limited-edition drops, product storytelling, editorial collections, waitlists, pre-orders, digital products, and campaign landing pages.

