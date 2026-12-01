import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const cartService = vi.hoisted(() => ({
  cartCookieMaxAge: 3600,
  cartCookieName: 'byphixel-cart',
  getCartSnapshot: vi.fn(),
  mutateCart: vi.fn(),
}));

vi.mock('@/modules/cart/service', () => cartService);
vi.mock('@/lib/security/origin', () => ({ hasSameOrigin: () => true }));
vi.mock('@/lib/security/rate-limit', () => ({
  enforceRateLimit: vi.fn().mockResolvedValue(true),
  requestRateKey: () => 'test-ip',
  requestSessionRateKey: () => 'test-session',
}));

import { POST } from './route';

describe('cart mutation route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('DATABASE_URL', 'postgresql://test:test@localhost:5432/test');
    cartService.mutateCart.mockResolvedValue('new-cart-session-token');
    cartService.getCartSnapshot.mockResolvedValue({ token: 'new-cart-session-token', lines: [] });
  });

  it('uses the newly created session for the response snapshot and cookie', async () => {
    const request = new NextRequest('http://localhost:3000/api/cart', {
      method: 'POST',
      headers: { origin: 'http://localhost:3000', 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'add', variantId: '00000000-0000-4000-8000-000000000001', quantity: 1 }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(cartService.getCartSnapshot).toHaveBeenCalledWith('new-cart-session-token');
    expect(response.cookies.get('byphixel-cart')?.value).toBe('new-cart-session-token');
    expect(await response.json()).not.toHaveProperty('token');
  });
});
