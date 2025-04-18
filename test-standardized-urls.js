/**
 * Test script to verify that our standardized URL approach is working correctly
 * This checks that the URL standardization functions handle different URL formats consistently
 */

// Import the standardized URL utility functions
import { getStandardizedMeetingUrl, getStandardJitsiRoomName, isDirectPlatformUrl } from './server/utils/url-helpers.js';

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
    expected: "/coaching/sessions/456/meeting",
    description: "Direct Teams URL"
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
    expected: "/coaching/sessions/789/meeting",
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

// Run the URL standardization tests
async function runTests() {
  console.log("=== Testing URL Standardization ===");
  let allPassed = true;
  
  for (const test of testUrls) {
    // Run the test with forceAppUrl = true (for platform URLs)
    const result = getStandardizedMeetingUrl(test.url, test.sessionId, true);
    
    // Check if the result contains the expected URL path
    // Use 'includes' to be flexible with domains
    const passed = result.includes(test.expected);
    
    if (!passed) allPassed = false;
    
    console.log(`URL: ${test.url || 'null/undefined'}`);
    console.log(`Description: ${test.description}`);
    console.log(`Expected to contain: ${test.expected}`);
    console.log(`Result: ${result}`);
    console.log(`Test ${passed ? 'PASSED' : 'FAILED'}\n`);
  }
  
  console.log(`Overall URL standardization tests: ${allPassed ? 'PASSED' : 'FAILED'}`);
  
  // Test room name generation
  testRoomNameGeneration();
  
  // Test direct platform URL detection
  testDirectPlatformDetection();
}

// Run all tests
runTests()
  .then(() => console.log("All tests completed"))
  .catch(err => console.error("Error running tests:", err));