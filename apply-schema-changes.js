// Script to apply schema changes directly using drizzle-orm
import { drizzle } from 'drizzle-orm/neon-serverless';
import { Client } from '@neondatabase/serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create temp dir for migrations
const migrationsFolder = path.join(__dirname, '.migrations-temp');
if (!fs.existsSync(migrationsFolder)) {
  fs.mkdirSync(migrationsFolder, { recursive: true });
}

// Create a simple migration file
const migrationContent = `
ALTER TABLE development_plans
ADD COLUMN learning_path_ids INTEGER[] DEFAULT '{}',
ADD COLUMN duration INTEGER,
ADD COLUMN focus_areas TEXT[] DEFAULT '{}';

ALTER TABLE development_goals
ADD COLUMN specific TEXT,
ADD COLUMN measurable TEXT,
ADD COLUMN achievable TEXT,
ADD COLUMN relevant TEXT,
ADD COLUMN time_bound TEXT;
`;

fs.writeFileSync(path.join(migrationsFolder, '0000_schema_changes.sql'), migrationContent);

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is required');
    process.exit(1);
  }
  
  console.log('Connecting to database...');
  
  try {
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    const db = drizzle(client);
    
    console.log('Running migrations...');
    await migrate(db, { migrationsFolder });
    
    console.log('Migrations completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error during migration:', error);
    process.exit(1);
  }
}

main();