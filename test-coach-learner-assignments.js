/**
 * Test script to verify coach-learner assignments in the database
 * This will check if assignments are being stored and retrieved correctly
 */

import { pool } from './server/db.js';

async function testCoachLearnerAssignments() {
  try {
    console.log('Starting coach-learner assignments test...');
    
    // Check if the coach_learner_assignments table exists
    const tableCheckResult = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'coach_learner_assignments'
      );
    `);
    
    const tableExists = tableCheckResult.rows[0].exists;
    console.log(`Table coach_learner_assignments exists: ${tableExists}`);
    
    if (!tableExists) {
      console.log('Coach-learner assignments table does not exist!');
      return;
    }
    
    // Check the table structure
    const columnsResult = await pool.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'coach_learner_assignments';
    `);
    
    console.log('Table structure:');
    columnsResult.rows.forEach(col => {
      console.log(`  ${col.column_name}: ${col.data_type}`);
    });
    
    // Check if there are any assignments
    const countResult = await pool.query('SELECT COUNT(*) FROM coach_learner_assignments');
    const count = parseInt(countResult.rows[0].count);
    console.log(`Total assignments in database: ${count}`);
    
    // Get all assignments with coach and learner details
    const assignmentsResult = await pool.query(`
      SELECT 
        cla.id, 
        cla.coach_id as "coachId", 
        cla.learner_id as "learnerId",
        cla.status,
        c.name as "coachName",
        u.username as "learnerUsername",
        u.display_name as "learnerDisplayName"
      FROM coach_learner_assignments cla
      JOIN coaches c ON cla.coach_id = c.id
      JOIN users u ON cla.learner_id = u.id
      ORDER BY cla.id DESC
    `);
    
    console.log(`Retrieved ${assignmentsResult.rows.length} assignments with details:`);
    assignmentsResult.rows.forEach(assignment => {
      console.log(`  Assignment #${assignment.id}: Coach ${assignment.coachName} (ID: ${assignment.coachId}) -> Learner ${assignment.learnerDisplayName || assignment.learnerUsername} (ID: ${assignment.learnerId}), Status: ${assignment.status}`);
    });
    
    // Test creating a new assignment if needed
    if (count === 0) {
      console.log('No assignments found. Creating a test assignment...');
      
      // Get a coach ID
      const coachResult = await pool.query('SELECT id FROM coaches LIMIT 1');
      if (coachResult.rows.length === 0) {
        console.log('No coaches found in the database');
        return;
      }
      const coachId = coachResult.rows[0].id;
      
      // Get a learner ID (a regular user)
      const userResult = await pool.query('SELECT id FROM users WHERE user_type = $1 OR user_type IS NULL LIMIT 1', ['learner']);
      if (userResult.rows.length === 0) {
        console.log('No learners found in the database');
        return;
      }
      const learnerId = userResult.rows[0].id;
      
      // Create the assignment
      const insertResult = await pool.query(`
        INSERT INTO coach_learner_assignments (coach_id, learner_id, assigned_by_id, status)
        VALUES ($1, $2, 1, 'active')
        RETURNING id
      `, [coachId, learnerId]);
      
      if (insertResult.rows.length > 0) {
        console.log(`Created test assignment with ID ${insertResult.rows[0].id} for coach ${coachId} and learner ${learnerId}`);
      } else {
        console.log('Failed to create test assignment');
      }
    }
    
    console.log('Coach-learner assignments test completed.');
  } catch (error) {
    console.error('Error testing coach-learner assignments:', error);
  } finally {
    pool.end();
  }
}

testCoachLearnerAssignments();