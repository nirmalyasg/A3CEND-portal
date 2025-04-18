/**
 * Test script to verify coaching session emails are being sent correctly
 * This script runs a direct SQL query to see coaching sessions with calendar invites
 */

// Use the pool directly since it's more compatible with CommonJS
const { pool } = require('./server/db');

// These helpers will let us examine our database
async function findRecentInvites() {
  console.log("=== EXAMINING RECENT COACHING SESSION CALENDAR INVITES ===");
  
  try {
    // Get all coaching sessions where a calendar invite has been sent
    const sessionsResult = await pool.query(`
      SELECT 
        cs.id, 
        cs.topic,
        cs.scheduled_at as "scheduledAt",
        cs.meeting_type as "meetingType",
        cs.meeting_url as "meetingUrl",
        cs.meeting_id as "meetingId",
        cs.teams_meeting_url as "teamsMeetingUrl",
        cs.calendar_invite_sent as "calendarInviteSent",
        cs.coach_id as "coachId",
        cs.user_id as "userId",
        c.name as "coachName",
        c.user_id as "coachUserId",
        u_coach.email as "coachEmail",
        u_coach.display_name as "coachDisplayName",
        u_learner.email as "learnerEmail",
        u_learner.display_name as "learnerDisplayName"
      FROM coaching_sessions cs
      JOIN coaches c ON cs.coach_id = c.id
      JOIN users u_coach ON c.user_id = u_coach.id
      JOIN users u_learner ON cs.user_id = u_learner.id
      WHERE cs.calendar_invite_sent = true
      ORDER BY cs.scheduled_at DESC
      LIMIT 10
    `);
    
    const invitedSessions = sessionsResult.rows;
    
    if (!invitedSessions.length) {
      console.log("No coaching sessions with calendar invites found");
      return [];
    }
    
    console.log(`Found ${invitedSessions.length} sessions with calendar invites:`);
    
    // Print details for each session
    for (let i = 0; i < invitedSessions.length; i++) {
      const session = invitedSessions[i];
      
      console.log(`\n${i+1}. Session ID: ${session.id}`);
      console.log(`   Topic: ${session.topic || 'No topic'}`);
      console.log(`   Coach: ${session.coachName || 'Unknown'} <${session.coachEmail}>`);
      console.log(`   Learner: ${session.learnerDisplayName || 'Unknown'} <${session.learnerEmail}>`);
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