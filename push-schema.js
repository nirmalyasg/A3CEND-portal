import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const main = async () => {
  try {
    // Database connection
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      console.error('DATABASE_URL environment variable is not set');
      process.exit(1);
    }
    
    console.log('Connecting to database...');
    const client = postgres(databaseUrl, { ssl: 'require', max: 1 });
    const db = drizzle(client);
    
    console.log('Starting schema migration...');
    await migrate(db, { migrationsFolder: join(__dirname, 'migrations') });
    
    console.log('Migration completed successfully!');
    
    // Close connection
    await client.end();
    console.log('Database connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error during migration:', error);
    process.exit(1);
  }
};

main();