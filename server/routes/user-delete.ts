import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, sql } from "drizzle-orm";
import { users } from "../../shared/schema";
import { requireAuth, requireAdmin } from "../middleware/auth";

const router = Router();

// Helper function to delete all related data for a user
async function deleteUserRelatedData(tx: any, userId: number) {
  console.log(`[User Deletion] Starting deletion process for user ${userId}`);
  
  try {
    // STAGE 1: Handle assessment-related data first - complex dependencies
    console.log(`[User Deletion] STAGE 1: Handling assessment dependencies`);
    
    // Find assessment assignments related to the user
    const assignments = await tx.execute(sql`
      SELECT id FROM assessment_assignments 
      WHERE assigned_to_user_id = ${userId} OR assigned_by_user_id = ${userId}
    `);
    
    if (assignments.length > 0) {
      const assignmentIds = assignments.map((row: any) => row.id);
      console.log(`[User Deletion] Found ${assignmentIds.length} assessment assignments: ${assignmentIds.join(', ')}`);
      
      // 1. First delete assessment_responses - use individual deletions to avoid type issues
      for (const assignmentId of assignmentIds) {
        await tx.execute(sql`
          DELETE FROM assessment_responses 
          WHERE assessment_assignment_id = ${assignmentId}
        `);
      }
      console.log(`[User Deletion] Deleted assessment_responses for assignments`);
      
      // 2. Delete assessment_reports - use individual deletions
      for (const assignmentId of assignmentIds) {
        await tx.execute(sql`
          DELETE FROM assessment_reports 
          WHERE assessment_assignment_id = ${assignmentId}
        `);
      }
      console.log(`[User Deletion] Deleted assessment_reports for assignments`);
      
      // 3. Delete assessment_respondents - use individual deletions
      for (const assignmentId of assignmentIds) {
        await tx.execute(sql`
          DELETE FROM assessment_respondents 
          WHERE assessment_assignment_id = ${assignmentId}
        `);
      }
      console.log(`[User Deletion] Deleted assessment_respondents for assignments`);
      
      // 4. Finally delete the assessment_assignments
      await tx.execute(sql`
        DELETE FROM assessment_assignments 
        WHERE assigned_to_user_id = ${userId} OR assigned_by_user_id = ${userId}
      `);
      console.log(`[User Deletion] Deleted assessment_assignments for user`);
    }
    
    // STAGE 2: Handle all other tables in proper dependency order
    console.log(`[User Deletion] STAGE 2: Handling other dependencies`);
    
    // First level - no complex dependencies
    const simpleTables = [
      { name: 'User achievements', table: 'user_achievements', column: 'user_id' },
      { name: 'Analytics', table: 'analytics', column: 'user_id' },
      { name: 'Event registrations', table: 'event_registrations', column: 'user_id' },
      { name: 'Submissions', table: 'submissions', column: 'user_id' },
      { name: 'Discussion replies', table: 'discussion_replies', column: 'user_id' },
      { name: 'Discussions', table: 'discussions', column: 'user_id' },
      { name: 'Development goals', table: 'development_goals', column: 'user_id' },
      { name: 'User documents', table: 'user_documents', column: 'user_id' },
      { name: 'Development plans', table: 'development_plans', column: 'user_id' },
      { name: 'Learning path progress', table: 'learning_path_component_progress', column: 'user_id' },
      { name: 'Session notes', table: 'session_notes', column: 'author_id' },
    ];
    
    for (const entry of simpleTables) {
      try {
        // Use raw string for SQL table/column identifiers instead of sql.identifier
        const query = `DELETE FROM "${entry.table}" WHERE "${entry.column}" = $1`;
        await tx.execute(query, [userId]);
        console.log(`[User Deletion] Deleted ${entry.name}`);
      } catch (error: any) {
        console.log(`[User Deletion] Error deleting ${entry.name}: ${error.message}`);
      }
    }
    
    // Handle coaching-related tables
    try {
      await tx.execute(sql`DELETE FROM coaching_sessions WHERE user_id = ${userId} OR coach_id = ${userId}`);
      console.log(`[User Deletion] Deleted coaching sessions`);
      
      await tx.execute(sql`DELETE FROM coach_learner_assignments WHERE coach_id = ${userId} OR learner_id = ${userId}`);
      console.log(`[User Deletion] Deleted coach-learner assignments`);
      
      await tx.execute(sql`DELETE FROM coaches WHERE user_id = ${userId}`);
      console.log(`[User Deletion] Deleted coach profile`);
    } catch (error: any) {
      console.log(`[User Deletion] Error deleting coaching data: ${error.message}`);
    }
    
    // Handle enrollment-related tables
    try {
      await tx.execute(sql`DELETE FROM course_enrollments WHERE user_id = ${userId} OR assigned_by = ${userId}`);
      console.log(`[User Deletion] Deleted course enrollments`);
      
      await tx.execute(sql`DELETE FROM webinar_enrollments WHERE user_id = ${userId} OR assigned_by = ${userId}`);
      console.log(`[User Deletion] Deleted webinar enrollments`);
      
      await tx.execute(sql`DELETE FROM enrollments WHERE user_id = ${userId}`);
      console.log(`[User Deletion] Deleted general enrollments`);
    } catch (error: any) {
      console.log(`[User Deletion] Error deleting enrollment data: ${error.message}`);
    }
    
    // Handle profile-related tables
    try {
      await tx.execute(sql`DELETE FROM hrms_profiles WHERE user_id = ${userId}`);
      console.log(`[User Deletion] Deleted HRMS profile`);
    } catch (error: any) {
      console.log(`[User Deletion] Error deleting profile data: ${error.message}`);
    }
    
    // STAGE 3: Finally delete the user
    console.log(`[User Deletion] STAGE 3: Deleting user account`);
    await tx.execute(sql`DELETE FROM users WHERE id = ${userId}`);
    console.log(`[User Deletion] User deleted successfully`);
    
    return true;
  } catch (error) {
    console.error(`[User Deletion] Critical error:`, error);
    throw error;
  }
}

// Delete user endpoint - requires admin authentication
router.delete("/:id", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.id, 10);
    
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }
    
    // Get the user to be deleted
    const user = await storage.getUser(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    console.log(`[User Deletion] Admin ${req.user?.username} attempting to delete user ${user.username} (ID: ${userId})`);
    
    // Delete user and all related records within a transaction
    await db.transaction(async (tx) => {
      await deleteUserRelatedData(tx, userId);
    });
    
    console.log(`[User Deletion] Successfully deleted user ${user.username} (ID: ${userId})`);
    
    return res.json({
      success: true,
      message: `User ${user.username} has been deleted successfully`
    });
  } catch (error) {
    console.error("[User Deletion] Error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while deleting the user"
    });
  }
});

// Endpoint to delete user by email
router.delete("/email/:email", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const email = req.params.email;
    
    // Get the user to be deleted
    const user = await storage.getUserByEmail(email);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    const userId = user.id;
    
    console.log(`[User Deletion] Admin ${req.user?.username} attempting to delete user with email ${email} (ID: ${userId})`);
    
    // Delete user and all related records (reusing same transaction logic)
    await db.transaction(async (tx) => {
      await deleteUserRelatedData(tx, userId);
    });
    
    console.log(`[User Deletion] Successfully deleted user with email ${email} (ID: ${userId})`);
    
    return res.json({
      success: true,
      message: `User with email ${email} has been deleted successfully`
    });
  } catch (error) {
    console.error("[User Deletion] Error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while deleting the user"
    });
  }
});

export const userDeleteRouter = router;