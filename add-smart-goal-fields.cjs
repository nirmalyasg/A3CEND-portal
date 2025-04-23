/**
 * This script adds the SMART goal fields to the user_goals table
 * Simple script to directly modify the schema without using Drizzle
 */

const { Pool } = require('pg');
require('dotenv').config();

async function main() {
  console.log('Starting to add SMART goal fields to user_goals table...');
  
  try {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    // First check if the table exists
    const checkTableResult = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'user_goals'
      );
    `);

    const tableExists = checkTableResult.rows[0].exists;
    
    if (!tableExists) {
      console.log('⚠️ user_goals table does not exist. Creating it first...');
      
      // Create the user_goals table if it doesn't exist
      await pool.query(`
        CREATE TABLE IF NOT EXISTS user_goals (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL,
          title TEXT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          specific_objective TEXT,
          measurable_outcome TEXT,
          achievable_steps TEXT,
          relevance_explanation TEXT,
          is_linked_to_coaching_sessions BOOLEAN DEFAULT false
        );
      `);
      
      console.log('✅ user_goals table created successfully!');
    } else {
      console.log('✅ user_goals table exists, adding SMART goal fields...');
      
      // Add the SMART goal fields if they don't already exist
      await pool.query(`
        ALTER TABLE user_goals
        ADD COLUMN IF NOT EXISTS specific_objective TEXT,
        ADD COLUMN IF NOT EXISTS measurable_outcome TEXT,
        ADD COLUMN IF NOT EXISTS achievable_steps TEXT,
        ADD COLUMN IF NOT EXISTS relevance_explanation TEXT,
        ADD COLUMN IF NOT EXISTS is_linked_to_coaching_sessions BOOLEAN DEFAULT false;
      `);
      
      console.log('✅ SMART goal fields added successfully!');
    }
    
    // Check the current schema
    const columnsResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'user_goals';
    `);
    
    console.log('\nCurrent user_goals table schema:');
    columnsResult.rows.forEach(row => {
      console.log(`- ${row.column_name}`);
    });
    
    await pool.end();
    console.log('\n✅ Script completed successfully!');
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

main();