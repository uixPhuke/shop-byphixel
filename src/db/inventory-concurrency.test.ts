import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createFixtureDatabase } from '@/test/fixture-db';

async function applyMigrations(client: ReturnType<typeof createFixtureDatabase>['client']) {
  const files = [
    'drizzle/0000_massive_lady_vermin.sql',
    'drizzle/0001_glamorous_mentallo.sql',
    'drizzle/0002_flat_darkhawk.sql',
    'drizzle/0003_flawless_shard.sql',
  ];
  for (const file of files) await client.exec(readFileSync(file, 'utf8'));
}

describe('limited inventory reservation concurrency', () => {
  it('never reserves more stock than is available when checkouts race', async () => {
    const { client } = createFixtureDatabase();
    try {
      await applyMigrations(client);
      const { rows: productRows } = await client.query<{ id: string }>(
        `insert into products (slug, title, product_type, status) values ('last-print', 'Last print', 'poster', 'active') returning id`,
      );
      const productId = productRows[0]?.id;
      expect(productId).toBeTruthy();
      const { rows: variantRows } = await client.query<{ id: string }>(
        `insert into product_variants (product_id, sku, title) values ($1, 'POSTER-LAST-ONE', 'A2') returning id`, [productId],
      );
      const variantId = variantRows[0]?.id;
      expect(variantId).toBeTruthy();
      await client.query(`insert into inventory_items (variant_id, available_quantity) values ($1, 1)`, [variantId]);

      // This is the same guarded atomic UPDATE used by checkout's reservation transaction.
      const reserveOne = () => client.query<{ id: string }>(
        `update inventory_items set available_quantity = available_quantity - 1, reserved_quantity = reserved_quantity + 1 where variant_id = $1 and available_quantity >= 1 returning id`, [variantId],
      );
      const attempts = await Promise.all([reserveOne(), reserveOne()]);
      expect(attempts.map((attempt) => attempt.rows.length).sort()).toEqual([0, 1]);
      const { rows } = await client.query<{ available_quantity: number; reserved_quantity: number }>(
        `select available_quantity, reserved_quantity from inventory_items where variant_id = $1`, [variantId],
      );
      expect(rows[0]).toEqual({ available_quantity: 0, reserved_quantity: 1 });
    } finally {
      await client.close();
    }
  });
});
