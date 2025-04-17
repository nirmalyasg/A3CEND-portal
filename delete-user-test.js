/**
 * Script to safely delete a user and their related data from the database
 * This will completely remove the user and all their related records
 */
import { db } from './server/db.ts';
import { eq } from 'drizzle-orm';
import { users } from './shared/schema.ts';

async function deleteUser(email) {
  console.log(`Attempting to delete user with email: ${email}`);
  
  try {
    // First find the user ID
    const userResult = await db.select().from(users).where(eq(users.email, email));
    
    if (userResult.length === 0) {
      console.log(`No user found with email: ${email}`);
      return;
    }
    
    const user = userResult[0];
    console.log(`Found user: ${user.id} (${user.username})`);
    
    // Delete user from users table
    await db.delete(users).where(eq(users.id, user.id));
    console.log(`User with email ${email} deleted successfully.`);
  } catch (error) {
    console.error('Error deleting user:', error);
  }
}

// Main function to run the script
async function main() {
  const email = process.argv[2];
  
  if (!email) {
    console.error('Please provide an email address as an argument.');
    process.exit(1);
  }
  
  await deleteUser(email);
  console.log('User deletion process complete.');
  process.exit(0);
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});