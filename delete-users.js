/**
 * Script to safely delete users and their related data from the database
 * This will completely remove the users and all their related records
 */

const { db } = require('./server/db');
const { eq } = require('drizzle-orm');
const { users } = require('./shared/schema');

async function deleteUser(email) {
  try {
    console.log(`[User Deletion] Attempting to delete user with email: ${email}`);
    
    // First find the user to get their ID
    const [user] = await db.select().from(users).where(eq(users.email, email));
    
    if (!user) {
      console.log(`[User Deletion] User with email ${email} not found in database`);
      return false;
    }
    
    const userId = user.id;
    console.log(`[User Deletion] Found user with ID: ${userId}, username: ${user.username}`);
    
    // Begin transaction for safer deletion of all related records
    await db.transaction(async (tx) => {
      console.log(`[User Deletion] Starting transaction to delete user ${userId} and related records`);
      
      // Delete user's related records in dependent tables
      // The order matters to respect foreign key constraints
      
      // Delete user_achievements
      await tx.execute(
        db.delete('user_achievements').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted user achievements for user ${userId}`);
      
      // Delete analytics
      await tx.execute(
        db.delete('analytics').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted analytics for user ${userId}`);
      
      // Delete event registrations
      await tx.execute(
        db.delete('event_registrations').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted event registrations for user ${userId}`);
      
      // Delete discussion replies
      await tx.execute(
        db.delete('discussion_replies').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted discussion replies for user ${userId}`);
      
      // Delete discussions
      await tx.execute(
        db.delete('discussions').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted discussions for user ${userId}`);
      
      // Delete user goals
      await tx.execute(
        db.delete('user_goals').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted user goals for user ${userId}`);
      
      // Delete user documents
      await tx.execute(
        db.delete('user_documents').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted user documents for user ${userId}`);
      
      // Delete coach-learner assignments if user is a coach or learner
      await tx.execute(
        db.delete('coach_learner_assignments').where(eq(db.dynamic.ref('coach_id'), userId))
      );
      await tx.execute(
        db.delete('coach_learner_assignments').where(eq(db.dynamic.ref('learner_id'), userId))
      );
      console.log(`[User Deletion] Deleted coach-learner assignments for user ${userId}`);
      
      // Delete coaching sessions
      await tx.execute(
        db.delete('coaching_sessions').where(eq(db.dynamic.ref('coach_id'), userId))
      );
      await tx.execute(
        db.delete('coaching_sessions').where(eq(db.dynamic.ref('learner_id'), userId))
      );
      console.log(`[User Deletion] Deleted coaching sessions for user ${userId}`);
      
      // Delete coaching session notes
      await tx.execute(
        db.delete('session_notes').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted coaching session notes for user ${userId}`);
      
      // Delete assessment assignments
      await tx.execute(
        db.delete('assessment_assignments').where(eq(db.dynamic.ref('assigned_to_user_id'), userId))
      );
      await tx.execute(
        db.delete('assessment_assignments').where(eq(db.dynamic.ref('assigned_by_user_id'), userId))
      );
      console.log(`[User Deletion] Deleted assessment assignments for user ${userId}`);
      
      // Delete assessment responses
      await tx.execute(
        db.delete('assessment_responses').where(eq(db.dynamic.ref('respondent_id'), userId))
      );
      console.log(`[User Deletion] Deleted assessment responses for user ${userId}`);
      
      // Delete development plans
      await tx.execute(
        db.delete('development_plans').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted development plans for user ${userId}`);
      
      // Delete learning path progress records
      await tx.execute(
        db.delete('learning_path_progress').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted learning path progress for user ${userId}`);
      
      // Delete course enrollments
      await tx.execute(
        db.delete('course_enrollments').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted course enrollments for user ${userId}`);
      
      // Delete employee records if they exist
      await tx.execute(
        db.delete('employees').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted employee record for user ${userId} if it existed`);
      
      // Delete coach records if they exist
      await tx.execute(
        db.delete('coaches').where(eq(db.dynamic.ref('user_id'), userId))
      );
      console.log(`[User Deletion] Deleted coach record for user ${userId} if it existed`);
      
      // Finally, delete the user
      await tx.execute(
        db.delete('users').where(eq(db.dynamic.ref('id'), userId))
      );
      console.log(`[User Deletion] Deleted user record for user ${userId}`);
    });
    
    console.log(`[User Deletion] Successfully deleted user with email: ${email} and all related records`);
    return true;
  } catch (error) {
    console.error(`[User Deletion] Error deleting user with email ${email}:`, error);
    return false;
  }
}

async function main() {
  try {
    console.log('[User Deletion] Starting user deletion process');
    
    // List of emails to delete
    const emailsToDelete = [
      'harisadhan.sengupta@gmail.com',
      'snath@smartgenlearn.com'
    ];
    
    let successCount = 0;
    let failureCount = 0;
    
    // Process each email one by one
    for (const email of emailsToDelete) {
      const success = await deleteUser(email);
      if (success) {
        successCount++;
      } else {
        failureCount++;
      }
    }
    
    console.log(`[User Deletion] Completed deletion process. Successfully deleted: ${successCount}, Failed: ${failureCount}`);
    
    // Exit process when complete
    process.exit(0);
  } catch (error) {
    console.error('[User Deletion] Fatal error in main execution:', error);
    process.exit(1);
  }
}

// Execute the main function
main();