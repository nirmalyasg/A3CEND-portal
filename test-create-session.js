/**
 * Test script to create a session for the engagement-mapped coachee
 */

import { db } from "./server/db.ts";
import { coachingSessions, engagementCoachees } from "./shared/schema.ts";
import { eq } from "drizzle-orm";

async function createTestSession() {
  try {
    console.log("Creating test session for engagement-mapped coachee...");
    
    // Create a session for user 99 (who is mapped to engagement 6)
    // First get the engagement coachee ID for user 99
    const coacheeRecords = await db.select().from(engagementCoachees).where(eq(engagementCoachees.userId, 99));
    console.log("Engagement coachees for user 99:", coacheeRecords);
    
    const newSession = await db.insert(coachingSessions).values({
      coachId: 2, // Coach ID 2 (Nirmalya)
      userId: 99, // User 99 (Srimoyee) - this is the required field
      coacheeId: coacheeRecords[0]?.id, // Reference to engagement_coachees table
      engagementId: 6, // Link to engagement 6
      title: "Test Engagement Session",
      description: "Test session for engagement-mapped coachee",
      scheduledAt: new Date("2025-07-16T10:00:00Z"),
      duration: 60,
      status: "scheduled",
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();
    
    console.log("Created session:", newSession[0]);
    
    // Verify the session was created
    const sessions = await db.select().from(coachingSessions).where(eq(coachingSessions.userId, 99));
    console.log("Sessions for user 99:", sessions.length);
    
  } catch (error) {
    console.error("Error creating test session:", error);
  }
}

createTestSession();