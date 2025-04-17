/**
 * Final script to delete a user by email
 * This handles all foreign key constraints by carefully ordering deletions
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
    
    // STAGE 1: Handle assessment responses - they have complex dependencies
    console.log('=== STAGE 1: Handling assessment responses ===');
    
    // First, directly delete all assessment_responses
    console.log('Checking for assessment_responses related to user assignments...');
    
    // Find assignments related to the user
    const assignmentResult = await client.query(
      'SELECT id FROM assessment_assignments WHERE assigned_to_user_id = $1 OR assigned_by_user_id = $1',
      [userId]
    );
    
    if (assignmentResult.rows.length > 0) {
      const assignmentIds = assignmentResult.rows.map(row => row.id);
      console.log(`Found ${assignmentIds.length} assessment assignments: ${assignmentIds.join(', ')}`);
      
      // Delete all assessment_responses directly using the assignment IDs
      try {
        await client.query(
          'DELETE FROM assessment_responses WHERE assessment_assignment_id = ANY($1)',
          [assignmentIds]
        );
        console.log(`Deleted all assessment_responses for assignments: ${assignmentIds.join(', ')}`);
      } catch (error) {
        console.log(`Error deleting assessment_responses: ${error.message}`);
      }
      
      // Now find respondents for these assignments and delete them
      try {
        const respondentResult = await client.query(
          'SELECT id FROM assessment_respondents WHERE assessment_assignment_id = ANY($1)',
          [assignmentIds]
        );
        
        if (respondentResult.rows.length > 0) {
          const respondentIds = respondentResult.rows.map(row => row.id);
          console.log(`Found ${respondentIds.length} assessment_respondents: ${respondentIds.join(', ')}`);
          
          // Delete remaining assessment_responses by respondent_id
          await client.query(
            'DELETE FROM assessment_responses WHERE respondent_id = ANY($1)',
            [respondentIds]
          );
          console.log(`Deleted all assessment_responses for respondents: ${respondentIds.join(', ')}`);
          
          // Delete the respondents
          await client.query(
            'DELETE FROM assessment_respondents WHERE assessment_assignment_id = ANY($1)',
            [assignmentIds]
          );
          console.log(`Deleted all assessment_respondents`);
        }
      } catch (error) {
        console.log(`Error deleting assessment_respondents: ${error.message}`);
      }
      
      // Now delete the assessment_assignments
      try {
        await client.query(
          'DELETE FROM assessment_assignments WHERE assigned_to_user_id = $1 OR assigned_by_user_id = $1',
          [userId]
        );
        console.log(`Deleted all assessment_assignments for user ${userId}`);
      } catch (error) {
        console.log(`Error deleting assessment_assignments: ${error.message}`);
      }
    }
    
    // STAGE 2: Delete data from other tables in dependency order
    console.log('=== STAGE 2: Handling other dependencies ===');
    
    const deletionTasks = [
      // First level - no complex dependencies
      { name: 'Analytics data', table: 'analytics', column: 'user_id' },
      { name: 'User achievements', table: 'user_achievements', column: 'user_id' },
      { name: 'Event registrations', table: 'event_registrations', column: 'user_id' },
      { name: 'Submissions', table: 'submissions', column: 'user_id' },
      
      // Second level - forum-related data
      { name: 'Discussion replies', table: 'discussion_replies', column: 'user_id' },
      { name: 'Discussions', table: 'discussions', column: 'user_id' },
      
      // Development plans and goals
      { name: 'Development goals', table: 'development_goals', column: 'user_id' },
      { name: 'Development plans', table: 'development_plans', column: 'user_id' },
      
      // Documents and progress
      { name: 'User documents', table: 'user_documents', column: 'user_id' },
      { name: 'Learning path progress', table: 'learning_path_component_progress', column: 'user_id' },
      
      // Session notes (coaching)
      { name: 'Session notes', table: 'session_notes', column: 'author_id' },
      
      // Coaching-related tables
      { name: 'Coaching sessions (as user)', table: 'coaching_sessions', column: 'user_id' },
      { name: 'Coaching sessions (as coach)', table: 'coaching_sessions', column: 'coach_id' },
      { name: 'Coach learner assignments (as coach)', table: 'coach_learner_assignments', column: 'coach_id' },
      { name: 'Coach learner assignments (as learner)', table: 'coach_learner_assignments', column: 'learner_id' },
      { name: 'Coach profile', table: 'coaches', column: 'user_id' },
      
      // Enrollment-related tables
      { name: 'Course enrollments', table: 'course_enrollments', column: 'user_id' },
      { name: 'Course enrollments (as assigner)', table: 'course_enrollments', column: 'assigned_by' },
      { name: 'Webinar enrollments', table: 'webinar_enrollments', column: 'user_id' },
      { name: 'Webinar enrollments (as assigner)', table: 'webinar_enrollments', column: 'assigned_by' },
      { name: 'General enrollments', table: 'enrollments', column: 'user_id' },
      
      // Profile-related tables
      { name: 'HRMS profiles', table: 'hrms_profiles', column: 'user_id' }
    ];
    
    // Execute each deletion task
    for (const task of deletionTasks) {
      try {
        const result = await client.query(
          `DELETE FROM ${task.table} WHERE ${task.column} = $1`,
          [userId]
        );
        const count = result.rowCount;
        console.log(`Deleted ${count} ${task.name} (${task.table}.${task.column})`);
      } catch (error) {
        // Log the error but continue with other deletions
        console.log(`Error deleting ${task.name}: ${error.message}`);
      }
    }
    
    // STAGE 3: Finally, delete the user
    console.log('=== STAGE 3: Deleting user account ===');
    await client.query('DELETE FROM users WHERE id = $1', [userId]);
    console.log(`Deleted user ${user.username} (ID: ${userId})`);
    
    // Commit the transaction
    await client.query('COMMIT');
    console.log(`Successfully deleted user ${user.username} and all related records`);
    return true;
    
  } catch (error) {
    // Rollback transaction on error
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