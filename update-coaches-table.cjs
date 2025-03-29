// Script to update the coaches table with new fields

const { drizzle } = require('drizzle-orm/neon-serverless');
const { neon } = require('@neondatabase/serverless');
const { sql } = require('drizzle-orm');

// Connect to the database
const sql_url = process.env.DATABASE_URL;
if (!sql_url) {
  console.error('DATABASE_URL environment variable is not set');
  process.exit(1);
}

const client = neon(sql_url);
const db = drizzle(client);

async function updateCoachesTable() {
  try {
    console.log('Checking if new columns exist in the coaches table...');

    // Check if the briefProfile column exists
    const briefProfileCheck = await db.execute(sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'coaches' AND column_name = 'brief_profile'
    `);

    if (briefProfileCheck.length === 0) {
      console.log('Adding briefProfile column...');
      await db.execute(sql`
        ALTER TABLE coaches
        ADD COLUMN brief_profile TEXT
      `);
      console.log('briefProfile column added successfully');
    } else {
      console.log('briefProfile column already exists');
    }

    // Check if the linkedinProfile column exists
    const linkedinProfileCheck = await db.execute(sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'coaches' AND column_name = 'linkedin_profile'
    `);

    if (linkedinProfileCheck.length === 0) {
      console.log('Adding linkedinProfile column...');
      await db.execute(sql`
        ALTER TABLE coaches
        ADD COLUMN linkedin_profile TEXT
      `);
      console.log('linkedinProfile column added successfully');
    } else {
      console.log('linkedinProfile column already exists');
    }

    // Check if the certifications column exists
    const certificationsCheck = await db.execute(sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'coaches' AND column_name = 'certifications'
    `);

    if (certificationsCheck.length === 0) {
      console.log('Adding certifications column...');
      await db.execute(sql`
        ALTER TABLE coaches
        ADD COLUMN certifications TEXT[]
      `);
      console.log('certifications column added successfully');
    } else {
      console.log('certifications column already exists');
    }

    // Update existing coaches with default values
    console.log('Adding dummy values to coach records...');
    
    // Get all coach IDs directly from the database
    const coachesQuery = await db.execute(sql`SELECT id FROM coaches`);
    const allCoaches = coachesQuery.rows || [];
    
    for (const coach of allCoaches) {
      console.log(`Updating coach ID: ${coach.id}`);
      
      await db.execute(sql`
        UPDATE coaches 
        SET 
          brief_profile = 'Professional coach with extensive experience in leadership development.',
          linkedin_profile = 'https://www.linkedin.com/in/coach-example/',
          certifications = ARRAY['Certified Professional Coach', 'Leadership Development Certification']
        WHERE id = ${coach.id}
      `);
    }
    
    console.log('Successfully updated coaches table with new fields and dummy values');
  } catch (error) {
    console.error('Error updating coaches table:', error);
  } finally {
    // Close the connection
    await client.end();
  }
}

updateCoachesTable().catch(console.error);