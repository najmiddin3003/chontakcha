import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const g = globalThis as unknown as { sql?: postgres.Sql };

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL berilmagan (.env.example ga qarang)');
  return postgres(url, { max: 5, idle_timeout: 20, prepare: false });
}

const sql = (g.sql ??= connect());
export const db = drizzle(sql, { schema });
export { schema };
