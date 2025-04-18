/**
 * Test script to send an actual email using the multi-provider configuration
 * This will make a direct API call to the server endpoint for sending a test email
 */

import 'dotenv/config';
import fetch from 'node-fetch';

// The email to send the test message to
const TEST_EMAIL = 'nirmalya@smartgenlearn.com';

// Test function to send an email using the server's API
async function testSendActualEmail() {
  console.log('=== Testing Email Sending with Provider Configuration ===');
  console.log(`Sending test email to: ${TEST_EMAIL}`);
  
  try {
    // First, log in to get a session
    console.log('\nLogging in to get session...');
    const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123',
      }),
    });
    
    if (!loginResponse.ok) {
      console.error(`Login failed: ${loginResponse.status} ${loginResponse.statusText}`);
      return;
    }
    
    // Get cookies from the response
    const cookies = loginResponse.headers.get('set-cookie');
    
    // Now send a test email
    console.log('\nSending test email...');
    const emailResponse = await fetch('http://localhost:5000/api/test/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookies,
      },
      body: JSON.stringify({
        email: TEST_EMAIL,
        subject: 'Email Provider Order Test',
        message: 'This test email confirms Gmail is now the primary provider and Office 365 is the fallback.'
      }),
    });
    
    if (!emailResponse.ok) {
      console.error(`Email sending failed: ${emailResponse.status} ${emailResponse.statusText}`);
      const errorText = await emailResponse.text();
      console.error(`Error details: ${errorText}`);
      return;
    }
    
    const result = await emailResponse.json();
    console.log('\nEmail sending result:');
    console.log(JSON.stringify(result, null, 2));
    
    // If we get here, the email was sent successfully
    console.log('\n✓ Test email sent successfully via the configured providers');
    console.log('✓ Gmail should have been used as the primary provider');
    
  } catch (error) {
    console.error('Error during email test:', error);
  }
}

// Run the test
testSendActualEmail().catch(console.error);