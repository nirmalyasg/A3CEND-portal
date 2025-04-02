// Migration script to add a dedicated summary column to the course_content table

import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

// Configure WebSocket for Neon serverless
neonConfig.webSocketConstructor = ws;

// Create a connection to the database
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrateSummaryColumn() {
  try {
    console.log('Starting migration to add summary column to course_content table...');
    
    // First, check if the column already exists
    const checkColumnSql = `
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'course_content' AND column_name = 'summary';
    `;
    
    const columnExistsResult = await pool.query(checkColumnSql);
    
    if (columnExistsResult.rows && columnExistsResult.rows.length > 0) {
      console.log('Summary column already exists, skipping creation.');
    } else {
      // Add the summary column to the table
      const addColumnSql = `
        ALTER TABLE course_content ADD COLUMN summary TEXT;
      `;
      
      await pool.query(addColumnSql);
      console.log('Added summary column to course_content table');
    }
    
    // Migrate existing summaries from metadata JSON to the new column
    console.log('Migrating existing summaries from metadata to the summary column...');
    
    const migrationSql = `
      UPDATE course_content
      SET summary = metadata->>'summary'
      WHERE metadata->>'summary' IS NOT NULL AND summary IS NULL;
    `;
    
    const result = await pool.query(migrationSql);
    console.log(`Migrated ${result.rowCount || 0} existing summaries`);
    
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Error during migration:', error);
    throw error;
  } finally {
    // Properly close the connection
    await pool.end();
  }
}

// Run the migration
migrateSummaryColumn()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });