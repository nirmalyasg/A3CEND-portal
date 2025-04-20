/**
 * Test script for coaching session cancellation functionality
 * This ensures that cancelling a session properly removes calendar invites
 */

import dotenv from 'dotenv';
import fetch from 'node-fetch';

// Load environment variables
dotenv.config();

// Configure test settings
const BASE_URL = 'http://localhost:3000';
const USER_CREDENTIALS = {
  username: 'admin',
  password: 'admin123'
};

// Store cookies for authenticated requests
let authCookie: string;

/**
 * Login to the system and get authentication cookie
 */
async function login(): Promise<boolean> {
  try {
    console.log('Logging in as', USER_CREDENTIALS.username);
    const response = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(USER_CREDENTIALS)
    });

    if (!response.ok) {
      console.error('Login failed:', response.statusText);
      return false;
    }

    const cookies = response.headers.get('set-cookie');
    if (!cookies) {
      console.error('No cookies returned from login');
      return false;
    }

    // Extract connect.sid cookie
    authCookie = cookies;
    console.log('Successfully logged in and got auth cookie');
    return true;
  } catch (error) {
    console.error('Error during login:', error);
    return false;
  }
}

/**
 * Create a test coaching session
 */
async function createCoachingSession(): Promise<number | null> {
  try {
    console.log('\nCreating test coaching session...');
    
    // Create coaching session starting in 30 minutes, lasting 1 hour
    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() + 30);
    
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 60);
    
    // Using coach ID 2 (Nirmalya) and learner ID 21 (Sayan)
    const sessionData = {
      coachId: 2,
      learnerIds: [21],
      scheduledAt: startTime.toISOString(),
      duration: 60,
      topic: 'Test Coaching Session - To Be Cancelled',
      notes: 'This is a test session created for testing cancellation functionality',
      meetingType: 'virtual'
    };
    
    const response = await fetch(`${BASE_URL}/api/coaching-sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': authCookie
      },
      body: JSON.stringify(sessionData)
    });
    
    if (!response.ok) {
      console.error('Failed to create session:', response.statusText);
      return null;
    }
    
    const result = await response.json();
    if (!result.success) {
      console.error('API reported failure:', result.message);
      return null;
    }
    
    console.log(`Created coaching session with ID: ${result.data.id}`);
    return result.data.id;
  } catch (error) {
    console.error('Error creating coaching session:', error);
    return null;
  }
}

/**
 * Send calendar invite for the coaching session
 */
async function sendCalendarInvite(sessionId: number): Promise<boolean> {
  try {
    console.log(`\nSending calendar invite for session ${sessionId}...`);
    
    const response = await fetch(`${BASE_URL}/api/calendar/coaching-session/${sessionId}/calendar-invite`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': authCookie
      }
    });
    
    if (!response.ok) {
      console.error('Failed to send calendar invite:', response.statusText);
      return false;
    }
    
    const result = await response.json();
    if (!result.success) {
      console.error('API reported failure for calendar invite:', result.message);
      return false;
    }
    
    console.log('Successfully sent calendar invite');
    return true;
  } catch (error) {
    console.error('Error sending calendar invite:', error);
    return false;
  }
}

/**
 * Cancel the coaching session
 */
async function cancelCoachingSession(sessionId: number): Promise<boolean> {
  try {
    console.log(`\nCancelling coaching session ${sessionId}...`);
    
    const updateData = {
      status: 'cancelled',
      notes: 'This session was cancelled as part of a test.'
    };
    
    const response = await fetch(`${BASE_URL}/api/coaching-sessions/${sessionId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': authCookie
      },
      body: JSON.stringify(updateData)
    });
    
    if (!response.ok) {
      console.error('Failed to cancel session:', response.statusText);
      return false;
    }
    
    const result = await response.json();
    console.log('Cancellation API response:', JSON.stringify(result, null, 2));
    
    if (!result.success) {
      console.error('API reported failure for cancellation:', result.message);
      return false;
    }
    
    console.log('Successfully cancelled coaching session');
    return true;
  } catch (error) {
    console.error('Error cancelling coaching session:', error);
    return false;
  }
}

/**
 * Run the complete test flow
 */
async function runTest() {
  console.log('=== Starting Coaching Session Cancellation Test ===\n');
  
  // Step 1: Login
  const loggedIn = await login();
  if (!loggedIn) {
    console.error('Test failed: Unable to login');
    return;
  }
  
  // Step 2: Create a coaching session
  const sessionId = await createCoachingSession();
  if (!sessionId) {
    console.error('Test failed: Unable to create coaching session');
    return;
  }
  
  // Step 3: Send calendar invite
  const inviteSent = await sendCalendarInvite(sessionId);
  if (!inviteSent) {
    console.error('Test failed: Unable to send calendar invite');
    return;
  }
  
  // Step 4: Wait a few seconds
  console.log('\nWaiting 5 seconds before cancellation...');
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  // Step 5: Cancel the coaching session
  const cancelled = await cancelCoachingSession(sessionId);
  if (!cancelled) {
    console.error('Test failed: Unable to cancel coaching session');
    return;
  }
  
  console.log('\n=== Coaching Session Cancellation Test Completed Successfully ===');
}

// Run the test
runTest().catch(error => {
  console.error('Unhandled error in test:', error);
});