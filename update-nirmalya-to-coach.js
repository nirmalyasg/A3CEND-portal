/**
 * Script to update the userType of the user 'nirmalyaiitkgp' from 'learner' to 'coach'
 * This will also create a coach profile for the user if it doesn't exist
 */

import { Pool } from '@neondatabase/serverless';
import ws from 'ws';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-serverless';

// Configure Neon to use WebSockets
import { neonConfig } from '@neondatabase/serverless';
neonConfig.webSocketConstructor = ws;

// Configure Neon to use WebSockets
import { neonConfig } from '@neondatabase/serverless';
neonConfig.webSocketConstructor = ws;

async function updateUserToCoach() {
  console.log('Starting to update nirmalyaiitkgp to coach type...');
  
  // Create a new pool directly
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    // Find the user by username
    const user = await db.query.users.findFirst({
      where: eq(users.username, 'nirmalyaiitkgp')
    });
    
    if (!user) {
      console.log('⚠️ User nirmalyaiitkgp not found');
      return;
    }
    
    console.log(`Found user: ${user.username} (ID: ${user.id})`);
    
    // Update user type to coach
    await db.update(users)
      .set({ userType: 'coach' })
      .where(eq(users.id, user.id));
    
    console.log(`✓ Updated user ${user.username} to have userType 'coach'`);
    
    // Check if a coach record already exists for this user
    const existingCoach = await db.query.coaches.findFirst({
      where: eq(coaches.userId, user.id)
    });
    
    if (existingCoach) {
      console.log(`✓ Coach record already exists for user ${user.username} (Coach ID: ${existingCoach.id})`);
    } else {
      // Create a new coach record for this user
      const name = user.displayName || user.username;
      const email = user.email;
      
      const newCoach = {
        userId: user.id,
        name: name,
        email: email,
        bio: `Professional coach profile for ${name}`,
        location: 'Remote',
        expertiseAreas: ['Leadership', 'Communication'],
        certifications: ['Certified Coach'],
        languages: ['English'],
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      // Insert using raw SQL for full control over optional fields
      const coachResult = await pool.query(
        `INSERT INTO coaches (
          user_id, name, email, bio, location, 
          expertise_areas, certifications, languages, 
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
        ) RETURNING id`,
        [
          newCoach.userId,
          newCoach.name,
          newCoach.email,
          newCoach.bio,
          newCoach.location,
          newCoach.expertiseAreas,
          newCoach.certifications,
          newCoach.languages,
          newCoach.createdAt,
          newCoach.updatedAt
        ]
      );
      
      const newCoachId = coachResult.rows[0].id;
      console.log(`✓ Created new coach record (ID: ${newCoachId}) for user ${user.username}`);
    }
    
    console.log('✅ Successfully updated nirmalyaiitkgp to coach type!');
  } catch (error) {
    console.error('❌ Error updating user to coach:', error);
  } finally {
    // Close pool connection
    await pool.end();
  }
}

// Run the function
updateUserToCoach();