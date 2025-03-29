/**
 * Script to reset passwords for coach users using the application's hashing mechanism
 * This sets all coach passwords to 'coach@123'
 */

import { scrypt, randomBytes } from 'crypto';
import { promisify } from 'util';
import { Pool } from '@neondatabase/serverless';
import ws from 'ws';

// Configure Neon to use WebSockets
import { neonConfig } from '@neondatabase/serverless';
neonConfig.webSocketConstructor = ws;

// Promisify scrypt for async usage
const scryptAsync = promisify(scrypt);

// Create hash password function copied from auth.ts
async function hashPassword(password) {
  try {
    const salt = randomBytes(16).toString("hex");
    const hash = (await scryptAsync(password, salt, 64));
    const hashedPassword = hash.toString("hex");
    return `${hashedPassword}.${salt}`;
  } catch (error) {
    console.error("[Auth] Error hashing password:", error);
    throw error;
  }
}

async function fixCoachPasswords() {
  console.log('Starting coach password reset process using application hash algorithm...');
  
  // Create a new pool directly
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    // Generate hashed password
    const password = 'coach@123';
    const hashedPassword = await hashPassword(password);
    
    console.log('Generated new password hash with application algorithm...');
    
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
fixCoachPasswords();