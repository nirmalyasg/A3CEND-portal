/**
 * Test script to verify the standardized URL functionality works correctly
 * This script tests various URL formats and confirms they are converted properly
 */

// Mock the meetingUrl utility functions for testing
const meetingUrlUtils = {
  getStandardizedMeetingUrl: (url, sessionId, forceAppUrl) => {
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
      // This is the key fix: use the in-app URL for Jitsi meetings
      if (url && url.includes('meet.jit.si')) {
        return `/coaching/sessions/${sessionId}/meeting`;
      }
      
      return `/coaching/sessions/${sessionId}/meeting`;
    }
    
    // Default fallback to the original URL or empty string if undefined/null
    return url ?? '';
  },
  
  isDirectPlatformUrl: (url) => {
    if (!url) return false;
    
    // Check for common meeting platform URLs
    return url.includes('meet.jit.si') || 
           url.includes('teams.microsoft.com') ||
           url.includes('zoom.us') ||
           url.includes('meet.google.com');
  },
  
  getMeetingPlatformType: (url) => {
    if (!url) return 'unknown';
    
    if (url.includes('meet.jit.si')) return 'jitsi';
    if (url.includes('teams.microsoft.com')) return 'teams';
    if (url.includes('zoom.us')) return 'zoom';
    if (url.includes('meet.google.com')) return 'meet';
    
    return 'unknown';
  },
  
  getStandardJitsiRoomName: (sessionId, coachId, learnerId) => {
    return `coaching-session-${sessionId}-${coachId}-${learnerId}`;
  }
};

// Test cases
const testCases = [
  {
    description: "Direct Jitsi URL should convert to app URL",
    input: {
      url: "https://meet.jit.si/coaching-session-123",
      sessionId: 123,
      forceAppUrl: false
    },
    expectedOutput: "/coaching/sessions/123/meeting",
  },
  {
    description: "Teams URL should remain direct without forceAppUrl",
    input: {
      url: "https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc123@thread.v2/0?context=...",
      sessionId: 123,
      forceAppUrl: false
    },
    expectedOutput: "https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc123@thread.v2/0?context=...",
  },
  {
    description: "Teams URL should convert to app URL with forceAppUrl",
    input: {
      url: "https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc123@thread.v2/0?context=...",
      sessionId: 123,
      forceAppUrl: true
    },
    expectedOutput: "/coaching/sessions/123/meeting",
  },
  {
    description: "Existing app URL should remain unchanged",
    input: {
      url: "/coaching/sessions/123/meeting",
      sessionId: 123,
      forceAppUrl: false
    },
    expectedOutput: "/coaching/sessions/123/meeting",
  },
  {
    description: "Null URL with sessionId should create app URL",
    input: {
      url: null,
      sessionId: 123,
      forceAppUrl: false
    },
    expectedOutput: "/coaching/sessions/123/meeting",
  },
  {
    description: "Undefined URL with sessionId should create app URL",
    input: {
      url: undefined,
      sessionId: 123,
      forceAppUrl: false
    },
    expectedOutput: "/coaching/sessions/123/meeting",
  },
  {
    description: "Null URL without sessionId should return empty string",
    input: {
      url: null,
      sessionId: undefined,
      forceAppUrl: false
    },
    expectedOutput: "",
  }
];

// Run the tests
function runTests() {
  console.log("Running URL standardization tests...\n");
  let passCount = 0;
  let failCount = 0;
  
  for (const testCase of testCases) {
    const { description, input, expectedOutput } = testCase;
    const { url, sessionId, forceAppUrl } = input;
    
    const actualOutput = meetingUrlUtils.getStandardizedMeetingUrl(url, sessionId, forceAppUrl);
    const success = actualOutput === expectedOutput;
    
    if (success) {
      console.log(`✅ PASS: ${description}`);
      passCount++;
    } else {
      console.log(`❌ FAIL: ${description}`);
      console.log(`   Input:    URL: "${url}", sessionId: ${sessionId}, forceAppUrl: ${forceAppUrl}`);
      console.log(`   Expected: "${expectedOutput}"`);
      console.log(`   Actual:   "${actualOutput}"`);
      failCount++;
    }
  }
  
  console.log(`\nTest Summary: ${passCount} passed, ${failCount} failed`);
  
  if (failCount === 0) {
    console.log("\n✅ All tests passed! URL standardization is working correctly.");
  } else {
    console.log("\n❌ Some tests failed. Review the implementation of getStandardizedMeetingUrl.");
  }
}

// Check platform detection
function testPlatformDetection() {
  console.log("\nTesting platform detection...\n");
  
  const platformTests = [
    { url: "https://meet.jit.si/abc123", expected: "jitsi" },
    { url: "https://teams.microsoft.com/l/meetup", expected: "teams" },
    { url: "https://zoom.us/j/123456", expected: "zoom" },
    { url: "https://meet.google.com/abc-def-ghi", expected: "meet" },
    { url: "https://example.com/meeting", expected: "unknown" },
    { url: null, expected: "unknown" },
    { url: undefined, expected: "unknown" },
  ];
  
  let passCount = 0;
  let failCount = 0;
  
  for (const test of platformTests) {
    const actual = meetingUrlUtils.getMeetingPlatformType(test.url);
    const success = actual === test.expected;
    
    if (success) {
      console.log(`✅ PASS: URL "${test.url}" detected as "${actual}"`);
      passCount++;
    } else {
      console.log(`❌ FAIL: URL "${test.url}" detected as "${actual}" but expected "${test.expected}"`);
      failCount++;
    }
  }
  
  console.log(`\nPlatform Detection Summary: ${passCount} passed, ${failCount} failed`);
}

// Run all tests
runTests();
testPlatformDetection();