import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';

export function createFixtureDatabase() {
  const client = new PGlite();
  return { client, db: drizzle(client) };
}
