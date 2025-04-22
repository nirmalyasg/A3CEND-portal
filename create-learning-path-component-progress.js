/**
 * Script to create missing learning path component progress records
 * for existing learning path assignments.
 * 
 * This script will:
 * 1. Get all existing learning path assignments
 * 2. For each assignment, get the associated learning path
 * 3. Create component progress records for each component in the learning path
 * 
 * Run with: npx tsx create-learning-path-component-progress.js
 */

import { db, sql } from './server/db';

async function createMissingComponentProgress() {
  try {
    console.log("Starting creation of missing learning path component progress records...");
    
    // 1. Get all existing learning path assignments (both direct and cohort)
    const directAssignmentsResult = await db.execute(sql`
      SELECT 
        lpa.learning_path_id, 
        lpa.employee_id,
        hp.user_id
      FROM learning_path_assignments lpa
      JOIN hrms_profiles hp ON lpa.employee_id = hp.employee_id
      WHERE hp.user_id IS NOT NULL
    `);
    
    console.log(`Found ${directAssignmentsResult.rows.length} direct learning path assignments with user accounts`);
    
    // 2. Get all cohort assignments and their associated employees
    // First get all cohort assignments
    // Note: employee_ids in employee_cohorts are integers (IDs), 
    // but employee_id in hrms_profiles is text, so we need to join differently
    const cohortAssignmentsResult = await db.execute(sql`
      WITH cohort_assignments AS (
        SELECT clpa.cohort_id, clpa.learning_path_id
        FROM cohort_learning_path_assignments clpa
      ),
      cohort_employees AS (
        SELECT 
          ca.learning_path_id,
          hp.user_id,
          hp.employee_id
        FROM cohort_assignments ca
        JOIN employee_cohorts ec ON ec.id = ca.cohort_id
        JOIN hrms_profiles hp ON hp.id = ANY(ec.employee_ids)
        WHERE hp.user_id IS NOT NULL
      )
      SELECT * FROM cohort_employees
    `);
    
    console.log(`Found ${cohortAssignmentsResult.rows.length} cohort learning path assignments with user accounts`);
    
    // 3. Combine both types of assignments
    const allAssignments = [
      ...directAssignmentsResult.rows.map(row => ({
        learningPathId: row.learning_path_id,
        userId: row.user_id,
        employeeId: row.employee_id
      })),
      ...cohortAssignmentsResult.rows.map(row => ({
        learningPathId: row.learning_path_id,
        userId: row.user_id,
        employeeId: row.employee_id
      }))
    ];
    
    console.log(`Total assignments to process: ${allAssignments.length}`);
    
    // 4. Process each assignment
    for (const assignment of allAssignments) {
      console.log(`Processing assignment for learning path ${assignment.learningPathId} and user ${assignment.userId}...`);
      
      // Get the learning path details to access components
      const learningPathResult = await db.execute(sql`
        SELECT components FROM learning_paths WHERE id = ${assignment.learningPathId}
      `);
      
      if (!learningPathResult.rows.length) {
        console.log(`Learning path ${assignment.learningPathId} not found, skipping`);
        continue;
      }
      
      const learningPath = learningPathResult.rows[0];
      
      if (!learningPath.components || !learningPath.components.sequence || !learningPath.components.sequence.length) {
        console.log(`Learning path ${assignment.learningPathId} has no components, skipping`);
        continue;
      }
      
      console.log(`Learning path ${assignment.learningPathId} has ${learningPath.components.sequence.length} components`);
      
      // Process each component
      for (const component of learningPath.components.sequence) {
        try {
          // Check if progress record already exists
          const existingProgressResult = await db.execute(sql`
            SELECT id FROM learning_path_component_progress
            WHERE learning_path_id = ${assignment.learningPathId}
            AND user_id = ${assignment.userId}
            AND component_type = ${component.type}
            AND component_id = ${component.componentId}
          `);
          
          if (existingProgressResult.rows.length > 0) {
            console.log(`Progress record already exists for component ${component.componentId} of type ${component.type} for user ${assignment.userId}`);
            continue;
          }
          
          // Create progress record
          await db.execute(sql`
            INSERT INTO learning_path_component_progress (
              learning_path_id,
              user_id,
              component_type,
              component_id,
              completion_status,
              created_at,
              updated_at
            ) VALUES (
              ${assignment.learningPathId},
              ${assignment.userId},
              ${component.type},
              ${component.componentId},
              'not_started',
              NOW(),
              NOW()
            )
          `);
          
          console.log(`Created component progress record for component ${component.componentId} of type ${component.type} for user ${assignment.userId}`);
        } catch (componentError) {
          console.error(`Error creating progress record for component ${component.componentId}:`, componentError);
          // Continue with next component
        }
      }
    }
    
    console.log("Finished creating missing learning path component progress records");
  } catch (error) {
    console.error("Error creating missing component progress records:", error);
  } finally {
    console.log("Script execution complete");
    process.exit(0);
  }
}

// Run the migration
createMissingComponentProgress();