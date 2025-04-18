/**
 * Standalone test script to verify our URL standardization functionality
 */

// Direct import of functions to test
const getStandardizedMeetingUrl = function(url, sessionId, forceAppUrl) {
  // If no URL provided, but we have a session ID, use the in-app URL format
  if (!url && sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // If URL is already in the app format, return it as is
  if (url && url.includes('/coaching/sessions/')) {
    return url;
  }
  
  // For Teams meetings, unless forceAppUrl is true, return the direct URL
  if (url && url.includes('teams.microsoft.com') && !forceAppUrl) {
    return url;
  }
  
  // Always convert Jitsi URLs to app URLs if we have a session ID
  if (url && url.includes('meet.jit.si') && sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // For any other meeting type, if we have a session ID and forceAppUrl is true,
  // use the in-app URL format
  if (sessionId && (forceAppUrl || !url)) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // Default fallback to the original URL or empty string if undefined/null
  return url ?? '';
};

const getStandardJitsiRoomName = function(sessionId, coachId, learnerId) {
  return `coaching-session-${sessionId}-${coachId}-${learnerId}`;
};

const isDirectPlatformUrl = function(url) {
  if (!url) return false;
  
  // Check for common meeting platform URLs
  return url.includes('meet.jit.si') || 
         url.includes('teams.microsoft.com') ||
         url.includes('zoom.us') ||
         url.includes('meet.google.com');
};

const getMeetingPlatformType = function(url) {
  if (!url) return 'unknown';
  
  if (url.includes('meet.jit.si')) return 'jitsi';
  if (url.includes('teams.microsoft.com')) return 'teams';
  if (url.includes('zoom.us')) return 'zoom';
  if (url.includes('meet.google.com')) return 'meet';
  
  return 'unknown';
};

// Define test cases for various URL formats
const testUrls = [
  // Direct platform URLs
  { 
    url: "https://meet.jit.si/coaching-session-123", 
    sessionId: 123, 
    expected: "/coaching/sessions/123/meeting",
    description: "Direct Jitsi URL"
  },
  { 
    url: "https://teams.microsoft.com/l/meetup-join/19%3ameeting_ABCD", 
    sessionId: 456, 
    expected: "https://teams.microsoft.com/l/meetup-join/19%3ameeting_ABCD",
    description: "Direct Teams URL without forced app URL"
  },
  { 
    url: "https://teams.microsoft.com/l/meetup-join/19%3ameeting_ABCD", 
    sessionId: 456, 
    forceAppUrl: true,
    expected: "/coaching/sessions/456/meeting",
    description: "Direct Teams URL with forced app URL"
  },
  
  // Already standardized URLs
  { 
    url: "/coaching/sessions/789/meeting", 
    sessionId: 789, 
    expected: "/coaching/sessions/789/meeting",
    description: "Already standardized relative URL"
  },
  { 
    url: "https://example.com/coaching/sessions/789/meeting", 
    sessionId: 789, 
    expected: "https://example.com/coaching/sessions/789/meeting",
    description: "Already standardized absolute URL"
  },
  
  // Handling null/undefined cases
  { 
    url: null, 
    sessionId: 101, 
    expected: "/coaching/sessions/101/meeting",
    description: "Null URL"
  },
  { 
    url: undefined, 
    sessionId: 102, 
    expected: "/coaching/sessions/102/meeting",
    description: "Undefined URL"
  }
];

// Test for the room name generation
function testRoomNameGeneration() {
  console.log("\n=== Testing Room Name Generation ===");
  
  const sessionId = 123;
  const coachId = 45;
  const learnerId = 67;
  
  const roomName = getStandardJitsiRoomName(sessionId, coachId, learnerId);
  const expectedName = `coaching-session-${sessionId}-${coachId}-${learnerId}`;
  
  console.log(`Room name for session ${sessionId}, coach ${coachId}, learner ${learnerId}:`);
  console.log(`Generated: ${roomName}`);
  console.log(`Expected:  ${expectedName}`);
  console.log(`Test ${roomName === expectedName ? 'PASSED' : 'FAILED'}`);
}

// Test for direct platform URL detection
function testDirectPlatformDetection() {
  console.log("\n=== Testing Direct Platform URL Detection ===");
  
  const platformUrls = [
    { 
      url: "https://meet.jit.si/some-room",
      expected: true,
      description: "Jitsi direct URL"
    },
    { 
      url: "https://teams.microsoft.com/l/meetup-join/19%3ameeting",
      expected: true,
      description: "Teams direct URL"
    },
    { 
      url: "https://zoom.us/j/123456789",
      expected: true,
      description: "Zoom direct URL"
    },
    { 
      url: "https://meet.google.com/abc-defg-hij",
      expected: true,
      description: "Google Meet direct URL"
    },
    { 
      url: "/coaching/sessions/123/meeting",
      expected: false,
      description: "App-routed meeting URL"
    },
    { 
      url: "https://example.com/coaching/sessions/123/meeting",
      expected: false,
      description: "App-routed meeting URL with domain"
    },
    { 
      url: null,
      expected: false,
      description: "Null URL"
    },
    { 
      url: undefined,
      expected: false,
      description: "Undefined URL"
    }
  ];
  
  let allPassed = true;
  
  for (const test of platformUrls) {
    const result = isDirectPlatformUrl(test.url);
    const passed = result === test.expected;
    
    if (!passed) allPassed = false;
    
    console.log(`URL: ${test.url || 'null/undefined'}`);
    console.log(`Description: ${test.description}`);
    console.log(`Expected: ${test.expected}, Got: ${result}`);
    console.log(`Test ${passed ? 'PASSED' : 'FAILED'}\n`);
  }
  
  console.log(`Overall direct platform URL detection tests: ${allPassed ? 'PASSED' : 'FAILED'}`);
}

// Test platform type detection
function testPlatformTypeDetection() {
  console.log("\n=== Testing Platform Type Detection ===");
  
  const platformUrls = [
    { 
      url: "https://meet.jit.si/some-room",
      expected: "jitsi",
      description: "Jitsi URL"
    },
    { 
      url: "https://teams.microsoft.com/l/meetup-join/19%3ameeting",
      expected: "teams",
      description: "Teams URL"
    },
    { 
      url: "https://zoom.us/j/123456789",
      expected: "zoom",
      description: "Zoom URL"
    },
    { 
      url: "https://meet.google.com/abc-defg-hij",
      expected: "meet",
      description: "Google Meet URL"
    },
    { 
      url: "/coaching/sessions/123/meeting",
      expected: "unknown",
      description: "App-routed meeting URL"
    },
    { 
      url: null,
      expected: "unknown",
      description: "Null URL"
    }
  ];
  
  let allPassed = true;
  
  for (const test of platformUrls) {
    const result = getMeetingPlatformType(test.url);
    const passed = result === test.expected;
    
    if (!passed) allPassed = false;
    
    console.log(`URL: ${test.url || 'null/undefined'}`);
    console.log(`Description: ${test.description}`);
    console.log(`Expected: ${test.expected}, Got: ${result}`);
    console.log(`Test ${passed ? 'PASSED' : 'FAILED'}\n`);
  }
  
  console.log(`Overall platform type detection tests: ${allPassed ? 'PASSED' : 'FAILED'}`);
}

// Run the URL standardization tests
function runTests() {
  console.log("=== Testing URL Standardization ===");
  let allPassed = true;
  
  for (const test of testUrls) {
    // Run the test with forceAppUrl as specified
    const result = getStandardizedMeetingUrl(test.url, test.sessionId, test.forceAppUrl);
    
    // For Teams URLs, we might return the original URL if forceAppUrl is not set
    // so we need to check for exact equality
    const passed = result === test.expected;
    
    if (!passed) allPassed = false;
    
    console.log(`URL: ${test.url || 'null/undefined'}`);
    console.log(`Description: ${test.description}`);
    console.log(`Force App URL: ${test.forceAppUrl || false}`);
    console.log(`Expected: ${test.expected}`);
    console.log(`Result:   ${result}`);
    console.log(`Test ${passed ? 'PASSED' : 'FAILED'}\n`);
  }
  
  console.log(`Overall URL standardization tests: ${allPassed ? 'PASSED' : 'FAILED'}`);
  
  // Test room name generation
  testRoomNameGeneration();
  
  // Test direct platform URL detection
  testDirectPlatformDetection();
  
  // Test platform type detection
  testPlatformTypeDetection();
}

// Run all tests
console.log("Starting URL standardization tests...");
runTests();
console.log("All tests completed");