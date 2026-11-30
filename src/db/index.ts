import 'server-only';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

let pool: Pool | undefined;

export function getDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not configured.');
  const ssl = process.env.DATABASE_SSL === 'false'
    ? false
    : connectionString.includes('localhost')
      ? false
      : { rejectUnauthorized: true };
  pool ??= new Pool({ connectionString, max: 5, ssl });
  return drizzle(pool, { schema });
}
