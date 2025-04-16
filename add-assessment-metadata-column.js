// This script adds the metadata column to assessment_assignments table
const { neon } = require('@neondatabase/serverless');
require('dotenv').config();

async function main() {
  try {
    console.log('Adding metadata column to assessment_assignments table...');
    
    // Create a connection to the database using the DATABASE_URL
    const sql = neon(process.env.DATABASE_URL);
    
    // Add the metadata column
    await sql(`
      ALTER TABLE assessment_assignments 
      ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT NULL;
    `);
    
    console.log('Successfully added metadata column to assessment_assignments table!');
  } catch (error) {
    console.error('Error adding metadata column:', error);
    process.exit(1);
  }
  
  process.exit(0);
}

main();