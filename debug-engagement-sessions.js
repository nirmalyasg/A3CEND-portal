/**
 * Debug script to check what's happening with engagement sessions
 */

import { db } from "./server/db.ts";
import { coachingSessions, engagementCoachees, users } from "./shared/schema.ts";
import { and, eq, gt, not, or, inArray, sql, desc, isNull } from "drizzle-orm";

async function debugEngagementSessions() {
  console.log("=== DEBUG: Engagement Sessions ===\n");
  
  const engagementId = 6;
  
  // 1. Check if there are any coachees mapped to this engagement
  console.log("1. Checking engagement coachees for engagement", engagementId);
  const mappedCoachees = await db
    .select()
    .from(engagementCoachees)
    .where(eq(engagementCoachees.engagementId, engagementId));
  
  console.log("Mapped coachees:", mappedCoachees.length);
  mappedCoachees.forEach(coachee => {
    console.log(`  - User ID: ${coachee.userId}, Status: ${coachee.status}`);
  });
  
  // 2. Check if there are any sessions directly linked to this engagement
  console.log("\n2. Checking direct engagement sessions");
  const directSessions = await db
    .select()
    .from(coachingSessions)
    .where(eq(coachingSessions.engagementId, engagementId));
  
  console.log("Direct sessions:", directSessions.length);
  directSessions.forEach(session => {
    console.log(`  - Session ID: ${session.id}, Title: ${session.title}, CoacheeId: ${session.coacheeId}`);
  });
  
  // 3. Check if there are any sessions for the mapped coachees
  if (mappedCoachees.length > 0) {
    console.log("\n3. Checking sessions for mapped coachees");
    const userIds = mappedCoachees.map(c => c.userId);
    
    const mappedSessions = await db
      .select()
      .from(coachingSessions)
      .where(inArray(coachingSessions.coacheeId, userIds));
    
    console.log("Sessions for mapped coachees:", mappedSessions.length);
    mappedSessions.forEach(session => {
      console.log(`  - Session ID: ${session.id}, Title: ${session.title}, CoacheeId: ${session.coacheeId}`);
    });
  }
  
  // 4. Check all coaching sessions to see what exists
  console.log("\n4. All coaching sessions in the system:");
  const allSessions = await db
    .select()
    .from(coachingSessions)
    .orderBy(desc(coachingSessions.scheduledAt))
    .limit(10);
  
  console.log("Recent sessions:", allSessions.length);
  allSessions.forEach(session => {
    console.log(`  - Session ID: ${session.id}, Title: ${session.title}, CoacheeId: ${session.coacheeId}, EngagementId: ${session.engagementId}`);
  });
}

debugEngagementSessions().catch(console.error);