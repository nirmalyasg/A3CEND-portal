/**
 * This script adds the action_assignee column to the session_notes table
 * Run this script to update the schema for the enhanced action items with assignee
 */

import 'dotenv/config';
import pg from 'pg';
const { Pool } = pg;

// Connect to PostgreSQL database
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function addActionAssigneeColumn() {
  const client = await pool.connect();
  
  try {
    // Start a transaction
    await client.query('BEGIN');
    
    console.log('Checking if column already exists...');
    
    // Check if column already exists (to make this script idempotent)
    const checkColumn = await client.query(`
      SELECT 
        COUNT(*) as count 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' 
        AND column_name = 'action_assignee'
    `);
    
    const columnExists = parseInt(checkColumn.rows[0].count, 10) > 0;
    
    if (columnExists) {
      console.log('Column already exists. No changes needed.');
      await client.query('COMMIT');
      return;
    }
    
    console.log('Adding action_assignee column...');
    
    // Add action_assignee column
    await client.query(`
      ALTER TABLE session_notes 
      ADD COLUMN action_assignee TEXT
    `);
    
    // Commit the transaction
    await client.query('COMMIT');
    console.log('Successfully added action_assignee column to session_notes table!');
    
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
addActionAssigneeColumn()
  .then(() => {
    console.log('Session notes schema update completed');
    process.exit(0);
  })
  .catch(err => {
    console.error('Session notes schema update failed:', err);
    process.exit(1);
  });