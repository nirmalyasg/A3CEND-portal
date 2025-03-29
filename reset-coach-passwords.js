/**
 * Script to reset passwords for all coach users
 * This sets all coach passwords to 'coach@123'
 */

import bcrypt from 'bcrypt';
import { Pool } from '@neondatabase/serverless';
import ws from 'ws';

// Configure Neon to use WebSockets
import { neonConfig } from '@neondatabase/serverless';
neonConfig.webSocketConstructor = ws;

async function resetCoachPasswords() {
  console.log('Starting coach password reset process...');
  
  // Create a new pool directly
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    // Generate hashed password
    const password = 'coach@123';
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    console.log('Generated new password hash...');
    
    // Get all coaches
    const coachUsers = await pool.query(`SELECT id, username FROM users WHERE user_type = 'coach'`);
    console.log(`Found ${coachUsers.rows.length} coach users`);
    
    // Update each coach user's password
    for (const user of coachUsers.rows) {
      await pool.query(`UPDATE users SET password = $1 WHERE id = $2`, [hashedPassword, user.id]);
      console.log(`✓ Reset password for ${user.username} (ID: ${user.id})`);
    }
    
    console.log('✅ Coach password reset process completed successfully');
  } catch (error) {
    console.error('❌ Error resetting coach passwords:', error);
  } finally {
    // Close pool connection
    await pool.end();
  }
}

// Run the function
resetCoachPasswords();