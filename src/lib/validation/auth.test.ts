import { describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { createFixtureDatabase } from '@/test/fixture-db';
import { emailAuthSchema, safeReturnPath, sanitizePlainText } from './auth';

describe('foundation fixtures', () => {
  it('connects to the isolated PostgreSQL fixture database', async () => {
    const { client, db } = createFixtureDatabase();
    try {
      const result = await db.execute<{ ok: number }>(sql`select 1 as ok`);
      expect(result.rows[0]?.ok).toBe(1);
    } finally {
      await client.close();
    }
  });

  it('validates email auth input and rejects weak passwords', () => {
    expect(emailAuthSchema.safeParse({ email: 'shop@example.com', password: 'long-enough', intent: 'sign-in' }).success).toBe(true);
    expect(emailAuthSchema.safeParse({ email: 'shop@example.com', password: 'short', intent: 'sign-in' }).success).toBe(false);
  });

  it('only allows same-site paths for post-auth redirects', () => {
    expect(safeReturnPath('/orders')).toBe('/orders');
    expect(safeReturnPath('//example.com')).toBe('/');
    expect(safeReturnPath('/\\example.com')).toBe('/');
    expect(safeReturnPath('https://example.com')).toBe('/');
  });

  it('removes control characters and bounds user-provided text', () => {
    expect(sanitizePlainText('a\u0000b', 1)).toBe('a');
  });
});
