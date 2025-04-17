/**
 * Final script to delete a user by email
 * This handles all foreign key constraints in the correct order
 */

require('dotenv').config();
const { Pool } = require('pg');

// Create a database connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Function to safely delete a user by their email
async function deleteUserByEmail(email) {
  const client = await pool.connect();
  
  try {
    console.log(`Looking up user with email: ${email}`);
    
    // Start a transaction
    await client.query('BEGIN');
    
    // First, get the user by email
    const userResult = await client.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (userResult.rows.length === 0) {
      console.log(`User with email ${email} not found`);
      await client.query('ROLLBACK');
      return false;
    }
    
    const user = userResult.rows[0];
    const userId = user.id;
    
    console.log(`Found user: ${user.username} (ID: ${userId})`);
    
    // Step 1: First identify all assessment_responses entries that need to be deleted
    // Find assessment assignments associated with the user
    console.log('Finding assessment assignments related to user...');
    const assignmentResult = await client.query(
      'SELECT id FROM assessment_assignments WHERE assigned_to_user_id = $1 OR assigned_by_user_id = $1',
      [userId]
    );
    
    if (assignmentResult.rows.length > 0) {
      console.log(`Found ${assignmentResult.rows.length} assessment assignments`);
      
      // For each assignment, find and delete associated respondents and responses
      for (const assignment of assignmentResult.rows) {
        const assignmentId = assignment.id;
        
        // Find respondents for this assignment
        const respondentResult = await client.query(
          'SELECT id FROM assessment_respondents WHERE assessment_assignment_id = $1',
          [assignmentId]
        );
        
        if (respondentResult.rows.length > 0) {
          console.log(`Found ${respondentResult.rows.length} respondents for assignment ${assignmentId}`);
          
          // Delete responses for each respondent
          for (const respondent of respondentResult.rows) {
            await client.query(
              'DELETE FROM assessment_responses WHERE respondent_id = $1',
              [respondent.id]
            );
            console.log(`Deleted responses for respondent ${respondent.id}`);
          }
          
          // Delete the respondents
          await client.query(
            'DELETE FROM assessment_respondents WHERE assessment_assignment_id = $1',
            [assignmentId]
          );
          console.log(`Deleted respondents for assignment ${assignmentId}`);
        }
      }
      
      // Now delete the assignments
      await client.query(
        'DELETE FROM assessment_assignments WHERE assigned_to_user_id = $1 OR assigned_by_user_id = $1',
        [userId]
      );
      console.log('Deleted assessment assignments');
    }
    
    // Step 2: Delete related data in order to respect foreign key constraints
    const deletionTasks = [
      // First level - no dependencies on other tables
      { table: 'analytics', column: 'user_id' },
      { table: 'user_achievements', column: 'user_id' },
      { table: 'event_registrations', column: 'user_id' },
      
      // Second level - depends on first level being cleared
      { table: 'submissions', column: 'user_id' },
      { table: 'discussion_replies', column: 'user_id' },
      { table: 'discussions', column: 'user_id' },
      
      // Development plans and goals
      { table: 'development_goals', column: 'user_id' },
      { table: 'development_plans', column: 'user_id' },
      
      // User documents and progress
      { table: 'user_documents', column: 'user_id' },
      { table: 'learning_path_component_progress', column: 'user_id' },
      
      // Sessions and notes
      { table: 'session_notes', column: 'author_id' },
      
      // Coaching-related tables
      { table: 'coaching_sessions', column: 'user_id' },
      { table: 'coach_learner_assignments', columns: ['coach_id', 'learner_id'] },
      { table: 'coaches', column: 'user_id' },
      
      // Enrollment-related tables
      { table: 'course_enrollments', columns: ['user_id', 'assigned_by'] },
      { table: 'webinar_enrollments', columns: ['user_id', 'assigned_by'] },
      { table: 'enrollments', column: 'user_id' },
      
      // Profile-related tables
      { table: 'hrms_profiles', column: 'user_id' }
    ];
    
    // Execute each deletion task
    for (const task of deletionTasks) {
      try {
        if (task.columns) {
          // Multiple columns to check
          for (const column of task.columns) {
            await client.query(`DELETE FROM ${task.table} WHERE ${column} = $1`, [userId]);
            console.log(`Deleted from ${task.table} where ${column} = ${userId}`);
          }
        } else {
          // Single column
          await client.query(`DELETE FROM ${task.table} WHERE ${task.column} = $1`, [userId]);
          console.log(`Deleted from ${task.table} where ${task.column} = ${userId}`);
        }
      } catch (error) {
        // Log the error but continue with other deletions
        console.log(`Error deleting from ${task.table}: ${error.message}`);
      }
    }
    
    // Finally, delete the user
    await client.query('DELETE FROM users WHERE id = $1', [userId]);
    console.log(`Deleted user ${user.username} (ID: ${userId})`);
    
    // Commit the transaction
    await client.query('COMMIT');
    console.log(`Successfully deleted user ${user.username} and all related records`);
    return true;
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error deleting user:', error);
    return false;
  } finally {
    client.release();
  }
}

// Run the script directly if invoked from command line
if (require.main === module) {
  const email = process.argv[2];
  
  if (!email) {
    console.error('Please provide an email address as an argument');
    process.exit(1);
  }
  
  deleteUserByEmail(email)
    .then(success => {
      console.log(success ? 'User deletion completed successfully' : 'User deletion failed');
      process.exit(success ? 0 : 1);
    })
    .catch(err => {
      console.error('Unhandled error:', err);
      process.exit(1);
    })
    .finally(() => {
      pool.end();
    });
}

module.exports = { deleteUserByEmail };