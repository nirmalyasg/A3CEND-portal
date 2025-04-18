/**
 * Test script to simulate a call to the coaching session calendar invite API
 * This will help us verify that the coach email inclusion works end-to-end
 */

// Use built-in https module instead of fetch
const https = require('https');
const http = require('http');
const querystring = require('querystring');

// Helper function to make HTTP requests without external dependencies
function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const protocol = options.protocol === 'https:' ? https : http;
    
    const req = protocol.request(options, (res) => {
      let responseBody = '';
      
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsedBody = responseBody ? JSON.parse(responseBody) : {};
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            headers: res.headers,
            json: () => Promise.resolve(parsedBody),
            text: () => Promise.resolve(responseBody)
          });
        } catch (error) {
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            headers: res.headers,
            json: () => Promise.reject(new Error('Invalid JSON')),
            text: () => Promise.resolve(responseBody)
          });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    
    req.end();
  });
}

async function testCoachingCalendarAPI() {
  console.log("=== TESTING COACHING SESSION CALENDAR INVITE API ===");
  
  try {
    // First login to get an authenticated session
    console.log("Logging in as admin user...");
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
      throw new Error(`Login failed with status: ${loginResponse.status}`);
    }
    
    const loginData = await loginResponse.json();
    console.log("Login successful:", loginData.success);
    
    // Get the cookies from the login response
    const cookies = loginResponse.headers['set-cookie'];
    
    // Use a real session ID from the database for testing
    const sessionId = 1; // Adjust this to a valid coaching session ID in your database
    
    console.log(`Testing calendar invite creation for coaching session ID: ${sessionId}`);
    
    // Make a request to create a calendar invite
    const calendarResponse = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: `/api/calendar/coaching-session/${sessionId}/calendar-invite`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookies
      }
    });
    
    if (!calendarResponse.ok) {
      const errorText = await calendarResponse.text();
      throw new Error(`Calendar invite creation failed with status: ${calendarResponse.status}, details: ${errorText}`);
    }
    
    const calendarData = await calendarResponse.json();
    console.log("Calendar invite creation result:", {
      success: calendarData.success,
      meetingUrl: calendarData.meeting?.meetingUrl,
      calendarInvite: calendarData.calendarInvite
    });
    
    console.log("Test completed successfully");
  } catch (error) {
    console.error("Test failed:", error.message);
  }
}

// Run the test
testCoachingCalendarAPI().catch(err => {
  console.error("Unhandled error in test:", err);
});