/**
 * Test script to verify coaching session emails are being sent correctly
 * This script runs a database query to see coaching sessions with calendar invites
 */

import { db } from './server/db.js';
import { coachingSessions, coaches, users } from './shared/schema.js';
import { eq, desc, and, sql } from 'drizzle-orm';

// These helpers will let us examine our database
async function findRecentInvites() {
  console.log("=== EXAMINING RECENT COACHING SESSION CALENDAR INVITES ===");
  
  try {
    // Get all coaching sessions where a calendar invite has been sent
    const invitedSessions = await db.select({
      id: coachingSessions.id,
      topic: coachingSessions.topic,
      scheduledAt: coachingSessions.scheduledAt,
      meetingType: coachingSessions.meetingType,
      meetingUrl: coachingSessions.meetingUrl,
      meetingId: coachingSessions.meetingId,
      teamsMeetingUrl: coachingSessions.teamsMeetingUrl,
      calendarInviteSent: coachingSessions.calendarInviteSent,
      coachId: coachingSessions.coachId,
      userId: coachingSessions.userId,
    })
    .from(coachingSessions)
    .where(eq(coachingSessions.calendarInviteSent, true))
    .orderBy(desc(coachingSessions.scheduledAt))
    .limit(10);
    
    if (!invitedSessions.length) {
      console.log("No coaching sessions with calendar invites found");
      return [];
    }
    
    console.log(`Found ${invitedSessions.length} sessions with calendar invites:`);
    
    // Get all relevant coach and user IDs
    const coachIds = [...new Set(invitedSessions.map(s => s.coachId))];
    const userIds = [...new Set(invitedSessions.map(s => s.userId))];
    
    // Get all coaches in one query
    const coachRecords = await db.select({
      id: coaches.id,
      name: coaches.name,
      userId: coaches.userId
    })
    .from(coaches)
    .where(sql`${coaches.id} IN (${coachIds.join(',')})`);
    
    const coachMap = coachRecords.reduce((map, coach) => {
      map[coach.id] = coach;
      return map;
    }, {});
    
    // Get all user emails in one query
    const allUserIds = [...new Set([...userIds, ...coachRecords.map(c => c.userId)])];
    
    const userRecords = await db.select({
      id: users.id,
      email: users.email,
      displayName: users.displayName
    })
    .from(users)
    .where(sql`${users.id} IN (${allUserIds.join(',')})`);
    
    const userMap = userRecords.reduce((map, user) => {
      map[user.id] = user;
      return map;
    }, {});
    
    // Print details for each session
    for (let i = 0; i < invitedSessions.length; i++) {
      const session = invitedSessions[i];
      const coach = coachMap[session.coachId];
      const coachEmail = coach && userMap[coach.userId] ? userMap[coach.userId].email : "Unknown";
      const learnerEmail = userMap[session.userId] ? userMap[session.userId].email : "Unknown";
      
      console.log(`\n${i+1}. Session ID: ${session.id}`);
      console.log(`   Topic: ${session.topic || 'No topic'}`);
      console.log(`   Coach: ${coach?.name || 'Unknown'} <${coachEmail}>`);
      console.log(`   Learner: ${userMap[session.userId]?.displayName || 'Unknown'} <${learnerEmail}>`);
      console.log(`   Meeting type: ${session.meetingType || 'Not set'}`);
      console.log(`   Meeting URL: ${session.meetingUrl || 'Not set'}`);
      
      // Analyze the URL to see if it's an in-app URL
      if (session.meetingUrl) {
        const isInAppUrl = session.meetingUrl.includes('/coaching/sessions/');
        console.log(`   URL Analysis: ${isInAppUrl ? 'In-app URL ✓' : 'Direct platform URL ✗'}`);
      }
    }
    
    return invitedSessions;
  } catch (error) {
    console.error('Error finding recent invites:', error);
    return [];
  }
}

// Main function to run tests
async function main() {
  try {
    await findRecentInvites();
    console.log("\nTest completed successfully");
  } catch (error) {
    console.error("Test failed:", error);
  } finally {
    // Close the DB connection when done
    process.exit(0);
  }
}

// Run the test
main();