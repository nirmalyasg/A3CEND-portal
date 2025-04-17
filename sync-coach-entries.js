/**
 * Script to synchronize coaches table with users who have user_type='coach'
 * This will:
 * 1. Find all users with user_type='coach' who don't have entries in the coaches table
 * 2. Create entries for them in the coaches table
 */

import { db, pool } from './server/db';
import { users, coaches } from './shared/schema';
import { eq, sql } from 'drizzle-orm';
import ws from 'ws';

// Configure Neon to use WebSockets
import { neonConfig } from '@neondatabase/serverless';
neonConfig.webSocketConstructor = ws;

async function syncCoachEntries() {
  console.log('Starting coach entries synchronization...');
  
  try {
    // Get all users with type 'coach'
    const coachUsers = await db.query.users.findMany({
      where: eq(users.user_type, 'coach')
    });
    
    console.log(`Found ${coachUsers.length} users with user_type='coach'`);
    
    // Get all coaches with their user_id values
    const existingCoaches = await db.query.coaches.findMany();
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
          is_active, availability, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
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
          JSON.stringify(newCoach.availability),
          newCoach.created_at,
          newCoach.updated_at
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