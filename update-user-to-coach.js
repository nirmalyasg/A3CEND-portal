/**
 * Simple script to update a user's type to 'coach' directly in the database
 * and create a coach record if one doesn't exist
 */

import { Pool } from '@neondatabase/serverless';
import ws from 'ws';

// Configure Neon to use WebSockets
import { neonConfig } from '@neondatabase/serverless';
neonConfig.webSocketConstructor = ws;

async function updateUserToCoach() {
  console.log('Starting to update nirmalyaiitkgp to coach type...');
  
  // Create a new pool directly
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    // Find the user by username
    const userResult = await pool.query(`
      SELECT * FROM users WHERE username = 'nirmalyaiitkgp'
    `);
    
    if (userResult.rows.length === 0) {
      console.log('⚠️ User nirmalyaiitkgp not found');
      return;
    }
    
    const user = userResult.rows[0];
    console.log(`Found user: ${user.username} (ID: ${user.id})`);
    
    // Update user type to coach
    await pool.query(`
      UPDATE users SET user_type = 'coach' WHERE id = $1
    `, [user.id]);
    
    console.log(`✓ Updated user ${user.username} to have userType 'coach'`);
    
    // Check if a coach record already exists for this user
    const coachResult = await pool.query(`
      SELECT * FROM coaches WHERE user_id = $1
    `, [user.id]);
    
    if (coachResult.rows.length > 0) {
      console.log(`✓ Coach record already exists for user ${user.username} (Coach ID: ${coachResult.rows[0].id})`);
    } else {
      // Create a new coach record for this user
      const name = user.display_name || user.username;
      const email = user.email;
      
      // Insert coach record
      const newCoachResult = await pool.query(`
        INSERT INTO coaches (
          user_id, name, email, bio, location, 
          expertise_areas, certifications, languages, 
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
        ) RETURNING id
      `, [
        user.id,
        name,
        email,
        `Professional coach profile for ${name}`,
        'Remote',
        ['Leadership', 'Communication'],
        ['Certified Coach'],
        ['English'],
        new Date(),
        new Date()
      ]);
      
      const newCoachId = newCoachResult.rows[0].id;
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