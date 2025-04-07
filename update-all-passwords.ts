/**
 * Script to update all user passwords using the application's hashing method (scrypt)
 * This sets all passwords to 'password123' for testing purposes
 */

import { storage } from './server/storage';
import { scrypt, randomBytes } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string): Promise<string> {
  try {
    const salt = randomBytes(16).toString("hex");
    const hash = (await scryptAsync(password, salt, 64)) as Buffer;
    const hashedPassword = hash.toString("hex");
    return `${hashedPassword}.${salt}`;
  } catch (error) {
    console.error("Error hashing password:", error);
    throw error;
  }
}

async function updateAllPasswords() {
  console.log('Starting to update all user passwords...');
  
  try {
    // Get all users
    const users = await storage.getAllUsers();
    console.log(`Found ${users.length} users to update`);
    
    // Update each user's password
    for (const user of users) {
      // Set a simple password for testing
      const password = 'password123';
      const hashedPassword = await hashPassword(password);
      
      // Update the user's password using the updateUser method
      await storage.updateUser(user.id, { password: hashedPassword });
      console.log(`Updated password for user: ${user.username}`);
    }
    
    console.log('Successfully updated all user passwords');
  } catch (error) {
    console.error('Error updating passwords:', error);
  }
}

// Run the function
updateAllPasswords();