/**
 * Script to delete the user with email harisadhan.sengupta@gmail.com directly from the users table
 * This script bypasses the API and directly uses the database connection
 */

import { db } from "./server/db.ts";
import { sql } from "drizzle-orm";

async function deleteUserByEmail(email) {
  try {
    console.log(`Attempting to delete user with email: ${email}`);
    
    // First, get the user to confirm they exist
    const userResult = await db.execute(
      sql`SELECT * FROM users WHERE email = ${email}`
    );
    
    if (!userResult.rows || userResult.rows.length === 0) {
      console.log(`User with email ${email} not found in the database`);
      return false;
    }
    
    const user = userResult.rows[0];
    console.log(`Found user: ID: ${user.id}, Username: ${user.username}, Email: ${user.email}`);
    
    // Delete user directly from users table
    const result = await db.execute(
      sql`DELETE FROM users WHERE email = ${email}`
    );
    
    console.log(`Deletion result:`, result);
    console.log(`User with email ${email} has been deleted successfully`);
    return true;
  } catch (error) {
    console.error(`Error deleting user:`, error);
    
    // Try with direct query to see what's happening
    try {
      // Validate if user exists
      const checkResult = await db.execute(
        sql`SELECT COUNT(*) as count FROM users WHERE email = ${email}`
      );
      console.log(`User count:`, checkResult.rows[0].count);
      
      if (parseInt(checkResult.rows[0].count) > 0) {
        // Try soft delete approach
        await db.execute(sql`
          UPDATE users 
          SET password = 'DELETED', 
              username = CONCAT('deleted_', id), 
              email = CONCAT('deleted_', id, '@deleted.local'),
              is_active = false 
          WHERE email = ${email}
        `);
        console.log(`Soft deleted the user as fallback`);
        return true;
      } else {
        console.log(`User already not found in the database`);
        return false;
      }
    } catch (innerError) {
      console.error(`Error in fallback deletion:`, innerError);
      return false;
    }
  }
}

// Execute the function
deleteUserByEmail('harisadhan.sengupta@gmail.com')
  .then(success => {
    console.log(`Script finished with success: ${success}`);
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error(`Script failed with error:`, error);
    process.exit(1);
  });