import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, sql } from "drizzle-orm";
import { users } from "../../shared/schema";
import { requireAuth, requireAdmin } from "../middleware/auth";

const router = Router();

// Define all tables to clean up in order (respecting foreign key constraints)
const relatedTables = [
  { table: 'user_achievements', column: 'user_id' },
  { table: 'analytics', column: 'user_id' },
  { table: 'event_registrations', column: 'user_id' },
  { table: 'discussion_replies', column: 'user_id' },
  { table: 'discussions', column: 'user_id' },
  { table: 'development_goals', column: 'user_id' },
  { table: 'user_documents', column: 'user_id' },
  { table: 'coach_learner_assignments', column: 'coach_id' },
  { table: 'coach_learner_assignments', column: 'learner_id' },
  { table: 'coaching_sessions', column: 'coach_id' },
  { table: 'coaching_sessions', column: 'learner_id' },
  { table: 'session_notes', column: 'user_id' },
  { table: 'assessment_assignments', column: 'assigned_to_user_id' },
  { table: 'assessment_assignments', column: 'assigned_by_user_id' },
  { table: 'assessment_responses', column: 'respondent_id' },
  { table: 'development_plans', column: 'user_id' },
  { table: 'learning_path_component_progress', column: 'user_id' },
  { table: 'course_enrollments', column: 'user_id' },
  { table: 'webinar_enrollments', column: 'user_id' },
  { table: 'hrms_profiles', column: 'user_id' },
  { table: 'coaches', column: 'user_id' }
];

// Helper function to delete all related data for a user
async function deleteUserRelatedData(tx: any, userId: number) {
  // Delete from each related table with error handling
  for (const entry of relatedTables) {
    try {
      await tx.execute(sql`
        DELETE FROM ${sql.identifier([entry.table])} 
        WHERE ${sql.identifier([entry.column])} = ${userId}
      `);
      console.log(`Deleted from ${entry.table} where ${entry.column} = ${userId}`);
    } catch (error) {
      // Skip tables that don't exist or columns that don't exist
      console.log(`Skipping ${entry.table}.${entry.column}: ${error.message}`);
    }
  }
  
  // Finally delete the user
  await tx.execute(sql`DELETE FROM users WHERE id = ${userId}`);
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
      console.log(`[User Deletion] Starting transaction to delete user ${userId} and related records`);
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
      console.log(`[User Deletion] Starting transaction to delete user ${userId} and related records`);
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