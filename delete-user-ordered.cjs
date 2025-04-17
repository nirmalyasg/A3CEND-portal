/**
 * Direct script to delete a user by email using direct SQL commands
 * With proper ordering to handle foreign key constraints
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
    
    // We need to identify and handle the foreign key constraints carefully
    // First, find all foreign key relationships
    const fkQuery = `
      SELECT
        tc.table_schema, 
        tc.constraint_name, 
        tc.table_name, 
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
      FROM 
        information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY';
    `;
    
    const fkResult = await client.query(fkQuery);
    console.log('Foreign key relationships:', fkResult.rows);
    
    // Create a dependency graph to determine deletion order
    const graph = {};
    
    fkResult.rows.forEach(fk => {
      if (!graph[fk.table_name]) {
        graph[fk.table_name] = [];
      }
      if (!graph[fk.foreign_table_name]) {
        graph[fk.foreign_table_name] = [];
      }
      
      // Add dependency: table depends on foreign_table
      graph[fk.table_name].push(fk.foreign_table_name);
    });
    
    console.log('Dependency graph:', graph);
    
    // Identify assessment_respondents constraints first
    try {
      console.log('Checking for assessment_respondents records');
      const respondentResult = await client.query(
        'SELECT * FROM assessment_respondents WHERE user_id = $1',
        [userId]
      );
      
      if (respondentResult.rows.length > 0) {
        console.log(`Found ${respondentResult.rows.length} assessment_respondents to delete`);
        
        // Delete associated assessment_responses first
        for (const respondent of respondentResult.rows) {
          await client.query(
            'DELETE FROM assessment_responses WHERE respondent_id = $1',
            [respondent.id]
          );
          console.log(`Deleted assessment_responses for respondent_id ${respondent.id}`);
        }
        
        // Now delete the respondents
        await client.query(
          'DELETE FROM assessment_respondents WHERE user_id = $1',
          [userId]
        );
        console.log('Deleted assessment_respondents');
      }
    } catch (error) {
      console.log('Error handling assessment_respondents:', error.message);
    }
    
    // Now handle assessment_assignments
    try {
      console.log('Deleting assessment_assignments');
      await client.query(
        'DELETE FROM assessment_assignments WHERE assigned_to_user_id = $1 OR assigned_by_user_id = $1',
        [userId]
      );
    } catch (error) {
      console.log('Error deleting assessment_assignments:', error.message);
    }
    
    // Delete from all other tables that might reference the user
    const deletionTasks = [
      { table: 'user_achievements', column: 'user_id' },
      { table: 'analytics', column: 'user_id' },
      { table: 'event_registrations', column: 'user_id' },
      { table: 'discussion_replies', column: 'user_id' },
      { table: 'discussions', column: 'user_id' },
      { table: 'development_goals', column: 'user_id' },
      { table: 'user_documents', column: 'user_id' },
      { table: 'coach_learner_assignments', columns: ['coach_id', 'learner_id'] },
      { table: 'coaching_sessions', columns: ['coach_id', 'user_id'] },
      { table: 'session_notes', column: 'author_id' },
      { table: 'development_plans', column: 'user_id' },
      { table: 'learning_path_component_progress', column: 'user_id' },
      { table: 'course_enrollments', column: 'user_id' },
      { table: 'webinar_enrollments', column: 'user_id' },
      { table: 'hrms_profiles', column: 'user_id' },
      { table: 'coaches', column: 'user_id' },
      { table: 'employees', column: 'user_id' }
    ];
    
    // Delete records from each table that references the user
    for (const task of deletionTasks) {
      try {
        if (Array.isArray(task.columns)) {
          for (const column of task.columns) {
            await client.query(`DELETE FROM ${task.table} WHERE ${column} = $1`, [userId]);
            console.log(`Deleted from ${task.table} where ${column} = ${userId}`);
          }
        } else {
          await client.query(`DELETE FROM ${task.table} WHERE ${task.column} = $1`, [userId]);
          console.log(`Deleted from ${task.table} where ${task.column} = ${userId}`);
        }
      } catch (error) {
        console.log(`Error deleting from ${task.table}:`, error.message);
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