import { describe, expect, it } from 'vitest';
import { calculateTax } from './tax';

describe('market tax calculations', () => {
  it('adds exclusive tax to discounted merchandise without taxing shipping by default', () => {
    expect(calculateTax({ subtotalMinor: 10000, discountMinor: 1000, shippingMinor: 500, taxRateBasisPoints: 1800, taxInclusive: false, taxShipping: false }))
      .toEqual({ taxableMinor: 9000, taxMinor: 1620, totalMinor: 11120 });
  });

  it('extracts inclusive tax without adding it to the customer total', () => {
    expect(calculateTax({ subtotalMinor: 11800, discountMinor: 0, shippingMinor: 0, taxRateBasisPoints: 1800, taxInclusive: true, taxShipping: false }))
      .toEqual({ taxableMinor: 11800, taxMinor: 1800, totalMinor: 11800 });
  });

  it('includes shipping in the tax base only when configured', () => {
    expect(calculateTax({ subtotalMinor: 10000, discountMinor: 0, shippingMinor: 500, taxRateBasisPoints: 1000, taxInclusive: false, taxShipping: true }).taxMinor).toBe(1050);
  });
});
