/**
 * This script removes the action_start_date and action_end_date columns from the session_notes table
 * Run this script to update the schema to remove the unneeded date fields, keeping only action_due_date
 */

import 'dotenv/config';
import pg from 'pg';
const { Pool } = pg;

// Connect to PostgreSQL database
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function removeActionDateFields() {
  const client = await pool.connect();
  
  try {
    // Start a transaction
    await client.query('BEGIN');
    
    console.log('Checking if columns exist...');
    
    // Check if columns exist
    const checkColumns = await client.query(`
      SELECT 
        column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' 
        AND column_name IN ('action_start_date', 'action_end_date')
    `);
    
    const existingColumns = checkColumns.rows.map(row => row.column_name);
    
    if (existingColumns.length === 0) {
      console.log('Columns do not exist. No changes needed.');
      await client.query('COMMIT');
      return;
    }
    
    console.log(`Found columns to remove: ${existingColumns.join(', ')}`);
    
    // Remove action_start_date column if it exists
    if (existingColumns.includes('action_start_date')) {
      console.log('Removing action_start_date column...');
      await client.query(`
        ALTER TABLE session_notes 
        DROP COLUMN action_start_date
      `);
    }
    
    // Remove action_end_date column if it exists
    if (existingColumns.includes('action_end_date')) {
      console.log('Removing action_end_date column...');
      await client.query(`
        ALTER TABLE session_notes 
        DROP COLUMN action_end_date
      `);
    }
    
    // Commit the transaction
    await client.query('COMMIT');
    console.log('Successfully removed action date columns from session_notes table!');
    
  } catch (error) {
    // Rollback in case of error
    await client.query('ROLLBACK');
    console.error('Error removing action date columns from session_notes table:', error);
    throw error;
  } finally {
    // Release the client back to the pool
    client.release();
  }
}

// Run the function
removeActionDateFields()
  .then(() => {
    console.log('Operation completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Operation failed:', error);
    process.exit(1);
  });