/**
 * This script updates the user_goals table schema to match our simplified schema
 * Run this script to apply the changes
 */

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function updateGoalSchema() {
  console.log('Starting schema update for user_goals table...');
  const client = await pool.connect();

  try {
    // Create the SMART goal fields if they don't exist
    await client.query(`
      ALTER TABLE user_goals
      ADD COLUMN IF NOT EXISTS specific_objective TEXT,
      ADD COLUMN IF NOT EXISTS measurable_outcome TEXT,
      ADD COLUMN IF NOT EXISTS achievable_steps TEXT,
      ADD COLUMN IF NOT EXISTS relevance_explanation TEXT,
      ADD COLUMN IF NOT EXISTS is_linked_to_coaching_sessions BOOLEAN DEFAULT false
    `);

    console.log('✅ Successfully added SMART goal fields to user_goals table');
    
    console.log('Schema update completed successfully!');
  } catch (error) {
    console.error('❌ Error updating schema:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the function
updateGoalSchema().then(() => {
  console.log('Script execution completed');
}).catch(err => {
  console.error('Script execution failed:', err);
});