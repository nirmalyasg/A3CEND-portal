/**
 * Script to safely delete a user by email and all their related data
 * This is a more robust approach that handles nonexistent tables/columns
 */

const { neon } = require('@neondatabase/serverless');
const { drizzle } = require('drizzle-orm/neon-serverless');
require('dotenv').config();

async function deleteUserByEmail(email) {
  // Create database connection
  const sql = neon(process.env.DATABASE_URL);
  const db = drizzle(sql);
  
  console.log(`Looking for user with email: ${email}`);
  
  try {
    // First get the user by email
    const [user] = await sql`SELECT * FROM users WHERE email = ${email}`;
    
    if (!user) {
      console.log(`User with email ${email} not found`);
      return false;
    }
    
    console.log(`Found user: ${user.username} (ID: ${user.id})`);
    const userId = user.id;
    
    // Define all tables to clean up in order (respecting foreign key constraints)
    const relatedTables = [
      { table: 'user_achievements', column: 'user_id' },
      { table: 'analytics', column: 'user_id' },
      { table: 'event_registrations', column: 'user_id' },
      { table: 'discussion_replies', column: 'user_id' },
      { table: 'discussions', column: 'user_id' },
      { table: 'development_goals', column: 'user_id' },
      { table: 'user_documents', column: 'user_id' },
      { table: 'coach_learner_assignments', column: 'coach_id' },
      { table: 'coach_learner_assignments', column: 'learner_id' },
      { table: 'coaching_sessions', column: 'coach_id' },
      { table: 'coaching_sessions', column: 'learner_id' },
      { table: 'session_notes', column: 'user_id' },
      { table: 'assessment_assignments', column: 'assigned_to_user_id' },
      { table: 'assessment_assignments', column: 'assigned_by_user_id' },
      { table: 'assessment_responses', column: 'respondent_id' },
      { table: 'development_plans', column: 'user_id' },
      { table: 'learning_path_component_progress', column: 'user_id' },
      { table: 'course_enrollments', column: 'user_id' },
      { table: 'webinar_enrollments', column: 'user_id' },
      { table: 'hrms_profiles', column: 'user_id' },
      { table: 'coaches', column: 'user_id' }
    ];
    
    // Transaction to delete all related records
    await sql.transaction(async (tx) => {
      console.log('Starting transaction to delete user and related records');
      
      // Delete from each related table with error handling
      for (const entry of relatedTables) {
        try {
          const result = await tx`
            DELETE FROM ${tx.unsafe(entry.table)} 
            WHERE ${tx.unsafe(entry.column)} = ${userId}
          `;
          console.log(`Deleted from ${entry.table} where ${entry.column} = ${userId}`);
        } catch (error) {
          // Skip tables that don't exist or columns that don't exist
          console.log(`Skipping ${entry.table}.${entry.column}: ${error.message}`);
        }
      }
      
      // Finally delete the user
      await tx`DELETE FROM users WHERE id = ${userId}`;
      console.log(`Deleted user ${user.username} (ID: ${userId})`);
    });
    
    console.log(`Successfully deleted user ${user.username} (ID: ${userId}) and all related records`);
    return true;
  } catch (error) {
    console.error('Error deleting user:', error);
    return false;
  } finally {
    await sql.end();
  }
}

// Run the deletion if this is the main script
if (require.main === module) {
  const email = process.argv[2];
  
  if (!email) {
    console.error('Please provide an email address as an argument');
    process.exit(1);
  }
  
  deleteUserByEmail(email)
    .then(success => {
      console.log(success ? 'User deletion completed successfully.' : 'User deletion failed.');
      process.exit(success ? 0 : 1);
    })
    .catch(err => {
      console.error('Unhandled error:', err);
      process.exit(1);
    });
}

module.exports = { deleteUserByEmail };