/**
 * Script to push schema changes to the database
 * This adds status, summary, and error fields to the course_content table
 */
import 'dotenv/config';
import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function updateCourseContentTable() {
  const client = await pool.connect();
  try {
    console.error('Starting schema update for course_content table');
    
    // Check if summary column exists
    const checkSummaryColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'course_content' AND column_name = 'summary'
    `);
    
    if (checkSummaryColumn.rows.length === 0) {
      console.error('Adding summary column');
      await client.query(`
        ALTER TABLE course_content 
        ADD COLUMN summary TEXT
      `);
      console.error('summary column added successfully');
    } else {
      console.error('summary column already exists');
    }
    
    // Check if status column exists
    const checkStatusColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'course_content' AND column_name = 'status'
    `);
    
    if (checkStatusColumn.rows.length === 0) {
      console.error('Adding status column');
      await client.query(`
        ALTER TABLE course_content 
        ADD COLUMN status TEXT DEFAULT 'pending'
      `);
      console.error('status column added successfully');
    } else {
      console.error('status column already exists');
    }
    
    // Check if error column exists
    const checkErrorColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'course_content' AND column_name = 'error'
    `);
    
    if (checkErrorColumn.rows.length === 0) {
      console.error('Adding error column');
      await client.query(`
        ALTER TABLE course_content 
        ADD COLUMN error TEXT
      `);
      console.error('error column added successfully');
    } else {
      console.error('error column already exists');
    }
    
    console.error('Schema update completed successfully');
  } catch (error) {
    console.error('Error updating schema:', error);
  } finally {
    client.release();
  }
}

updateCourseContentTable()
  .then(() => {
    console.error('Schema update script completed');
    process.exit(0);
  })
  .catch(err => {
    console.error('Error running schema update script:', err);
    process.exit(1);
  });