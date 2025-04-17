import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { users } from "../../shared/schema";
import { requireAuth, requireAdmin } from "../middleware/auth";

const router = Router();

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
      console.log(`[User Deletion] Starting transaction to delete user ${userId} and related records`);
      
      // Delete user's related records in dependent tables
      // The order matters to respect foreign key constraints
      
      // Delete user_achievements
      await tx.execute(
        db.delete('user_achievements').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete analytics
      await tx.execute(
        db.delete('analytics').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete event registrations
      await tx.execute(
        db.delete('event_registrations').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete discussion replies
      await tx.execute(
        db.delete('discussion_replies').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete discussions
      await tx.execute(
        db.delete('discussions').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete user goals
      await tx.execute(
        db.delete('user_goals').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete user documents
      await tx.execute(
        db.delete('user_documents').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete coach-learner assignments if user is a coach or learner
      await tx.execute(
        db.delete('coach_learner_assignments').where(eq(db.dynamic.ref('coach_id'), userId))
      );
      await tx.execute(
        db.delete('coach_learner_assignments').where(eq(db.dynamic.ref('learner_id'), userId))
      );
      
      // Delete coaching sessions
      await tx.execute(
        db.delete('coaching_sessions').where(eq(db.dynamic.ref('coach_id'), userId))
      );
      await tx.execute(
        db.delete('coaching_sessions').where(eq(db.dynamic.ref('learner_id'), userId))
      );
      
      // Delete coaching session notes
      await tx.execute(
        db.delete('session_notes').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete assessment assignments
      await tx.execute(
        db.delete('assessment_assignments').where(eq(db.dynamic.ref('assigned_to_user_id'), userId))
      );
      await tx.execute(
        db.delete('assessment_assignments').where(eq(db.dynamic.ref('assigned_by_user_id'), userId))
      );
      
      // Delete assessment responses
      await tx.execute(
        db.delete('assessment_responses').where(eq(db.dynamic.ref('respondent_id'), userId))
      );
      
      // Delete development plans
      await tx.execute(
        db.delete('development_plans').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete learning path progress records
      await tx.execute(
        db.delete('learning_path_progress').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete course enrollments
      await tx.execute(
        db.delete('course_enrollments').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete employee records if they exist
      await tx.execute(
        db.delete('employees').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete coach records if they exist
      await tx.execute(
        db.delete('coaches').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Finally, delete the user
      await tx.execute(
        db.delete('users').where(eq(db.dynamic.ref('id'), userId))
      );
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
      console.log(`[User Deletion] Starting transaction to delete user ${userId} and related records`);
      
      // Delete user's related records in dependent tables
      // The order matters to respect foreign key constraints
      
      // Delete user_achievements
      await tx.execute(
        db.delete('user_achievements').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete analytics
      await tx.execute(
        db.delete('analytics').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete event registrations
      await tx.execute(
        db.delete('event_registrations').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete discussion replies
      await tx.execute(
        db.delete('discussion_replies').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete discussions
      await tx.execute(
        db.delete('discussions').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete user goals
      await tx.execute(
        db.delete('user_goals').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete user documents
      await tx.execute(
        db.delete('user_documents').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete coach-learner assignments if user is a coach or learner
      await tx.execute(
        db.delete('coach_learner_assignments').where(eq(db.dynamic.ref('coach_id'), userId))
      );
      await tx.execute(
        db.delete('coach_learner_assignments').where(eq(db.dynamic.ref('learner_id'), userId))
      );
      
      // Delete coaching sessions
      await tx.execute(
        db.delete('coaching_sessions').where(eq(db.dynamic.ref('coach_id'), userId))
      );
      await tx.execute(
        db.delete('coaching_sessions').where(eq(db.dynamic.ref('learner_id'), userId))
      );
      
      // Delete coaching session notes
      await tx.execute(
        db.delete('session_notes').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete assessment assignments
      await tx.execute(
        db.delete('assessment_assignments').where(eq(db.dynamic.ref('assigned_to_user_id'), userId))
      );
      await tx.execute(
        db.delete('assessment_assignments').where(eq(db.dynamic.ref('assigned_by_user_id'), userId))
      );
      
      // Delete assessment responses
      await tx.execute(
        db.delete('assessment_responses').where(eq(db.dynamic.ref('respondent_id'), userId))
      );
      
      // Delete development plans
      await tx.execute(
        db.delete('development_plans').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete learning path progress records
      await tx.execute(
        db.delete('learning_path_progress').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete course enrollments
      await tx.execute(
        db.delete('course_enrollments').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete employee records if they exist
      await tx.execute(
        db.delete('employees').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Delete coach records if they exist
      await tx.execute(
        db.delete('coaches').where(eq(db.dynamic.ref('user_id'), userId))
      );
      
      // Finally, delete the user
      await tx.execute(
        db.delete('users').where(eq(db.dynamic.ref('id'), userId))
      );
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