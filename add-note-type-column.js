/**
 * This script adds the note_type column to the session_notes table
 * Run this script to update the schema for the note type functionality
 */

import { db } from './server/db.js';
import { sql } from 'drizzle-orm';

async function addNoteTypeColumn() {
  try {
    console.log('Starting migration: Adding note_type column to session_notes table...');
    
    // Check if the column already exists
    const checkColumnQuery = sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'session_notes' 
      AND column_name = 'note_type'
    `;
    
    const checkResult = await db.execute(checkColumnQuery);
    
    if (checkResult.rows.length > 0) {
      console.log('note_type column already exists, skipping migration.');
      return;
    }
    
    // Add the note_type column if it doesn't exist
    const addColumnQuery = sql`
      ALTER TABLE session_notes 
      ADD COLUMN note_type TEXT DEFAULT 'note'
    `;
    
    await db.execute(addColumnQuery);
    
    console.log('Successfully added note_type column to session_notes table.');
    
    // Update existing action items to have the proper note_type
    const updateActionItemsQuery = sql`
      UPDATE session_notes 
      SET note_type = 'action_item' 
      WHERE is_action = true
    `;
    
    await db.execute(updateActionItemsQuery);
    
    console.log('Successfully updated existing action items with note_type = action_item');
    
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    process.exit(0);
  }
}

// Run the migration
addNoteTypeColumn();