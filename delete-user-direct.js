/**
 * Direct script to delete a user by email using direct SQL commands
 * This bypasses the ORM and helps avoid column/table naming issues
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
    
    // First check what tables exist that might have user_id relations
    const tableQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `;
    
    const tableResult = await client.query(tableQuery);
    const tables = tableResult.rows.map(row => row.table_name);
    
    console.log('Found tables:', tables);
    
    // Define the deletion tasks with potential column names to check
    const deletionTasks = [
      { table: 'user_achievements', columns: ['user_id'] },
      { table: 'analytics', columns: ['user_id'] },
      { table: 'event_registrations', columns: ['user_id'] },
      { table: 'discussion_replies', columns: ['user_id'] },
      { table: 'discussions', columns: ['user_id'] },
      { table: 'development_goals', columns: ['user_id'] },
      { table: 'user_documents', columns: ['user_id'] },
      { table: 'coach_learner_assignments', columns: ['coach_id', 'learner_id'] },
      { table: 'coaching_sessions', columns: ['coach_id', 'learner_id'] },
      { table: 'session_notes', columns: ['user_id'] },
      { table: 'assessment_assignments', columns: ['assigned_to_user_id', 'assigned_by_user_id'] },
      { table: 'assessment_responses', columns: ['respondent_id'] },
      { table: 'development_plans', columns: ['user_id'] },
      { table: 'learning_path_component_progress', columns: ['user_id'] },
      { table: 'course_enrollments', columns: ['user_id'] },
      { table: 'webinar_enrollments', columns: ['user_id'] },
      { table: 'hrms_profiles', columns: ['user_id'] },
      { table: 'coaches', columns: ['user_id'] },
      { table: 'employees', columns: ['user_id'] }
    ];
    
    // Check which tables exist and what columns they have
    for (const task of deletionTasks) {
      if (!tables.includes(task.table)) {
        console.log(`Table ${task.table} doesn't exist, skipping`);
        continue;
      }
      
      // Check which columns exist in the table
      const columnQuery = `
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = $1
      `;
      
      const columnResult = await client.query(columnQuery, [task.table]);
      const columns = columnResult.rows.map(row => row.column_name);
      
      console.log(`Columns in ${task.table}:`, columns);
      
      // For each potential column, delete matching records
      for (const column of task.columns) {
        if (columns.includes(column)) {
          console.log(`Deleting from ${task.table} where ${column} = ${userId}`);
          await client.query(`DELETE FROM ${task.table} WHERE ${column} = $1`, [userId]);
        }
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