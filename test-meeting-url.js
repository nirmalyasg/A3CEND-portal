/**
 * Simple test script to analyze meeting URL issues
 * 
 * This script verifies a coaching session exists and checks its meeting URLs
 * The script is designed to run in the Node.js REPL
 */

import { pool } from './server/db.js';

// Get a coaching session by ID 
async function getCoachingSession(sessionId) {
  try {
    // Select all fields we're interested in, particularly the URLs
    const result = await pool.query(`
      SELECT 
        id, 
        coach_id as "coachId", 
        user_id as "userId",
        scheduled_at as "scheduledAt",
        duration,
        status,
        topic,
        meeting_type as "meetingType",
        meeting_url as "meetingUrl",
        meeting_id as "meetingId",
        teams_meeting_url as "teamsMeetingUrl",
        meeting_needs_update as "meetingNeedsUpdate",
        calendar_invite_sent as "calendarInviteSent"
      FROM coaching_sessions 
      WHERE id = $1
    `, [sessionId]);
    
    if (!result.rows.length) {
      console.log(`No coaching session found with ID ${sessionId}`);
      return null;
    }
    
    const session = result.rows[0];
    
    // Also get coach info
    const coachResult = await pool.query(`
      SELECT 
        c.id,
        c.name,
        c.user_id as "userId",
        u.email,
        u.display_name as "displayName"
      FROM coaches c
      JOIN users u ON u.id = c.user_id
      WHERE c.id = $1
    `, [session.coachId]);
    
    if (coachResult.rows.length) {
      session.coach = coachResult.rows[0];
    }
    
    // And user/learner info
    const userResult = await pool.query(`
      SELECT 
        id,
        email,
        display_name as "displayName"
      FROM users
      WHERE id = $1
    `, [session.userId]);
    
    if (userResult.rows.length) {
      session.user = userResult.rows[0];
    }
    
    // Analyze meeting URLs
    const hasInAppUrl = session.meetingUrl && session.meetingUrl.includes('/coaching/sessions/');
    const hasTeamsUrl = Boolean(session.teamsMeetingUrl);
    const hasMeetingId = Boolean(session.meetingId);
    
    console.log(`\nCoaching Session ID: ${session.id}`);
    console.log(`Topic: ${session.topic || 'No topic'}`);
    console.log(`Coach: ${session.coach?.displayName || 'Unknown'} (${session.coach?.email || 'No email'})`);
    console.log(`Learner: ${session.user?.displayName || 'Unknown'} (${session.user?.email || 'No email'})`);
    console.log(`Meeting type: ${session.meetingType || 'Not set'}`);
    console.log(`Status: ${session.status || 'No status'}`);
    console.log(`Calendar invite sent: ${session.calendarInviteSent ? 'Yes' : 'No'}`);
    console.log(`Needs update: ${session.meetingNeedsUpdate ? 'Yes' : 'No'}`);
    
    console.log('\nURL Analysis:');
    console.log(`In-app URL: ${hasInAppUrl ? session.meetingUrl : 'Not using in-app URL'}`);
    console.log(`Teams URL: ${hasTeamsUrl ? session.teamsMeetingUrl : 'Not available'}`);
    console.log(`Meeting ID: ${hasMeetingId ? session.meetingId : 'Not available'}`);
    
    return session;
  } catch (error) {
    console.error('Error getting coaching session:', error);
    return null;
  }
}

// Main execution - replace 1 with the actual session ID to test
getCoachingSession(1).then(session => {
  if (session) {
    // Done, results were logged above
    console.log("\nTest completed successfully");
  } else {
    console.log("\nTest failed - could not find session");
  }
}).catch(err => {
  console.error('Test script error:', err);
});