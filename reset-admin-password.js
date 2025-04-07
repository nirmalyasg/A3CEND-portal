/**
 * Script to reset admin password to 'admin123'
 */

import { scrypt, randomBytes } from 'crypto';
import { promisify } from 'util';
import { Pool } from '@neondatabase/serverless';
import ws from 'ws';
import 'dotenv/config';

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

async function resetAdminPassword() {
  console.log('Starting admin password reset process...');
  
  // Create a new pool directly
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    // Generate hashed password
    const password = 'admin123';
    const hashedPassword = await hashPassword(password);
    
    console.log('Generated new password hash...');
    
    // Update admin user's password
    const result = await pool.query(
      `UPDATE users SET password = $1, updated_at = NOW() WHERE username = 'admin'`, 
      [hashedPassword]
    );
    
    if (result.rowCount > 0) {
      console.log('✅ Admin password reset to "admin123" successfully');
    } else {
      console.log('❌ No admin user found');
    }
  } catch (error) {
    console.error('❌ Error resetting admin password:', error);
  } finally {
    // Close pool connection
    await pool.end();
  }
}

// Run the function
resetAdminPassword();