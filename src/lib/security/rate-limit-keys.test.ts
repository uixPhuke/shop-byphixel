import { describe, expect, it } from 'vitest';
import { identityRateKey, requestRateKey, requestSessionRateKey } from './rate-limit-keys';

describe('rate limit key construction', () => {
  it('scopes IP buckets by route and sanitizes the address', () => {
    const request = new Request('https://shop.example/api/cart', { headers: { 'x-real-ip': '192.0.2.4, forged' } });
    expect(requestRateKey(request, 'cart-write')).toBe('cart-write:192.0.2.4forged');
  });

  it('hashes cart tokens before using them in a session bucket', () => {
    const token = 'customer-cart-token-secret';
    const request = new Request('https://shop.example/api/cart', { headers: { cookie: `byphixel-cart=${token}` } });
    const key = requestSessionRateKey(request, 'cart-write');
    expect(key).toMatch(/^cart-write:session:[a-f0-9]{64}$/);
    expect(key).not.toContain(token);
    expect(requestSessionRateKey(new Request('https://shop.example'), 'cart-write')).toBeNull();
  });

  it('normalizes and hashes account identities', () => {
    expect(identityRateKey('login', 'Shopper@Example.com')).toBe(identityRateKey('login', ' shopper@example.com '));
    expect(identityRateKey('login', 'shopper@example.com')).not.toContain('shopper@example.com');
  });
});
