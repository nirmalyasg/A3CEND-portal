/**
 * Direct implementation of user deletion with proper handling of foreign key constraints
 */

import { sql } from "drizzle-orm";
import { db } from "../db";

export async function deleteUserAndRelatedData(userId: number): Promise<boolean> {
  try {
    console.log(`[User Deletion Direct] Starting deletion process for user ${userId}`);

    // Use a transaction to ensure all deletions succeed or none do
    return await db.transaction(async (tx) => {
      // STAGE 1: Handle assessment-related data first due to foreign key constraints
      console.log(`[User Deletion Direct] STAGE 1: Handling assessment dependencies`);
      
      // Find assessment assignments for this user
      const assignments = await tx.execute(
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
          // 1. First delete assessment responses
          await tx.execute(
            sql`DELETE FROM assessment_responses WHERE assessment_assignment_id = ${assignmentId}`
          );
          
          // 2. Delete assessment reports 
          await tx.execute(
            sql`DELETE FROM assessment_reports WHERE assessment_assignment_id = ${assignmentId}`
          );
          
          // 3. Delete assessment respondents
          await tx.execute(
            sql`DELETE FROM assessment_respondents WHERE assessment_assignment_id = ${assignmentId}`
          );
        }
        
        // 4. Now delete the assignments themselves
        await tx.execute(
          sql`DELETE FROM assessment_assignments 
              WHERE assigned_to_user_id = ${userId} OR assigned_by_user_id = ${userId}`
        );
        console.log(`[User Deletion Direct] Deleted all assessment-related data`);
      }
      
      // STAGE 2: Handle other related tables
      console.log(`[User Deletion Direct] STAGE 2: Handling other dependencies`);
      
      // Define tables to clean up
      const tableOperations = [
        // Simple tables with single reference to user
        { query: sql`DELETE FROM user_achievements WHERE user_id = ${userId}` },
        { query: sql`DELETE FROM analytics WHERE user_id = ${userId}` },
        { query: sql`DELETE FROM event_registrations WHERE user_id = ${userId}` },
        { query: sql`DELETE FROM discussion_replies WHERE user_id = ${userId}` },
        { query: sql`DELETE FROM discussions WHERE user_id = ${userId}` },
        { query: sql`DELETE FROM development_goals WHERE user_id = ${userId}` },
        { query: sql`DELETE FROM development_plans WHERE user_id = ${userId}` },
        { query: sql`DELETE FROM user_documents WHERE user_id = ${userId}` },
        { query: sql`DELETE FROM learning_path_component_progress WHERE user_id = ${userId}` },
        { query: sql`DELETE FROM session_notes WHERE author_id = ${userId}` },
        
        // Coaching related tables
        { query: sql`DELETE FROM coaching_sessions WHERE user_id = ${userId} OR coach_id = ${userId}` },
        { query: sql`DELETE FROM coach_learner_assignments WHERE coach_id = ${userId} OR learner_id = ${userId}` },
        { query: sql`DELETE FROM coaches WHERE user_id = ${userId}` },
        
        // Enrollment tables
        { query: sql`DELETE FROM course_enrollments WHERE user_id = ${userId} OR assigned_by = ${userId}` },
        { query: sql`DELETE FROM webinar_enrollments WHERE user_id = ${userId} OR assigned_by = ${userId}` },
        { query: sql`DELETE FROM enrollments WHERE user_id = ${userId}` },
        
        // Profile tables
        { query: sql`DELETE FROM hrms_profiles WHERE user_id = ${userId}` },
      ];
      
      // Execute all deletion operations
      for (const operation of tableOperations) {
        try {
          await tx.execute(operation.query);
        } catch (error: any) {
          // Log but continue with other deletions
          console.log(`[User Deletion Direct] Error with operation: ${error.message}`);
        }
      }
      
      // STAGE 3: Finally delete the user
      console.log(`[User Deletion Direct] STAGE 3: Deleting user account`);
      await tx.execute(sql`DELETE FROM users WHERE id = ${userId}`);
      
      console.log(`[User Deletion Direct] Successfully completed user deletion`);
      return true;
    });
  } catch (error) {
    console.error("[User Deletion Direct] Critical error:", error);
    return false;
  }
}