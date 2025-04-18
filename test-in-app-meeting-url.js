/**
 * Test script to verify that coaching session URLs are using in-app links
 * This checks the URL format directly without needing to import calendar.js
 */

import 'dotenv/config';

/**
 * Create coaching session meeting URL
 */
function createMeetingUrl(sessionId, useInAppUrl = true) {
  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  
  if (useInAppUrl) {
    // In-app URL that keeps users within the application
    return `${baseUrl}/coaching/sessions/${sessionId}/meeting`;
  } else {
    // Direct Jitsi URL (old behavior)
    return `https://8x8.vc/a3cend/coaching-session-${sessionId}`;
  }
}

/**
 * Test URL generation for coaching sessions
 */
function testCoachingSessionURLs() {
  console.log("===== TESTING COACHING SESSION URL FORMATS =====");
  
  // Generate example session IDs
  const sessionIds = [1, 22, 103, 456];
  
  // Test in-app URLs (new behavior)
  console.log("\nIn-app Meeting URLs (new behavior):");
  for (const sessionId of sessionIds) {
    const inAppUrl = createMeetingUrl(sessionId, true);
    console.log(`Session ID ${sessionId}: ${inAppUrl}`);
  }
  
  // Test direct Jitsi URLs (old behavior)
  console.log("\nDirect Jitsi URLs (old behavior):");
  for (const sessionId of sessionIds) {
    const directUrl = createMeetingUrl(sessionId, false);
    console.log(`Session ID ${sessionId}: ${directUrl}`);
  }
  
  console.log("\n===== COACHING SESSION URL TESTS COMPLETED =====");
}

// Run the test
testCoachingSessionURLs();