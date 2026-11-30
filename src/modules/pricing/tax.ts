export function calculateTax(input: {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxRateBasisPoints: number;
  taxInclusive: boolean;
  taxShipping: boolean;
}) {
  const merchandiseMinor = Math.max(0, input.subtotalMinor - input.discountMinor);
  const taxableMinor = merchandiseMinor + (input.taxShipping ? input.shippingMinor : 0);
  const taxMinor = input.taxInclusive
    ? Math.round(taxableMinor * input.taxRateBasisPoints / (10000 + input.taxRateBasisPoints))
    : Math.round(taxableMinor * input.taxRateBasisPoints / 10000);
  const totalMinor = merchandiseMinor + input.shippingMinor + (input.taxInclusive ? 0 : taxMinor);
  return { taxMinor, totalMinor, taxableMinor };
}
