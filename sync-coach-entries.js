/**
 * Script to synchronize coaches table with users who have user_type='coach'
 * This will:
 * 1. Find all users with user_type='coach' who don't have entries in the coaches table
 * 2. Create entries for them in the coaches table
 */

// ES module imports
import { Pool } from '@neondatabase/serverless';
import ws from 'ws';
import { neonConfig } from '@neondatabase/serverless';

// Configure Neon to use WebSockets
neonConfig.webSocketConstructor = ws;

async function syncCoachEntries() {
  console.log('Starting coach entries synchronization...');
  
  // Create database connection outside the try block so we can reference it in finally
  const connectionString = process.env.DATABASE_URL;
  const pool = new Pool({ connectionString });
  
  try {
    
    // Execute raw SQL queries to get users and coaches
    const usersResult = await pool.query('SELECT * FROM users WHERE user_type = \'coach\'');
    const coachUsers = usersResult.rows;
    
    console.log(`Found ${coachUsers.length} users with user_type='coach'`);
    
    // Get all coaches with their user_id values
    const coachesResult = await pool.query('SELECT * FROM coaches');
    const existingCoaches = coachesResult.rows;
    const existingCoachUserIds = existingCoaches.map(coach => coach.user_id);
    
    console.log(`Found ${existingCoaches.length} existing entries in coaches table`);
    
    // Filter coach users to find those without coach entries
    const missingCoachEntries = coachUsers.filter(user => !existingCoachUserIds.includes(user.id));
    
    console.log(`Found ${missingCoachEntries.length} users without coach entries`);
    
    // Create coach entries for missing users
    for (const user of missingCoachEntries) {
      console.log(`Creating coach entry for user: ${user.username} (ID: ${user.id}, Email: ${user.email})`);
      
      // Create default coach entry
      const newCoach = {
        user_id: user.id,
        name: user.display_name || user.username,
        email: user.email,
        bio: `Coach profile for ${user.display_name || user.username}`,
        location: "Remote",
        expertise_areas: ["Coaching", "Professional Development"],
        languages: ["English"],
        certifications: [],
        is_active: true,
        availability: {
          availabilitySlots: [],
          recurringAvailability: [],
          generalAvailability: "Available upon request",
          timezone: "UTC"
        },
        created_at: new Date(),
        updated_at: new Date()
      };
      
      // Insert using raw SQL for full control over optional fields
      const coachResult = await pool.query(
        `INSERT INTO coaches (
          user_id, name, email, bio, location, 
          expertise_areas, languages, certifications, 
          is_active, availability
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
        ) RETURNING id`,
        [
          newCoach.user_id,
          newCoach.name,
          newCoach.email,
          newCoach.bio,
          newCoach.location,
          newCoach.expertise_areas,
          newCoach.languages,
          newCoach.certifications,
          newCoach.is_active,
          JSON.stringify(newCoach.availability)
        ]
      );
      
      const newCoachId = coachResult.rows[0].id;
      console.log(`✓ Created new coach record (ID: ${newCoachId}) for user ${user.username}`);
    }
    
    console.log('✅ Coach entries synchronization completed successfully');
  } catch (error) {
    console.error('❌ Error synchronizing coach entries:', error);
  } finally {
    // Close pool connection
    await pool.end();
  }
}

// Execute the function
syncCoachEntries();