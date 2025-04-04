/**
 * This script updates the session_notes table structure to support structured coaching sessions with progress stages
 * Run this script to add progressStage and sessionStructure columns to the session_notes table
 */

const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function updateSessionNotesStructure() {
  const client = await pool.connect();
  
  try {
    console.log('Starting schema update: Adding progressStage and sessionStructure columns to session_notes table...');
    
    // Check if progressStage column exists
    const checkProgressStageResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' 
      AND column_name = 'progress_stage'
    `);
    
    // Check if sessionStructure column exists
    const checkSessionStructureResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' 
      AND column_name = 'session_structure'
    `);
    
    // Add progressStage column if it doesn't exist
    if (checkProgressStageResult.rows.length === 0) {
      await client.query(`
        ALTER TABLE session_notes 
        ADD COLUMN progress_stage INTEGER DEFAULT 1
      `);
      console.log('Successfully added progress_stage column to session_notes table.');
    } else {
      console.log('Column progress_stage already exists in session_notes table.');
    }
    
    // Add sessionStructure column if it doesn't exist
    if (checkSessionStructureResult.rows.length === 0) {
      await client.query(`
        ALTER TABLE session_notes 
        ADD COLUMN session_structure JSONB DEFAULT NULL
      `);
      console.log('Successfully added session_structure column to session_notes table.');
    } else {
      console.log('Column session_structure already exists in session_notes table.');
    }
    
    // Update the note_type enum to include the new types
    console.log('Updating existing session notes to ensure compatibility with new note types...');
    await client.query(`
      -- Make sure the noteType column has the right values
      -- This won't change anything for rows that already have a valid value
      UPDATE session_notes
      SET note_type = 'note'
      WHERE note_type IS NULL OR note_type NOT IN ('note', 'key_point', 'action_item', 'feedback', 'goal', 'progress', 'action_plan', 'review')
    `);
    
    console.log('Schema update completed successfully.');
    
  } catch (error) {
    console.error('Error updating schema:', error);
  } finally {
    client.release();
    pool.end();
  }
}

updateSessionNotesStructure().catch(console.error);