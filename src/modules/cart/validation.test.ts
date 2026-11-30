import { describe, expect, it } from 'vitest';
import { cartMutationSchema, checkoutSchema, discountSchema } from './validation';

describe('commerce request validation', () => {
  it('accepts bounded cart changes and rejects invalid quantities', () => {
    expect(cartMutationSchema.safeParse({ action: 'add', variantId: 'b6d04d09-6d38-4b2b-b870-44f72a32167f', quantity: 2 }).success).toBe(true);
    expect(cartMutationSchema.safeParse({ action: 'quantity', variantId: 'b6d04d09-6d38-4b2b-b870-44f72a32167f', quantity: 0 }).success).toBe(false);
  });

  it('normalizes a country code and strips control and markup characters from address text', () => {
    const result = checkoutSchema.safeParse({ email: 'buyer@example.com', shippingAddress: { name: '<A>da\u0000', line1: '1 Studio Street', line2: '', city: 'Mumbai', region: 'MH', postalCode: '400001', country: 'in' } });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.shippingAddress.country).toBe('IN');
      expect(result.data.shippingAddress.name).toBe('Ada');
    }
  });

  it('normalizes discount codes and rejects malformed codes', () => {
    expect(discountSchema.parse({ code: ' studio-10 ' }).code).toBe('STUDIO-10');
    expect(discountSchema.safeParse({ code: '<script>' }).success).toBe(false);
  });
});
