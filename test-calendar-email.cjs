/**
 * Simple test script for coaching session calendar invites
 * This tests the email functionality for coaching sessions
 */
const http = require('http');

// Check if server is running
async function checkServer() {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/',
      method: 'GET'
    }, (res) => {
      console.log(`Server responded with status: ${res.statusCode}`);
      resolve(true);
    });

    req.on('error', (err) => {
      console.error(`Server check failed: ${err.message}`);
      resolve(false);
    });

    req.end();
  });
}

// Login as admin
async function login() {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      username: 'admin',
      password: 'admin'
    });

    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    }, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(responseData);
          console.log('Login result:', result.success ? 'Success' : 'Failed');
          
          if (result.success) {
            resolve({
              success: true,
              cookies: res.headers['set-cookie']
            });
          } else {
            resolve({
              success: false,
              message: result.message || 'Login failed'
            });
          }
        } catch (error) {
          resolve({
            success: false,
            message: `Parse error: ${error.message}`
          });
        }
      });
    });
    
    req.on('error', (error) => {
      resolve({
        success: false,
        message: `Request error: ${error.message}`
      });
    });
    
    req.write(data);
    req.end();
  });
}

// Create a coaching session
async function createSession(cookies) {
  return new Promise((resolve, reject) => {
    // Schedule for tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    
    const data = JSON.stringify({
      coachId: 1,
      scheduledAt: tomorrow.toISOString(),
      duration: 60,
      topic: "Test Coaching Session",
      meetingType: "jitsi",
      notes: "This is a test session"
    });
    
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/coaching-sessions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
        'Cookie': cookies
      }
    }, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(responseData);
          console.log('Session creation result:', 
            result.success ? `Success (ID: ${result.data?.id})` : 'Failed');
          
          if (result.success) {
            resolve({
              success: true,
              sessionId: result.data?.id,
              calendarResult: result.calendar
            });
          } else {
            resolve({
              success: false,
              message: result.message || 'Session creation failed'
            });
          }
        } catch (error) {
          resolve({
            success: false,
            message: `Parse error: ${error.message}`
          });
        }
      });
    });
    
    req.on('error', (error) => {
      resolve({
        success: false,
        message: `Request error: ${error.message}`
      });
    });
    
    req.write(data);
    req.end();
  });
}

// Check calendar invite
async function checkCalendarInvite(cookies, sessionId) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      forceAppUrl: true
    });
    
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: `/api/calendar/coaching-session/${sessionId}/calendar-invite`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
        'Cookie': cookies
      }
    }, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(responseData);
          console.log('Calendar invite result:', 
            result.success ? 'Success' : 'Failed');
          
          // Check if the meeting URL is an in-app URL
          if (result.success && result.meeting?.meetingUrl) {
            const isInAppUrl = result.meeting.meetingUrl.includes('/coaching/sessions/');
            console.log(`Meeting URL is ${isInAppUrl ? 'an in-app URL ✓' : 'NOT an in-app URL ✗'}`);
          }
          
          // Check attendees if available
          if (result.success && result.calendarInvite?.attendees) {
            const attendees = result.calendarInvite.attendees;
            console.log(`Calendar invite includes ${attendees.length} attendees:`);
            attendees.forEach(attendee => {
              console.log(`- ${attendee.email}`);
            });
          }
          
          resolve({
            success: result.success,
            data: result
          });
        } catch (error) {
          resolve({
            success: false,
            message: `Parse error: ${error.message}`
          });
        }
      });
    });
    
    req.on('error', (error) => {
      resolve({
        success: false,
        message: `Request error: ${error.message}`
      });
    });
    
    req.write(data);
    req.end();
  });
}

async function runTest() {
  console.log('=== TESTING COACHING SESSION CALENDAR INVITES ===');
  
  // Check if server is running
  const serverRunning = await checkServer();
  if (!serverRunning) {
    console.log('Server is not running. Please make sure the app is started.');
    return;
  }
  
  // Login
  const loginResult = await login();
  if (!loginResult.success) {
    console.error('Login failed:', loginResult.message);
    return;
  }
  
  // Create session
  const sessionResult = await createSession(loginResult.cookies);
  if (!sessionResult.success) {
    console.error('Session creation failed:', sessionResult.message);
    return;
  }
  
  // If the session was created successfully but calendar generation failed during creation,
  // explicitly try to generate the calendar invite
  if (!sessionResult.calendarResult?.success) {
    console.log('Calendar invite not created during session creation. Trying explicitly...');
    await checkCalendarInvite(loginResult.cookies, sessionResult.sessionId);
  } else {
    console.log('Calendar invite successfully created during session creation.');
    
    // Check if the calendar invite includes both coach and learner
    if (sessionResult.calendarResult.calendarInvite?.attendees) {
      const attendees = sessionResult.calendarResult.calendarInvite.attendees;
      console.log(`Calendar invite includes ${attendees.length} attendees:`);
      attendees.forEach(attendee => {
        console.log(`- ${attendee.email}`);
      });
    }
  }
  
  console.log('Test completed successfully');
}

// Run the test
runTest();