import 'server-only';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

let pool: Pool | undefined;

export function getDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not configured.');
  pool ??= new Pool({ connectionString, max: 5, ssl: connectionString.includes('localhost') ? false : { rejectUnauthorized: true } });
  return drizzle(pool, { schema });
}
