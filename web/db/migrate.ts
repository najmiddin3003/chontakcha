import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { db } from './index';

await migrate(db, { migrationsFolder: './db/migrations' });
console.log('Baza yangilandi');
process.exit(0);
