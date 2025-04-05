/**
 * This script adds the action_start_date, action_end_date, and resource_link columns to the session_notes table
 * Run this script to update the schema for the enhanced action items with dates and resource links
 */

const { Pool } = require('pg');
require('dotenv').config();

async function updateSessionNotesActionDates() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('Starting session notes action dates update...');
    
    // Start a transaction
    await pool.query('BEGIN');
    
    // Check if action_start_date column exists
    const checkActionStartDateResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' AND column_name = 'action_start_date'
    `);
    
    if (checkActionStartDateResult.rows.length === 0) {
      console.log('Adding action_start_date column...');
      await pool.query(`
        ALTER TABLE session_notes 
        ADD COLUMN action_start_date TIMESTAMP
      `);
      console.log('action_start_date column added successfully');
    } else {
      console.log('action_start_date column already exists');
    }
    
    // Check if action_end_date column exists
    const checkActionEndDateResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' AND column_name = 'action_end_date'
    `);
    
    if (checkActionEndDateResult.rows.length === 0) {
      console.log('Adding action_end_date column...');
      await pool.query(`
        ALTER TABLE session_notes 
        ADD COLUMN action_end_date TIMESTAMP
      `);
      console.log('action_end_date column added successfully');
    } else {
      console.log('action_end_date column already exists');
    }
    
    // Check if resource_link column exists
    const checkResourceLinkResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' AND column_name = 'resource_link'
    `);
    
    if (checkResourceLinkResult.rows.length === 0) {
      console.log('Adding resource_link column...');
      await pool.query(`
        ALTER TABLE session_notes 
        ADD COLUMN resource_link TEXT
      `);
      console.log('resource_link column added successfully');
    } else {
      console.log('resource_link column already exists');
    }
    
    // Commit the transaction
    await pool.query('COMMIT');
    console.log('Session notes action dates update completed successfully');
    
  } catch (error) {
    // Roll back the transaction in case of error
    await pool.query('ROLLBACK');
    console.error('Error updating session notes action dates:', error);
    throw error;
  } finally {
    // Close the pool
    await pool.end();
  }
}

// Run the update
updateSessionNotesActionDates()
  .then(() => {
    console.log('Session notes action dates update complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Update failed:', error);
    process.exit(1);
  });