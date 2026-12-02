# byphixel Commerce — Design System

## 1. Design direction

Create a pixel-led commerce world using byphixel’s existing visual identity. The interface should combine pixel graphics, sharp UI details, editorial typography, and calm product photography. Pixel treatment should be intentional—not applied to every surface.

The store must feel experimental while shopping remains obvious. Product name, price, variant selection, stock state, and purchase action always take visual priority over decoration.

## 2. Brand asset

The supplied `logo.webp` is the starting logo asset. Copy it into the new project’s brand asset directory after verifying its license, transparency, and output sizes.

Required variants:

- Full logo for large dark surfaces.
- Symbol mark for compact navigation and favicon.
- Monochrome mark for light surfaces.
- Pixel logo treatment for campaign moments only.

Never stretch the logo. Preserve its aspect ratio and provide enough clear space around it.

## 3. Color tokens

Use black for the canvas, Soft Ivory Mist (#FAFFF3) for text and light panels, and Creamy Dawn (#C0F53D) for actions. Secondary tones mix ivory with black. Preserve the original colors of product photographs so buyers can compare variants.

```css
:root {
  --ink: #000000;
  --surface: #191A18;
  --accent: #C0F53D;
  --accent-hover: #D2F877;
  --paper: #FAFFF3;
  --mist: #E6EBDF;
  --muted: #B7BBB2;
  --line: #474943;
  --danger: #FAFFF3;
  --success: #C0F53D;
}
```

Use dark text on white and lime controls. Identify the current destination with an underline and report errors and availability in words. Keyboard focus must remain visible on both light and dark surfaces.

## 4. Typography

Use the Geist family supplied by the project:

```ts
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { GeistPixel } from 'geist/font/pixel/variable';
import {
  GeistPixelSquare,
  GeistPixelGrid,
  GeistPixelCircle,
  GeistPixelTriangle,
  GeistPixelLine,
} from 'geist/font/pixel';
import {
  GeistSerif,
  GeistSerifRegular,
  GeistSerifSquare,
  GeistSerifTriangle,
  GeistSerifHeart,
} from 'geist/font/serif';
```

Recommended roles:

- `GeistSans`: navigation, product names, prices, forms, body copy.
- `GeistMono`: SKUs, labels, stock states, timestamps, technical metadata.
- `GeistPixel`: product drops, campaign headlines, badges, decorative display moments.
- `GeistSerif`: editorial collection stories and selected product storytelling.
- Pixel display variants: use sparingly for labels, icons, and controlled campaign treatments.

Do not use pixel fonts for long body copy, form instructions, prices, or legal text.

## 5. React Bits usage

React Bits components may be used for visual primitives such as text reveals, animated backgrounds, cursor moments, pixel transitions, and interactive cards.

Before adding a component:

1. Check its bundle cost and dependencies.
2. Convert it to TypeScript if needed.
3. Remove unnecessary global styles.
4. Add keyboard and reduced-motion behavior.
5. Verify mobile performance.
6. Keep the component behind a local wrapper so the design can change later.

Avoid decorative animation in checkout, account, payment, error, and legal flows.

## 6. Layout principles

- Mobile-first responsive layout.
- Product cards use consistent image ratios.
- Keep price and purchase actions visible without excessive scrolling.
- Use a strong 12-column desktop grid and a simple mobile stack.
- Use generous spacing around editorial moments, not between every commerce control.
- Keep cart and checkout calm, clear, and low-motion.

## 7. Interaction states

Every interactive component needs:

- Default
- Hover
- Focus-visible
- Pressed
- Disabled
- Loading
- Success
- Error
- Reduced-motion behavior

## 8. Component vocabulary

- `PixelNoise`
- `PixelReveal`
- `PixelMarquee`
- `ProductCard`
- `ProductGallery`
- `VariantSelector`
- `StockIndicator`
- `PriceBlock`
- `AddToCartButton`
- `CartDrawer`
- `CheckoutSummary`
- `AccountPanel`
- `AdminDataTable`

