/**
 * This script adds the action_start_date, action_end_date, and resource_link columns to the session_notes table
 * Run this script to update the schema for the enhanced action items with dates and resource links
 */

import 'dotenv/config';
import pg from 'pg';
const { Pool } = pg;

// Connect to PostgreSQL database
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function updateSessionNotesActionDates() {
  const client = await pool.connect();
  
  try {
    // Start a transaction
    await client.query('BEGIN');
    
    console.log('Checking if columns already exist...');
    
    // Check if columns already exist (to make this script idempotent)
    const checkColumns = await client.query(`
      SELECT 
        COUNT(*) as count 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' 
        AND column_name IN ('action_start_date', 'action_end_date', 'resource_link')
    `);
    
    const columnsCount = parseInt(checkColumns.rows[0].count, 10);
    
    if (columnsCount === 3) {
      console.log('All columns already exist. No changes needed.');
      await client.query('COMMIT');
      return;
    }
    
    console.log(`Found ${columnsCount} of 3 columns. Adding missing columns...`);
    
    // Check individual columns
    const columnChecks = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' 
        AND column_name IN ('action_start_date', 'action_end_date', 'resource_link')
    `);
    
    const existingColumns = columnChecks.rows.map(row => row.column_name);
    
    // Add action_start_date column if it doesn't exist
    if (!existingColumns.includes('action_start_date')) {
      console.log('Adding action_start_date column...');
      await client.query(`
        ALTER TABLE session_notes 
        ADD COLUMN action_start_date DATE
      `);
    }
    
    // Add action_end_date column if it doesn't exist
    if (!existingColumns.includes('action_end_date')) {
      console.log('Adding action_end_date column...');
      await client.query(`
        ALTER TABLE session_notes 
        ADD COLUMN action_end_date DATE
      `);
    }
    
    // Add resource_link column if it doesn't exist
    if (!existingColumns.includes('resource_link')) {
      console.log('Adding resource_link column...');
      await client.query(`
        ALTER TABLE session_notes 
        ADD COLUMN resource_link TEXT
      `);
    }
    
    // Commit the transaction
    await client.query('COMMIT');
    console.log('Successfully updated session_notes table with action date columns and resource link!');
    
  } catch (error) {
    // Rollback in case of error
    await client.query('ROLLBACK');
    console.error('Error updating session_notes table:', error);
    throw error;
  } finally {
    // Release the client back to the pool
    client.release();
  }
}

// Run the update function
updateSessionNotesActionDates()
  .then(() => {
    console.log('Session notes schema update completed');
    process.exit(0);
  })
  .catch(err => {
    console.error('Session notes schema update failed:', err);
    process.exit(1);
  });