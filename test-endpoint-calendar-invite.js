/**
 * Test script for testing the coaching session calendar invite endpoint directly
 * This script will:
 * 1. Get a valid coaching session ID from the API
 * 2. Send a calendar invite for that session
 * 3. Cancel the calendar invite for that session
 */

import fetch from 'node-fetch';

// Configuration
const BASE_URL = 'https://Learning-Management-System.alanwells.repl.co';
const EMAIL = 'admin@a3cend.com';  // Adjust to match your system user
const PASSWORD = 'admin@123';  // Adjust to match your system password

async function runTest() {
  try {
    console.log('Starting calendar endpoint test...');
    
    // Step 1: Login to get a session cookie
    console.log('Step 1: Logging in...');
    const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: EMAIL,
        password: PASSWORD,
      }),
      redirect: 'manual',
    });
    
    if (!loginResponse.ok) {
      throw new Error(`Login failed: ${loginResponse.status} ${loginResponse.statusText}`);
    }
    
    // Get the session cookie
    const setCookieHeader = loginResponse.headers.get('set-cookie');
    if (!setCookieHeader) {
      throw new Error('No session cookie received');
    }
    
    const cookies = setCookieHeader;
    console.log(`Logged in successfully and got cookies: ${cookies}`);
    
    // Step 2: Get a list of coaching sessions
    console.log('Step 2: Getting coaching sessions...');
    const sessionResponse = await fetch(`${BASE_URL}/api/coaching-sessions`, {
      headers: {
        Cookie: cookies,
      },
    });
    
    if (!sessionResponse.ok) {
      throw new Error(`Could not fetch coaching sessions: ${sessionResponse.status} ${sessionResponse.statusText}`);
    }
    
    const sessions = await sessionResponse.json();
    console.log(`Found ${sessions.data.length} coaching sessions`);
    
    if (!sessions.data.length) {
      throw new Error('No coaching sessions found');
    }
    
    // Use the first active coaching session we find
    const session = sessions.data.find(s => s.status === 'scheduled');
    if (!session) {
      throw new Error('No scheduled coaching session found');
    }
    
    console.log(`Using coaching session ID: ${session.id}, status: ${session.status}`);
    
    // Step 3: Send a calendar invite
    console.log('Step 3: Sending calendar invite...');
    const inviteResponse = await fetch(`${BASE_URL}/api/calendar/coaching-session/${session.id}/calendar-invite`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookies,
      },
    });
    
    const inviteResult = await inviteResponse.json();
    console.log('Calendar invite response:', inviteResult);
    
    if (!inviteResult.success) {
      throw new Error(`Calendar invite failed: ${JSON.stringify(inviteResult)}`);
    }
    
    console.log('✅ Calendar invite sent successfully');
    
    // Step 4: Cancel the calendar invite
    console.log('Step 4: Cancelling calendar invite...');
    const cancelResponse = await fetch(`${BASE_URL}/api/calendar/coaching-session/${session.id}/cancel-calendar-invite`, {
      method: 'GET', // Using GET as we discovered this is the proper method
      headers: {
        Cookie: cookies,
      },
    });
    
    const cancelResult = await cancelResponse.json();
    console.log('Calendar cancellation response:', cancelResult);
    
    if (!cancelResult.success) {
      throw new Error(`Calendar cancellation failed: ${JSON.stringify(cancelResult)}`);
    }
    
    console.log('✅ Calendar invite cancelled successfully');
    
    console.log('All tests passed!');
    return true;
  } catch (error) {
    console.error('Test failed:', error);
    return false;
  }
}

runTest()
  .then(success => {
    console.log(`Test ${success ? 'succeeded' : 'failed'}`);
    process.exit(success ? 0 : 1);
  })
  .catch(err => {
    console.error('Unhandled error:', err);
    process.exit(1);
  });