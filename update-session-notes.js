// Simple script to execute a direct SQL query to add note_type column
// This follows the documentation guidance to use SQL directly when necessary

import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function addNoteTypeColumn() {
  const client = await pool.connect();
  try {
    console.log('Starting schema update: Adding note_type column to session_notes table...');
    
    // Check if column exists first
    const checkResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' 
      AND column_name = 'note_type'
    `);
    
    if (checkResult.rows.length > 0) {
      console.log('Column note_type already exists in session_notes table. No changes needed.');
      return;
    }
    
    // Add the column if it doesn't exist
    await client.query(`
      ALTER TABLE session_notes 
      ADD COLUMN note_type TEXT DEFAULT 'note'
    `);
    
    console.log('Successfully added note_type column to session_notes table.');
    
    // Update existing action items to have the proper note_type
    await client.query(`
      UPDATE session_notes 
      SET note_type = 'action_item' 
      WHERE is_action = true
    `);
    
    console.log('Successfully updated existing action items to have note_type = action_item');
    
  } catch (error) {
    console.error('Error updating schema:', error);
  } finally {
    client.release();
    pool.end();
  }
}

addNoteTypeColumn().catch(console.error);