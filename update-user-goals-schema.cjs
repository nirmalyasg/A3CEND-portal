/**
 * This script updates the user_goals table to match the schema in schema.ts
 * Adds missing columns: status, priority, completedDate, learningPathId, skillIds, progress, and metrics
 */

const { Pool } = require('pg');
require('dotenv').config();

async function main() {
  console.log('Starting to update user_goals table schema...');
  
  try {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    // Check if the table exists
    const checkTableResult = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'user_goals'
      );
    `);

    const tableExists = checkTableResult.rows[0].exists;
    
    if (!tableExists) {
      console.error('❌ user_goals table does not exist. Please run add-smart-goal-fields.cjs first.');
      process.exit(1);
    }
    
    console.log('✅ user_goals table exists, adding missing columns...');
    
    // Add all missing columns to match schema.ts
    await pool.query(`
      ALTER TABLE user_goals
      ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'not_started',
      ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium',
      ADD COLUMN IF NOT EXISTS completed_date TIMESTAMP,
      ADD COLUMN IF NOT EXISTS learning_path_id INTEGER,
      ADD COLUMN IF NOT EXISTS skill_ids INTEGER[],
      ADD COLUMN IF NOT EXISTS progress INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS metrics JSONB;
    `);
    
    console.log('✅ Missing columns added successfully!');
    
    // Add foreign key constraint for learning_path_id if learning_paths table exists
    const checkLearningPathsResult = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'learning_paths'
      );
    `);

    const learningPathsExists = checkLearningPathsResult.rows[0].exists;
    
    if (learningPathsExists) {
      try {
        await pool.query(`
          ALTER TABLE user_goals
          ADD CONSTRAINT user_goals_learning_path_id_fkey
          FOREIGN KEY (learning_path_id)
          REFERENCES learning_paths(id);
        `);
        console.log('✅ Foreign key constraint added for learning_path_id');
      } catch (error) {
        // Foreign key might already exist or there might be other issues
        console.log('ℹ️ Note on foreign key:', error.message);
      }
    }
    
    // Also add the foreign key constraint for user_id if not already exists
    try {
      await pool.query(`
        ALTER TABLE user_goals
        ADD CONSTRAINT user_goals_user_id_fkey
        FOREIGN KEY (user_id)
        REFERENCES users(id);
      `);
      console.log('✅ Foreign key constraint added for user_id');
    } catch (error) {
      // Foreign key might already exist
      console.log('ℹ️ Note on user_id foreign key:', error.message);
    }
    
    // Check the current schema
    const columnsResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'user_goals'
      ORDER BY ordinal_position;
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