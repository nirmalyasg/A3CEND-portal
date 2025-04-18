/**
 * Test script for the SendGrid email API
 * This will test both the SendGrid direct endpoint and the multi-provider endpoint
 */

import 'dotenv/config';
import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:5000';
const TEST_EMAIL = 'nirmalya@smartgenlearn.com';
const SESSION_COOKIE = 'connect.sid=s%3AK0Fdx0NcRUABicthItp6pjtkerMfFXx-.K9xXIo%2BitOIGRNYXd6Dp%2FxYKpVhf1fvr8FbKs3yTgc';

// Function to login and get session cookie
async function login() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin@123'
      })
    });
    
    if (!response.ok) {
      console.error('Login failed:', await response.text());
      return null;
    }
    
    const cookie = response.headers.get('set-cookie');
    console.log('Login successful, cookie obtained');
    return cookie;
  } catch (error) {
    console.error('Login error:', error);
    return null;
  }
}

// Function to test direct SendGrid API
async function testSendGridDirect(cookie) {
  console.log('\n=== Testing SendGrid Direct API ===');
  console.log(`Sending email to: ${TEST_EMAIL}`);
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/email/send-sendgrid`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookie || SESSION_COOKIE
      },
      body: JSON.stringify({
        email: TEST_EMAIL,
        subject: 'SendGrid Direct API Test',
        message: 'This email was sent using the direct SendGrid API endpoint, bypassing the multi-provider system.'
      })
    });
    
    const data = await response.json();
    console.log('SendGrid Direct API response:', data);
    return data.success;
  } catch (error) {
    console.error('SendGrid Direct API error:', error);
    return false;
  }
}

// Function to test multi-provider API
async function testMultiProvider(cookie) {
  console.log('\n=== Testing Multi-Provider Email API ===');
  console.log(`Sending email to: ${TEST_EMAIL}`);
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/email/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookie || SESSION_COOKIE
      },
      body: JSON.stringify({
        email: TEST_EMAIL,
        subject: 'Multi-Provider System Test',
        message: 'This email was sent using the multi-provider system, which should try SendGrid first, then fall back to Gmail and Office 365 if needed.'
      })
    });
    
    const data = await response.json();
    console.log('Multi-Provider API response:', data);
    return data.success;
  } catch (error) {
    console.error('Multi-Provider API error:', error);
    return false;
  }
}

// Main test function
async function runTests() {
  console.log('=== Testing SendGrid Email Integration ===');
  
  // Login to get session cookie
  const cookie = await login();
  const cookieToUse = cookie || SESSION_COOKIE;
  
  if (!cookieToUse) {
    console.error('No valid session cookie available. Tests may fail.');
  }
  
  // Test direct SendGrid API
  const directResult = await testSendGridDirect(cookieToUse);
  console.log(`Direct SendGrid API test: ${directResult ? 'Successful' : 'Failed'}`);
  
  // Test multi-provider API
  const multiProviderResult = await testMultiProvider(cookieToUse);
  console.log(`Multi-Provider API test: ${multiProviderResult ? 'Successful' : 'Failed'}`);
  
  console.log('\nTest Results:');
  console.log(`- Direct SendGrid API: ${directResult ? '✅ Success' : '❌ Failed'}`);
  console.log(`- Multi-Provider API: ${multiProviderResult ? '✅ Success' : '❌ Failed'}`);
}

// Run tests
runTests()
  .then(() => console.log('Tests completed'))
  .catch(error => console.error('Test error:', error));