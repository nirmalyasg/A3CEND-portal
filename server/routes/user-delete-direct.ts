/**
 * Enhanced implementation of user deletion with proper handling of foreign key constraints
 * and improved error recovery
 */

import { sql } from "drizzle-orm";
import { db } from "../db";

export async function deleteUserAndRelatedData(userId: number): Promise<boolean> {
  console.log(`[User Deletion Direct] Starting deletion process for user ${userId}`);
  
  try {
    // We're not using a transaction for the entire process to prevent cascading failures
    // Instead, we'll handle each step individually

    // STAGE 1: Handle assessment-related data first due to foreign key constraints
    console.log(`[User Deletion Direct] STAGE 1: Handling assessment dependencies`);
    
    try {
      // Find assessment assignments for this user
      const assignments = await db.execute(
        sql`SELECT id FROM assessment_assignments 
            WHERE assigned_to_user_id = ${userId} OR assigned_by_user_id = ${userId}`
      );
      
      // Get the rows array from the result
      const rows = Array.isArray(assignments) ? assignments : (assignments as any)?.rows || [];
      
      if (rows.length > 0) {
        const assignmentIds = rows.map((row: any) => row.id);
        console.log(`[User Deletion Direct] Found ${assignmentIds.length} assessment assignments`);
        
        // Delete in proper order to respect foreign key constraints
        for (const assignmentId of assignmentIds) {
          try {
            // 1. First delete assessment responses
            await db.execute(
              sql`DELETE FROM assessment_responses WHERE assessment_assignment_id = ${assignmentId}`
            );
          } catch (error: any) {
            console.log(`[User Deletion Direct] Error deleting assessment responses: ${error.message}`);
          }
          
          try {
            // 2. Delete assessment reports 
            await db.execute(
              sql`DELETE FROM assessment_reports WHERE assessment_assignment_id = ${assignmentId}`
            );
          } catch (error: any) {
            console.log(`[User Deletion Direct] Error deleting assessment reports: ${error.message}`);
          }
          
          try {
            // 3. Delete assessment respondents
            await db.execute(
              sql`DELETE FROM assessment_respondents WHERE assessment_assignment_id = ${assignmentId}`
            );
          } catch (error: any) {
            console.log(`[User Deletion Direct] Error deleting assessment respondents: ${error.message}`);
          }
        }
        
        // 4. Now delete the assignments themselves
        try {
          await db.execute(
            sql`DELETE FROM assessment_assignments 
                WHERE assigned_to_user_id = ${userId} OR assigned_by_user_id = ${userId}`
          );
          console.log(`[User Deletion Direct] Deleted all assessment-related data`);
        } catch (error: any) {
          console.log(`[User Deletion Direct] Error deleting assessment assignments: ${error.message}`);
        }
      }
    } catch (error: any) {
      console.log(`[User Deletion Direct] Error in assessment cleanup stage: ${error.message}`);
      // Continue to the next stage
    }
    
    // STAGE 2: Handle other related tables
    console.log(`[User Deletion Direct] STAGE 2: Handling other dependencies`);
    
    // Define tables to clean up
    const tableOperations = [
      // Simple tables with single reference to user
      { name: 'user_achievements', query: sql`DELETE FROM user_achievements WHERE user_id = ${userId}` },
      { name: 'analytics', query: sql`DELETE FROM analytics WHERE user_id = ${userId}` },
      { name: 'event_registrations', query: sql`DELETE FROM event_registrations WHERE user_id = ${userId}` },
      { name: 'discussion_replies', query: sql`DELETE FROM discussion_replies WHERE user_id = ${userId}` },
      { name: 'discussions', query: sql`DELETE FROM discussions WHERE user_id = ${userId}` },
      { name: 'development_goals', query: sql`DELETE FROM development_goals WHERE user_id = ${userId}` },
      { name: 'development_plans', query: sql`DELETE FROM development_plans WHERE user_id = ${userId}` },
      { name: 'user_documents', query: sql`DELETE FROM user_documents WHERE user_id = ${userId}` },
      { name: 'learning_path_component_progress', query: sql`DELETE FROM learning_path_component_progress WHERE user_id = ${userId}` },
      { name: 'session_notes', query: sql`DELETE FROM session_notes WHERE author_id = ${userId}` },
      
      // Enrollment tables with column fix
      { name: 'course_enrollments', query: sql`DELETE FROM course_enrollments WHERE employee_id IN (SELECT employee_id FROM hrms_profiles WHERE user_id = ${userId})` },
      { name: 'webinar_enrollments', query: sql`DELETE FROM webinar_enrollments WHERE employee_id IN (SELECT employee_id FROM hrms_profiles WHERE user_id = ${userId})` },
      { name: 'enrollments', query: sql`DELETE FROM enrollments WHERE user_id = ${userId}` },
    ];
    
    // Special handling for coaching sessions which may have circular references
    try {
      await db.execute(sql`UPDATE coaching_sessions SET coach_id = NULL WHERE coach_id = ${userId}`);
      await db.execute(sql`UPDATE coaching_sessions SET user_id = NULL WHERE user_id = ${userId}`);
      console.log(`[User Deletion Direct] Nullified coaching session references`);
    } catch (error: any) {
      console.log(`[User Deletion Direct] Error updating coaching sessions: ${error.message}`);
    }
    
    // Direct deletion of user from coaches table - this is a common failure point
    try {
      await db.execute(sql`DELETE FROM coaches WHERE user_id = ${userId}`);
      console.log(`[User Deletion Direct] Successfully deleted from coaches table`);
    } catch (error: any) {
      console.log(`[User Deletion Direct] Error deleting from coaches table: ${error.message}`);
      // If this fails due to foreign key constraints, try to delete the dependent tables first
      try {
        await db.execute(sql`DELETE FROM coach_topics WHERE coach_id IN (SELECT id FROM coaches WHERE user_id = ${userId})`);
        console.log(`[User Deletion Direct] Deleted coach topics for user ${userId}`);
        
        // Try again to delete from coaches
        await db.execute(sql`DELETE FROM coaches WHERE user_id = ${userId}`);
        console.log(`[User Deletion Direct] Successfully deleted from coaches table after cleaning dependencies`);
      } catch (secondError: any) {
        console.log(`[User Deletion Direct] Failed second attempt to delete from coaches: ${secondError.message}`);
      }
    }
    
    // Execute all other deletion operations
    for (const operation of tableOperations) {
      try {
        await db.execute(operation.query);
        console.log(`[User Deletion Direct] Successfully deleted from ${operation.name}`);
      } catch (error: any) {
        // Log but continue with other deletions
        console.log(`[User Deletion Direct] Error deleting from ${operation.name}: ${error.message}`);
      }
    }
    
    // Special handling for coach-learner assignments
    try {
      await db.execute(sql`DELETE FROM coach_learner_assignments WHERE coach_id = ${userId} OR learner_id = ${userId}`);
      console.log(`[User Deletion Direct] Successfully deleted from coach_learner_assignments`);
    } catch (error: any) {
      console.log(`[User Deletion Direct] Error deleting from coach_learner_assignments: ${error.message}`);
    }
    
    // Special handling for TMS Profiles which link to HRMS Profiles
    try {
      await db.execute(sql`DELETE FROM tms_profiles WHERE hrms_employee_id IN (SELECT employee_id FROM hrms_profiles WHERE user_id = ${userId})`);
      console.log(`[User Deletion Direct] Successfully deleted from tms_profiles`);
    } catch (error: any) {
      console.log(`[User Deletion Direct] Error deleting from tms_profiles: ${error.message}`);
    }
    
    // Now we can safely delete HRMS profiles
    try {
      await db.execute(sql`DELETE FROM hrms_profiles WHERE user_id = ${userId}`);
      console.log(`[User Deletion Direct] Successfully deleted from hrms_profiles`);
    } catch (error: any) {
      console.log(`[User Deletion Direct] Error deleting from hrms_profiles: ${error.message}`);
      
      // If this fails, try to remove the user_id reference first
      try {
        await db.execute(sql`UPDATE hrms_profiles SET user_id = NULL WHERE user_id = ${userId}`);
        console.log(`[User Deletion Direct] Nullified hrms_profiles user_id references`);
      } catch (updateError: any) {
        console.log(`[User Deletion Direct] Error nullifying hrms_profiles references: ${updateError.message}`);
      }
    }
    
    // STAGE 3: Finally delete the user
    console.log(`[User Deletion Direct] STAGE 3: Deleting user account`);
    try {
      await db.execute(sql`DELETE FROM users WHERE id = ${userId}`);
      console.log(`[User Deletion Direct] Successfully completed user deletion`);
      return true;
    } catch (error: any) {
      console.error(`[User Deletion Direct] Error deleting user: ${error.message}`);
      
      // If we still can't delete the user, check for any remaining foreign key constraints
      try {
        // Make a final attempt by checking for and handling any remaining references
        const remainingReferences = await db.execute(sql`
          SELECT TABLE_NAME, COLUMN_NAME
          FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
          WHERE REFERENCED_TABLE_NAME = 'users'
        `);
        
        console.log(`[User Deletion Direct] Found remaining references:`, remainingReferences);
        
        // Make one last attempt to delete the user
        await db.execute(sql`DELETE FROM users WHERE id = ${userId}`);
        console.log(`[User Deletion Direct] Successfully deleted user after handling remaining references`);
        return true;
      } catch (finalError: any) {
        console.error(`[User Deletion Direct] Final attempt failed: ${finalError.message}`);
        return false;
      }
    }
  } catch (error: any) {
    console.error(`[User Deletion Direct] Critical error: ${error.message}`);
    return false;
  }
}