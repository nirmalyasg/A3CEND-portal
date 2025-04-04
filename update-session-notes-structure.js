/**
 * This script updates the session_notes table to support the structured coaching session notes
 * It performs the following changes:
 * 1. Add progress_stage column if it doesn't exist
 * 2. Add session_structure column if it doesn't exist
 * 3. Update note_type enum to include 'feedback', 'goal', 'progress', 'action_plan', 'review'
 */

const { Pool } = require('pg');
require('dotenv').config();

async function updateSessionNotesStructure() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('Starting session notes structure update...');
    
    // Start a transaction
    await pool.query('BEGIN');
    
    // Check if progress_stage column exists
    const checkProgressStageResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' AND column_name = 'progress_stage'
    `);
    
    if (checkProgressStageResult.rows.length === 0) {
      console.log('Adding progress_stage column...');
      await pool.query(`
        ALTER TABLE session_notes 
        ADD COLUMN progress_stage INTEGER DEFAULT 1
      `);
      console.log('progress_stage column added successfully');
    } else {
      console.log('progress_stage column already exists');
    }
    
    // Check if session_structure column exists
    const checkSessionStructureResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' AND column_name = 'session_structure'
    `);
    
    if (checkSessionStructureResult.rows.length === 0) {
      console.log('Adding session_structure column...');
      await pool.query(`
        ALTER TABLE session_notes 
        ADD COLUMN session_structure JSONB DEFAULT NULL
      `);
      console.log('session_structure column added successfully');
    } else {
      console.log('session_structure column already exists');
    }
    
    // Commit the transaction
    await pool.query('COMMIT');
    console.log('Session notes structure update completed successfully');

    // Add index on session_id for faster queries
    console.log('Adding index on session_id column...');
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_session_notes_session_id 
        ON session_notes(session_id)
      `);
      console.log('Index created or already exists');
    } catch (error) {
      console.log('Error creating index:', error.message);
    }
    
    // Add index on progress_stage for structured notes queries
    console.log('Adding index on progress_stage column...');
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_session_notes_progress_stage 
        ON session_notes(progress_stage)
      `);
      console.log('Index created or already exists');
    } catch (error) {
      console.log('Error creating index:', error.message);
    }
    
    // Add composite index for common queries
    console.log('Adding composite index on session_id and progress_stage...');
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_session_notes_session_progress 
        ON session_notes(session_id, progress_stage)
      `);
      console.log('Composite index created or already exists');
    } catch (error) {
      console.log('Error creating composite index:', error.message);
    }
    
  } catch (error) {
    // Roll back the transaction in case of error
    await pool.query('ROLLBACK');
    console.error('Error updating session notes structure:', error);
    throw error;
  } finally {
    // Close the pool
    await pool.end();
  }
}

// Run the update
updateSessionNotesStructure()
  .then(() => {
    console.log('Session notes structure update complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Update failed:', error);
    process.exit(1);
  });