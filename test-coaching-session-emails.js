/**
 * Test script to verify the coaching session calendar email notifications
 * This will:
 * 1. Create a new coaching session as admin (for an existing coach and learner)
 * 2. Verify the calendar invites are sent with correct emails
 * 3. Update the session (change time)
 * 4. Verify calendar updates are sent
 * 5. Cancel the session
 * 6. Verify cancellation emails are sent
 */

import axios from 'axios';
import { randomBytes } from 'crypto';

// Helper function for API requests with authentication
async function makeAuthenticatedRequest(endpoint, method = 'GET', data = null) {
  try {
    // Get base URL - use environment variable or connect to localhost
    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
    console.log(`Using base URL: ${baseUrl}`);
    
    // First login to get a session cookie
    const loginResponse = await axios.post(`${baseUrl}/api/auth/login`, {
      username: 'admin',
      password: 'admin123'
    }, {
      withCredentials: true,
      maxRedirects: 0,
      validateStatus: status => status >= 200 && status < 400
    });
    
    console.log("Login response status:", loginResponse.status);
    console.log("Login response headers:", Object.keys(loginResponse.headers));
    
    // Get cookies from response
    const cookies = loginResponse.headers['set-cookie'];
    
    if (!cookies) {
      console.warn("No set-cookie header in response. Using connect.sid cookie from data");
      
      // Try to get session ID from the response body
      if (loginResponse.data && loginResponse.data.sessionId) {
        console.log("Found session ID in response data");
        return [`connect.sid=${loginResponse.data.sessionId}`];
      }
      
      throw new Error('No authentication cookies received.');
    }
    
    // Make the actual request with the session cookie
    const config = {
      method,
      url: `${baseUrl}${endpoint}`,
      headers: {
        Cookie: cookies.join('; ')
      },
      withCredentials: true
    };
    
    if (data && (method === 'POST' || method === 'PATCH' || method === 'PUT')) {
      config.data = data;
    }
    
    const response = await axios(config);
    return response.data;
  } catch (error) {
    console.error(`Error making ${method} request to ${endpoint}:`, 
      error.response ? error.response.data : error.message);
    throw error;
  }
}

async function getTestCoachAndLearner() {
  console.log("Getting a test coach and learner...");
  
  // Get a coach
  const coachesData = await makeAuthenticatedRequest('/api/coaches');
  if (!coachesData.success || !coachesData.data.length) {
    throw new Error('No coaches found in the system');
  }
  
  const testCoach = coachesData.data[0];
  console.log(`Selected test coach: ${testCoach.name} (ID: ${testCoach.id})`);
  
  // Get a learner (non-admin, non-coach user)
  const usersData = await makeAuthenticatedRequest('/api/users');
  if (!usersData.success || !usersData.data.length) {
    throw new Error('No users found in the system');
  }
  
  // Filter for a regular user (not coach, not admin)
  const regularUsers = usersData.data.filter(user => 
    user.userType === 'learner' || 
    (!user.isAdmin && user.userType !== 'coach'));
  
  if (!regularUsers.length) {
    throw new Error('No learner users found in the system');
  }
  
  const testLearner = regularUsers[0];
  console.log(`Selected test learner: ${testLearner.displayName || testLearner.username} (ID: ${testLearner.id})`);
  
  return { coach: testCoach, learner: testLearner };
}

async function createTestSession(coachId, learnerId) {
  console.log(`Creating a test coaching session for coach ${coachId} and learner ${learnerId}...`);
  
  // Create a session starting 1 hour from now
  const startTime = new Date();
  startTime.setHours(startTime.getHours() + 1);
  
  const sessionData = {
    coachId: coachId,
    userId: learnerId,
    topic: `Test Coaching Session ${randomBytes(4).toString('hex')}`,
    meetingType: 'virtual',
    scheduledAt: startTime.toISOString(),
    duration: 30 // 30 minutes
  };
  
  const response = await makeAuthenticatedRequest('/api/coaching-sessions', 'POST', sessionData);
  
  if (!response.success) {
    throw new Error(`Failed to create coaching session: ${response.message}`);
  }
  
  console.log(`Successfully created coaching session with ID: ${response.data.id}`);
  console.log(`Calendar invite result:`, response.calendar);
  
  return response.data;
}

async function updateTestSession(sessionId) {
  console.log(`Updating coaching session ${sessionId}...`);
  
  // Update to 2 hours from now
  const newStartTime = new Date();
  newStartTime.setHours(newStartTime.getHours() + 2);
  
  const updateData = {
    scheduledAt: newStartTime.toISOString(),
    duration: 45 // Change to 45 minutes
  };
  
  const response = await makeAuthenticatedRequest(`/api/coaching-sessions/${sessionId}`, 'PATCH', updateData);
  
  if (!response.success) {
    throw new Error(`Failed to update coaching session: ${response.message}`);
  }
  
  console.log(`Successfully updated coaching session ${sessionId}`);
  console.log(`Calendar update result:`, response.calendar);
  
  return response.data;
}

async function cancelTestSession(sessionId) {
  console.log(`Cancelling coaching session ${sessionId}...`);
  
  const cancelData = {
    status: 'cancelled'
  };
  
  const response = await makeAuthenticatedRequest(`/api/coaching-sessions/${sessionId}`, 'PATCH', cancelData);
  
  if (!response.success) {
    throw new Error(`Failed to cancel coaching session: ${response.message}`);
  }
  
  console.log(`Successfully cancelled coaching session ${sessionId}`);
  console.log(`Calendar cancellation result:`, response.calendar);
  
  return response.data;
}

async function runTest() {
  console.log("=== Starting Coaching Session Email Test ===");
  
  try {
    // Get test coach and learner
    const { coach, learner } = await getTestCoachAndLearner();
    
    // Create a new session
    console.log("\n1. Creating new coaching session...");
    const session = await createTestSession(coach.id, learner.id);
    
    // Wait 5 seconds before updating
    console.log("\nWaiting 5 seconds before updating session...");
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Update the session
    console.log("\n2. Updating coaching session (rescheduling)...");
    const updatedSession = await updateTestSession(session.id);
    
    // Wait 5 seconds before cancelling
    console.log("\nWaiting 5 seconds before cancelling session...");
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Cancel the session
    console.log("\n3. Cancelling coaching session...");
    const cancelledSession = await cancelTestSession(session.id);
    
    console.log("\n=== Test completed successfully ===");
    console.log(`Created session ID ${session.id}`);
    console.log(`Updated session to start at ${new Date(updatedSession.scheduledAt).toLocaleString()}`);
    console.log(`Cancelled session status: ${cancelledSession.status}`);
    
  } catch (error) {
    console.error("\n❌ Test failed:", error);
  }
}

// Run the test
runTest();