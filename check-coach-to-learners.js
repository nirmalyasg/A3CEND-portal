/**
 * Script to create test data for coach-learner assignments
 * This will create a few coach-learner assignments directly in the database
 * to test the filtering functionality in the coach dashboard
 */

import { pool } from './server/db.js';

async function createTestAssignments() {
  try {
    // Get existing coaches
    const coachResult = await pool.query(`
      SELECT id, name, user_id FROM coaches LIMIT 1
    `);
    
    if (coachResult.rows.length === 0) {
      console.error('No coaches found in database');
      return;
    }
    
    const coach = coachResult.rows[0];
    console.log(`Working with coach: ${coach.name} (ID: ${coach.id})`);
    
    // Get existing learners (non-coach users)
    const learnersResult = await pool.query(`
      SELECT id, display_name FROM users 
      WHERE user_type != 'coach' 
      LIMIT 3
    `);
    
    if (learnersResult.rows.length === 0) {
      console.error('No learners found in database');
      return;
    }
    
    console.log(`Found ${learnersResult.rows.length} learners`);
    
    // Check if assignments already exist
    const existingAssignments = await pool.query(`
      SELECT coach_id, learner_id FROM coach_learner_assignments
      WHERE coach_id = $1
    `, [coach.id]);
    
    console.log(`Found ${existingAssignments.rows.length} existing assignments for this coach`);
    
    // If assignments exist, log them and exit
    if (existingAssignments.rows.length > 0) {
      console.log('Existing assignments:', existingAssignments.rows);
      
      // Fetch complete data about these assignments
      const detailedAssignments = await pool.query(`
        SELECT cla.id as assignment_id, cla.coach_id, cla.learner_id, cla.status,
               u.display_name as learner_name, u.username as learner_username
        FROM coach_learner_assignments cla
        JOIN users u ON cla.learner_id = u.id
        WHERE cla.coach_id = $1
      `, [coach.id]);
      
      console.log('Detailed assignment info:');
      detailedAssignments.rows.forEach(row => {
        console.log(`- Learner: ${row.learner_name || row.learner_username || 'Unknown'} (ID: ${row.learner_id}) - Status: ${row.status}`);
      });
      
      return;
    }
    
    // Create new assignments
    for (const learner of learnersResult.rows) {
      const result = await pool.query(`
        INSERT INTO coach_learner_assignments (coach_id, learner_id, assigned_by_id, status)
        VALUES ($1, $2, $3, 'active')
        RETURNING id
      `, [coach.id, learner.id, coach.user_id]);
      
      if (result.rows.length > 0) {
        console.log(`Created assignment: Coach ${coach.id} -> Learner ${learner.id} (${learner.display_name}) - ID: ${result.rows[0].id}`);
      }
    }
    
    console.log('Test assignments created successfully!');
  } catch (error) {
    console.error('Error creating test assignments:', error);
  } finally {
    pool.end();
  }
}

createTestAssignments();