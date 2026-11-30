import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/security/origin', () => ({ hasSameOrigin: vi.fn(() => true) }));
vi.mock('@/lib/security/rate-limit', () => ({
  enforceRateLimit: vi.fn(async () => true),
  requestRateKey: vi.fn(() => 'admin-api:test-ip'),
  identityRateKey: vi.fn(() => 'admin-api:identity:test-user'),
}));
vi.mock('@/modules/admin/access', () => ({ getStaffAccess: vi.fn(async () => null) }));

import { NextRequest } from 'next/server';
import { hasSameOrigin } from '@/lib/security/origin';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { getStaffAccess } from '@/modules/admin/access';
import { authorizeStaffRequest } from './http';

const request = () => new NextRequest('https://shop.example/api/admin/orders', { method: 'POST', headers: { origin: 'https://shop.example' } });

describe('admin API authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(hasSameOrigin).mockReturnValue(true);
    vi.mocked(enforceRateLimit).mockResolvedValue(true);
    vi.mocked(getStaffAccess).mockResolvedValue(null);
  });

  it('rejects cross-origin state changes before authorization', async () => {
    vi.mocked(hasSameOrigin).mockReturnValue(false);
    const result = await authorizeStaffRequest(request());
    expect('response' in result && result.response?.status).toBe(403);
    expect(getStaffAccess).not.toHaveBeenCalled();
  });

  it('rejects requests when the IP rate limit is exceeded', async () => {
    vi.mocked(enforceRateLimit).mockResolvedValue(false);
    const result = await authorizeStaffRequest(request());
    expect('response' in result && result.response?.status).toBe(429);
    expect(getStaffAccess).not.toHaveBeenCalled();
  });

  it('requires a staff account for protected routes', async () => {
    const result = await authorizeStaffRequest(request());
    expect('response' in result && result.response?.status).toBe(401);
  });

  it('denies staff access to administrator-only operations', async () => {
    vi.mocked(getStaffAccess).mockResolvedValue({ userId: 'staff-user', role: 'staff', email: 'staff@example.test' });
    const result = await authorizeStaffRequest(request(), 'admin');
    expect('response' in result && result.response?.status).toBe(403);
  });

  it('grants administrator access after same-origin and account limits pass', async () => {
    vi.mocked(getStaffAccess).mockResolvedValue({ userId: 'admin-user', role: 'admin', email: 'admin@example.test' });
    const result = await authorizeStaffRequest(request(), 'admin');
    expect('access' in result && result.access?.role).toBe('admin');
    expect(enforceRateLimit).toHaveBeenCalledTimes(2);
  });
});
