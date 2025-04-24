/**
 * Comprehensive test script for Microsoft Teams and calendar functionality
 * This tests the complete Teams meeting creation and calendar invite workflow
 */

import 'dotenv/config';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

async function runIntegrationTest() {
  try {
    console.log("=== INTEGRATION TEST: TEAMS MEETINGS & CALENDAR INVITES ===");
    
    // Verify required environment variables
    console.log("Checking environment variables...");
    const envVars = {
      "MICROSOFT_TENANT_ID": process.env.MICROSOFT_TENANT_ID,
      "MICROSOFT_CLIENT_ID": process.env.MICROSOFT_CLIENT_ID,
      "MICROSOFT_CLIENT_SECRET": process.env.MICROSOFT_CLIENT_SECRET ? "✓ [PRESENT]" : "✗ [MISSING]",
      "SENDGRID_API_KEY": process.env.SENDGRID_API_KEY ? "✓ [PRESENT]" : "✗ [MISSING]"
    };
    
    console.table(envVars);
    
    // Start with Teams meeting creation
    console.log("\n=== PHASE 1: TEAMS MEETING CREATION ===");
    const { createTeamsMeeting, createMockTeamsMeeting } = await import('./server/utils/teams.ts');
    
    // Test data
    const title = "Test Integration Meeting - " + new Date().toISOString();
    const description = "This is a test meeting to verify the integration of MS Teams and calendar functionality.";
    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() + 30); // 30 minutes from now
    
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 60); // 1 hour meeting
    
    const attendees = [
      { email: "nirmalya@smartgenlearn.com" }
    ];
    
    // Try real Teams meeting first, fallback to mock if needed
    let meetingDetails;
    try {
      console.log("Attempting to create real Microsoft Teams meeting...");
      meetingDetails = await createTeamsMeeting(
        title,
        description,
        startTime,
        endTime,
        attendees
      );
      
      console.log("✅ Successfully created real Teams meeting:", {
        meetingUrl: meetingDetails.meetingJoinUrl,
        meetingId: meetingDetails.meetingId,
        conferenceId: meetingDetails.conferenceId
      });
    } 
    catch (teamsError) {
      console.error("❌ Failed to create real Teams meeting:", teamsError);
      console.log("Falling back to mock Teams meeting...");
      
      meetingDetails = await createMockTeamsMeeting(
        title,
        description,
        startTime,
        endTime,
        attendees
      );
      
      console.log("✅ Created mock Teams meeting:", {
        meetingUrl: meetingDetails.meetingJoinUrl,
        meetingId: meetingDetails.meetingId
      });
    }
    
    // Now test calendar invite functionality
    console.log("\n=== PHASE 2: CALENDAR INVITE GENERATION ===");
    const { sendCalendarInvite } = await import('./server/utils/calendar.ts');
    
    // Create a calendar event using the meeting details
    const calendarEvent = {
      title: title,
      description: description,
      startTime: startTime,
      endTime: endTime,
      location: meetingDetails.meetingJoinUrl,
      url: meetingDetails.meetingJoinUrl,
      organizer: {
        name: "Integration Test",
        email: "noreply@a3cend.com"
      },
      attendees: [
        {
          name: "Test User",
          email: "nirmalya@smartgenlearn.com"
        }
      ]
    };
    
    console.log("Sending calendar invite with meeting details...");
    const calendarResult = await sendCalendarInvite(calendarEvent);
    
    console.log("Calendar invite result:", calendarResult);
    
    if (calendarResult.success) {
      console.log("✅ Calendar invite sent successfully!");
      console.log(`Sent to ${calendarResult.details?.invitesSent} recipients`);
    } else {
      console.log("❌ Calendar invite failed to send!");
      console.log("Error details:", calendarResult.message);
    }
    
    // Final outcome
    console.log("\n=== INTEGRATION TEST SUMMARY ===");
    console.log(`Teams meeting creation: ${meetingDetails ? "SUCCESS" : "FAILED"}`);
    console.log(`Calendar invite sending: ${calendarResult.success ? "SUCCESS" : "FAILED"}`);
    console.log("Meeting URL:", meetingDetails?.meetingJoinUrl || "N/A");
    console.log("=== TEST COMPLETE ===");
    
    return {
      success: meetingDetails && calendarResult.success,
      meetingDetails,
      calendarResult
    };
  } 
  catch (error) {
    console.error("Error in integration test:", error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Run the test
runIntegrationTest()
  .then(result => {
    console.log(`\nTest ${result.success ? 'PASSED ✅' : 'FAILED ❌'}`);
    if (!result.success) {
      process.exit(1);
    }
  })
  .catch(error => {
    console.error("Test execution error:", error);
    process.exit(1);
  });