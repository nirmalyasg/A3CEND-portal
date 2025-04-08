/**
 * Script to update the admin user's password to 'admin123'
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

// Hash password using the same method as in auth.ts
async function hashPassword(password) {
  try {
    const salt = randomBytes(16).toString("hex");
    const hash = await scryptAsync(password, salt, 64);
    const hashedPassword = hash.toString("hex");
    return `${hashedPassword}.${salt}`;
  } catch (error) {
    console.error("Error hashing password:", error);
    throw error;
  }
}

async function updateAdminPassword() {
  console.log('Starting admin password update process...');
  
  // Create a new pool directly
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    // Generate hashed password for 'admin123'
    const password = 'admin123';
    const hashedPassword = await hashPassword(password);
    
    console.log('Generated new password hash for admin user');
    
    // Update admin user password
    const result = await pool.query(
      `UPDATE users SET password = $1, updated_at = NOW() WHERE username = 'admin' RETURNING id, username`,
      [hashedPassword]
    );
    
    if (result.rowCount === 0) {
      console.log('❌ No admin user found to update');
    } else {
      const user = result.rows[0];
      console.log(`✅ Successfully updated password for admin user (ID: ${user.id})`);
    }
  } catch (error) {
    console.error('❌ Error updating admin password:', error);
  } finally {
    // Close pool connection
    await pool.end();
  }
}

// Run the function
updateAdminPassword();