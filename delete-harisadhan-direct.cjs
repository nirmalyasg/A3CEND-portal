/**
 * Script to delete the user with email harisadhan.sengupta@gmail.com directly
 * using CommonJS format to avoid ESM import issues
 */

const { Client } = require('pg');
require('dotenv').config();

async function deleteUserByEmail(email) {
  // Create a database client
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    console.log(`Connected to the database successfully`);
    
    // Check if user exists
    const userQuery = 'SELECT * FROM users WHERE email = $1';
    const userResult = await client.query(userQuery, [email]);
    
    if (userResult.rows.length === 0) {
      console.log(`User with email ${email} not found`);
      return false;
    }
    
    const user = userResult.rows[0];
    console.log(`Found user: ID: ${user.id}, Username: ${user.username}, Email: ${user.email}`);

    // Clean up any coaches records first
    try {
      const coachQuery = 'DELETE FROM coaches WHERE user_id = $1';
      await client.query(coachQuery, [user.id]);
      console.log(`Deleted any coach records for user ${user.id}`);
    } catch (error) {
      console.log(`No coach records found or could not delete: ${error.message}`);
    }
    
    // Delete the user record
    const deleteQuery = 'DELETE FROM users WHERE email = $1';
    const deleteResult = await client.query(deleteQuery, [email]);
    
    console.log(`Delete result:`, deleteResult);
    
    if (deleteResult.rowCount > 0) {
      console.log(`Successfully deleted user with email ${email}`);
      return true;
    } else {
      // Try soft delete as fallback
      const softDeleteQuery = `
        UPDATE users 
        SET password = 'DELETED', 
            username = CONCAT('deleted_', id::text), 
            email = CONCAT('deleted_', id::text, '@deleted.local'),
            is_active = false 
        WHERE email = $1
      `;
      
      const softDeleteResult = await client.query(softDeleteQuery, [email]);
      
      if (softDeleteResult.rowCount > 0) {
        console.log(`Soft deleted user with email ${email}`);
        return true;
      } else {
        console.log(`Failed to delete or soft delete user with email ${email}`);
        return false;
      }
    }
  } catch (error) {
    console.error(`Error deleting user:`, error);
    return false;
  } finally {
    await client.end();
    console.log(`Database connection closed`);
  }
}

// Run the function
deleteUserByEmail('harisadhan.sengupta@gmail.com')
  .then(success => {
    console.log(`Script finished with success: ${success}`);
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error(`Script failed with error:`, error);
    process.exit(1);
  });