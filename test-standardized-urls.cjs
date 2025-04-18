/**
 * Test script for the getStandardizedMeetingUrl function
 * 
 * This script tests our URL standardization function with various inputs to ensure
 * it correctly converts different URL types to the proper in-app format.
 */

// Mock implementation of getStandardizedMeetingUrl (same logic as in calendar.ts)
function getStandardizedMeetingUrl(url, sessionId, forceAppUrl) {
  // If no URL provided, but we have a session ID, use the in-app URL format
  if (!url && sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // If URL is already in the app format, return it as is
  if (url && (url.includes('/coaching/sessions/') || url.includes('coaching-session'))) {
    return url;
  }
  
  // For Teams meetings, unless forceAppUrl is true, return the direct URL
  // Teams meetings need to redirect to teams.microsoft.com
  if (url && url.includes('teams.microsoft.com') && !forceAppUrl) {
    return url;
  }
  
  // For Jitsi or other meeting types, if we have a session ID, use the in-app URL
  if (sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // Default fallback to the original URL
  return url;
}

// Test cases for our URL standardization function
async function testUrlStandardization() {
  console.log("=== TESTING URL STANDARDIZATION FUNCTION ===\n");
  
  const testCases = [
    {
      name: "No URL with session ID",
      input: { url: null, sessionId: 123 },
      expectedOutput: `/coaching/sessions/123/meeting`,
      description: "Should generate in-app URL when only session ID is provided"
    },
    {
      name: "Already standardized URL",
      input: { url: "https://app.example.com/coaching/sessions/123/meeting", sessionId: 123 },
      expectedOutput: "https://app.example.com/coaching/sessions/123/meeting",
      description: "Should keep already standardized URLs unchanged"
    },
    {
      name: "Direct Jitsi URL",
      input: { url: "https://meet.jit.si/session-123-456", sessionId: 123 },
      expectedOutput: `/coaching/sessions/123/meeting`,
      description: "Should convert direct Jitsi URLs to in-app format"
    },
    {
      name: "Microsoft Teams URL without force flag",
      input: { url: "https://teams.microsoft.com/l/meetup-join/123", sessionId: 123 },
      expectedOutput: "https://teams.microsoft.com/l/meetup-join/123",
      description: "Should keep Teams URLs as-is when not forced to use app URL"
    },
    {
      name: "Microsoft Teams URL with force flag",
      input: { url: "https://teams.microsoft.com/l/meetup-join/123", sessionId: 123, forceAppUrl: true },
      expectedOutput: `/coaching/sessions/123/meeting`,
      description: "Should convert Teams URLs to in-app format when forced"
    }
  ];
  
  let allPassed = true;
  
  // Run each test case
  for (const testCase of testCases) {
    console.log(`Test: ${testCase.name}`);
    console.log(`Description: ${testCase.description}`);
    
    const { url, sessionId, forceAppUrl } = testCase.input;
    const result = getStandardizedMeetingUrl(url, sessionId, forceAppUrl);
    
    const passed = result === testCase.expectedOutput;
    
    console.log(`Input: url=${url || 'null'}, sessionId=${sessionId}${forceAppUrl ? ', forceAppUrl=true' : ''}`);
    console.log(`Expected: ${testCase.expectedOutput}`);
    console.log(`Actual:   ${result}`);
    console.log(`Result: ${passed ? '✅ PASSED' : '❌ FAILED'}`);
    console.log("-".repeat(50));
    
    if (!passed) {
      allPassed = false;
    }
  }
  
  console.log(`\nOverall Result: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
  console.log("\n=== URL STANDARDIZATION TESTING COMPLETE ===");
  
  return allPassed;
}

// Run the test
testUrlStandardization()
  .then(success => {
    console.log(`\nTest ${success ? 'PASSED' : 'FAILED'}`);
    process.exit(success ? 0 : 1);
  })
  .catch(err => {
    console.error("Test error:", err);
    process.exit(1);
  });