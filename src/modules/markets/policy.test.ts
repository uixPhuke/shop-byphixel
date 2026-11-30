import { describe, expect, it } from 'vitest';
import { indiaLaunchMarket, isIndiaLaunchMarket } from './policy';

describe('India launch market policy', () => {
  it('defines India as the sole launch market in INR', () => {
    expect(indiaLaunchMarket).toEqual({ code: 'IN', name: 'India', currency: 'INR', countries: ['IN'] });
  });

  it('accepts only the exact India market configuration', () => {
    expect(isIndiaLaunchMarket({ code: 'IN', currency: 'INR', countries: ['IN'] })).toBe(true);
    expect(isIndiaLaunchMarket({ code: 'US', currency: 'USD', countries: ['US'] })).toBe(false);
    expect(isIndiaLaunchMarket({ code: 'IN', currency: 'USD', countries: ['IN'] })).toBe(false);
    expect(isIndiaLaunchMarket({ code: 'IN', currency: 'INR', countries: ['IN', 'US'] })).toBe(false);
  });
});
