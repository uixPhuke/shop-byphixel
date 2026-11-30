import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { createFixtureDatabase } from '@/test/fixture-db';

describe('generated commerce migrations', () => {
  it('apply together to an isolated PostgreSQL fixture', async () => {
    const { client, db } = createFixtureDatabase();
    try {
      const base = readFileSync('drizzle/0000_massive_lady_vermin.sql', 'utf8');
      const commerce = readFileSync('drizzle/0001_glamorous_mentallo.sql', 'utf8');
      const taxConfig = readFileSync('drizzle/0002_flat_darkhawk.sql', 'utf8');
      const checkoutExpiry = readFileSync('drizzle/0003_flawless_shard.sql', 'utf8');
      await client.exec(`${base}\n${commerce}\n${taxConfig}\n${checkoutExpiry}`);
      const result = await db.execute<{ count: string }>(sql`select count(*)::text as count from information_schema.tables where table_schema = 'public'`);
      expect(Number(result.rows[0]?.count)).toBeGreaterThanOrEqual(27);
      const indexes = await db.execute<{ indexname: string }>(sql`select indexname from pg_indexes where schemaname = 'public' and indexname = 'orders_open_cart_unique'`);
      expect(indexes.rows).toHaveLength(1);
    } finally { await client.close(); }
  });
});
