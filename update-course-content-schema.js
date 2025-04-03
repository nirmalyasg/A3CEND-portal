/**
 * Script to push schema changes to the database
 * This adds status and error fields to the course_content table
 */
import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL environment variable is required');
  process.exit(1);
}

// Connect to the database
const sql = neon(DATABASE_URL);

async function updateCourseContentTable() {
  try {
    console.log('Adding status and error columns to course_content table...');
    
    // Check if the columns already exist
    const checkStatus = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'course_content' AND column_name = 'status'
    `;
    
    const checkError = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'course_content' AND column_name = 'error'
    `;
    
    // Add the status column if it doesn't exist
    if (checkStatus.length === 0) {
      await sql`
        ALTER TABLE course_content 
        ADD COLUMN status TEXT DEFAULT 'pending'
      `;
      console.log('✅ Added status column to course_content table');
    } else {
      console.log('Status column already exists in course_content table');
    }
    
    // Add the error column if it doesn't exist
    if (checkError.length === 0) {
      await sql`
        ALTER TABLE course_content 
        ADD COLUMN error TEXT
      `;
      console.log('✅ Added error column to course_content table');
    } else {
      console.log('Error column already exists in course_content table');
    }
    
    console.log('✅ Schema update complete');
  } catch (error) {
    console.error('Error updating schema:', error);
    throw error;
  }
}

// Run the update
updateCourseContentTable()
  .then(() => {
    console.log('Schema update successful');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Schema update failed:', error);
    process.exit(1);
  });