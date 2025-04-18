/**
 * Simple test client to access the test endpoints.
 * This script will:
 * 1. Login to the admin account
 * 2. Get an authenticated cookie
 * 3. Call the test endpoint to verify SendGrid calendar invite functionality
 * 
 * Run with: node test-api-client.js
 */

import fetch from 'node-fetch';
import tough from 'tough-cookie';
import { promisify } from 'util';
import fs from 'fs';

// Constants
const BASE_URL = 'http://localhost:5000';
const LOGIN_URL = `${BASE_URL}/api/auth/login`;
const TEST_ENDPOINT = `${BASE_URL}/api/test/calendar-notifications`;

// Read login credentials
const login = async () => {
  console.log('Logging in as admin...');
  
  const loginResponse = await fetch(LOGIN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      username: 'admin',
      password: 'admin'
    })
  });
  
  if (!loginResponse.ok) {
    const errorText = await loginResponse.text();
    throw new Error(`Login failed with status ${loginResponse.status}: ${errorText}`);
  }
  
  const cookies = loginResponse.headers.get('set-cookie');
  console.log('Login successful');
  return cookies;
};

// Call the test endpoint
const testCalendarNotifications = async (cookie) => {
  console.log('Testing calendar notifications...');
  
  const testResponse = await fetch(TEST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookie
    }
  });
  
  const result = await testResponse.json();
  
  return {
    status: testResponse.status,
    result
  };
};

// Main function
const main = async () => {
  try {
    console.log('Starting test client...');
    
    // Step 1: Login
    const cookie = await login();
    
    // Step 2: Test calendar notifications
    console.log('\nTesting SendGrid calendar notifications...');
    const { status, result } = await testCalendarNotifications(cookie);
    
    console.log(`\nTest completed with status: ${status}`);
    console.log(JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('\n✅ Calendar notification test PASSED');
      console.log(`Invite sent: ${result.details?.inviteResult?.success}`);
      console.log(`Cancellation sent: ${result.details?.cancellationResult?.success}`);
    } else {
      console.log('\n❌ Calendar notification test FAILED');
      console.log(`Error: ${result.message}`);
    }
    
  } catch (error) {
    console.error('Error running tests:', error);
    process.exit(1);
  }
};

// Run the test
main();