/**
 * Test script to verify engagement sessions functionality
 * This will test if sessions for engagement-mapped coachees are being retrieved correctly
 */

import { db } from "./server/db.js";
import { coachingSessions, engagementCoachees, users } from "./shared/schema.js";
import { and, eq, gt, not, or, inArray, sql, desc, isNull } from "drizzle-orm";

async function testEngagementSessions() {
  console.log("Testing engagement sessions functionality...\n");
  
  // Test engagement ID 6
  const engagementId = 6;
  
  console.log(`1. Getting engagement coachees for engagement ${engagementId}:`);
  const coachees = await db
    .select({
      id: engagementCoachees.id,
      userId: engagementCoachees.userId,
      user: {
        id: users.id,
        displayName: users.displayName,
        email: users.email,
      }
    })
    .from(engagementCoachees)
    .leftJoin(users, eq(engagementCoachees.userId, users.id))
    .where(eq(engagementCoachees.engagementId, engagementId));
  
  console.log("Engagement coachees:", coachees);
  
  console.log(`\n2. Getting all coaching sessions for engagement ${engagementId}:`);
  const sessions = await db
    .select({
      id: coachingSessions.id,
      coachId: coachingSessions.coachId,
      coacheeId: coachingSessions.coacheeId,
      engagementId: coachingSessions.engagementId,
      title: coachingSessions.title,
      scheduledAt: coachingSessions.scheduledAt,
      status: coachingSessions.status,
      coachee: {
        id: users.id,
        displayName: users.displayName,
        email: users.email,
      }
    })
    .from(coachingSessions)
    .leftJoin(users, eq(coachingSessions.coacheeId, users.id))
    .leftJoin(engagementCoachees, eq(coachingSessions.coacheeId, engagementCoachees.userId))
    .where(
      or(
        eq(coachingSessions.engagementId, engagementId),
        eq(engagementCoachees.engagementId, engagementId)
      )
    )
    .orderBy(desc(coachingSessions.scheduledAt));
  
  console.log("Sessions found:", sessions.length);
  sessions.forEach((session, index) => {
    console.log(`${index + 1}. Session ID: ${session.id}, Title: ${session.title}`);
    console.log(`   Coachee: ${session.coachee?.displayName || 'Unknown'} (ID: ${session.coacheeId})`);
    console.log(`   Engagement ID: ${session.engagementId || 'Not directly linked'}`);
    console.log(`   Status: ${session.status}`);
    console.log(`   Scheduled: ${session.scheduledAt}`);
    console.log("");
  });
}

testEngagementSessions().catch(console.error);