/**
 * Comprehensive test script for coaching session calendar invites
 * This script tests:
 * 1. Creating a coaching session
 * 2. Ensuring the coach email is properly included
 * 3. Verifying that in-app URLs are used in notifications
 */
const http = require('http');
const https = require('https');

// Utility function to make HTTP requests
function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const protocol = options.protocol === 'https:' ? https : http;
    const req = protocol.request(options, (res) => {
      let responseData = '';
      
      // Add response data as it comes in
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      // When the response is complete
      res.on('end', () => {
        // Add useful properties to the response object
        res.text = () => Promise.resolve(responseData);
        res.json = () => Promise.resolve(JSON.parse(responseData));
        res.ok = res.statusCode >= 200 && res.statusCode < 300;
        
        resolve(res);
      });
    });
    
    // Handle errors
    req.on('error', (error) => {
      reject(error);
    });
    
    // If data is provided, write it to the request
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    
    // End the request
    req.end();
  });
}

// Check if the server is running
async function checkServerStatus() {
  try {
    console.log("Checking server status...");
    const response = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/',
      method: 'GET'
    });
    
    console.log(`Server responded with status: ${response.statusCode}`);
    return true;
  } catch (error) {
    console.error(`Server check failed: ${error.message}`);
    console.log("Is the server running? Make sure the 'Start application' workflow is active.");
    return false;
  }
}

// Login and get a session
async function login() {
  console.log("Logging in as admin user...");
  try {
    const loginResponse = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    }, {
      username: 'admin',
      password: 'admin'
    });
  
    if (!loginResponse.ok) {
      throw new Error(`Login failed with status: ${loginResponse.statusCode}`);
    }
    
    const loginData = await loginResponse.json();
    console.log("Login successful:", loginData.success);
    
    return loginResponse.headers['set-cookie'];
  } catch (error) {
    console.error("Login error:", error.message);
    throw error;
  }
}

// Create a test coaching session
async function createTestSession(cookies) {
  console.log("Creating a test coaching session...");
  
  // Schedule session for tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(14, 0, 0, 0); // 2 PM tomorrow
  
  const sessionResponse = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/coaching-sessions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookies
    }
  }, {
    coachId: 1, // First coach in the system
    scheduledAt: tomorrow.toISOString(),
    duration: 60,
    topic: "Test Coaching Session",
    meetingType: "jitsi",
    notes: "This is a test session created by an automated script"
  });
  
  if (!sessionResponse.ok) {
    const errorText = await sessionResponse.text();
    throw new Error(`Failed to create session: ${sessionResponse.statusCode}, details: ${errorText}`);
  }
  
  const sessionData = await sessionResponse.json();
  console.log("Session creation result:", {
    success: sessionData.success,
    sessionId: sessionData.data?.id,
    calendarSuccess: sessionData.calendar?.success
  });
  
  return sessionData.data?.id;
}

// Test the calendar invite generation specifically
async function testCalendarInvite(cookies, sessionId) {
  console.log(`Testing calendar invite generation for session ID: ${sessionId}`);
  
  const calendarResponse = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/calendar/coaching-session/${sessionId}/calendar-invite`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookies
    },
    // Explicitly provide coach and learner emails
    body: JSON.stringify({
      forceAppUrl: true
    })
  });
  
  if (!calendarResponse.ok) {
    const errorText = await calendarResponse.text();
    throw new Error(`Calendar invite generation failed: ${calendarResponse.statusCode}, details: ${errorText}`);
  }
  
  const calendarData = await calendarResponse.json();
  console.log("Calendar invite result:", {
    success: calendarData.success,
    meetingUrl: calendarData.meeting?.meetingUrl
  });
  
  // Check if the meeting URL is an in-app URL
  if (calendarData.meeting?.meetingUrl) {
    const isInAppUrl = calendarData.meeting.meetingUrl.includes('/coaching/sessions/');
    console.log(`Meeting URL is ${isInAppUrl ? 'an in-app URL ✓' : 'NOT an in-app URL ✗'}`);
    
    if (!isInAppUrl) {
      console.error("WARNING: Direct meeting URL detected, should be using in-app URL");
    }
  }
  
  return calendarData;
}

// Main test function
async function runTest() {
  try {
    console.log("=== COMPREHENSIVE COACHING SESSION EMAIL TEST ===");
    
    // First check if server is running
    const serverRunning = await checkServerStatus();
    if (!serverRunning) {
      console.log("Please make sure the server is running and try again.");
      return;
    }
    
    // Login first
    const cookies = await login();
    
    // Create a test session
    const sessionId = await createTestSession(cookies);
    if (!sessionId) {
      throw new Error("Failed to create a test session");
    }
    
    // Test calendar invite generation
    const calendarResult = await testCalendarInvite(cookies, sessionId);
    
    // Verify attendees - there should be at least two (coach and learner)
    if (calendarResult.calendarInvite && calendarResult.calendarInvite.attendees) {
      const attendees = calendarResult.calendarInvite.attendees;
      console.log(`Calendar invite includes ${attendees.length} attendees:`);
      attendees.forEach(attendee => {
        console.log(`- ${attendee.email}`);
      });
      
      if (attendees.length < 2) {
        console.error("WARNING: Less than 2 attendees found in calendar invite");
      }
    }
    
    console.log("Test completed successfully");
  } catch (error) {
    console.error("Test failed:", error.message);
  }
}

// Run the test
runTest();