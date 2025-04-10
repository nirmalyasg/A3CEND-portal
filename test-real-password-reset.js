/**
 * Script to test the real password reset API endpoint
 * This uses the actual API to trigger a password reset email
 */

import dotenv from 'dotenv';
import axios from 'axios';

// Load environment variables
dotenv.config();

// Get the base URL from environment or use the Replit URL
const baseUrl = process.env.BASE_URL || 'https://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk.replit.dev';

// Define test users
const testUsers = [
  {
    email: 'srinika.titir@gmail.com', 
    username: 'srinika'
  },
  {
    email: 'academy@chryselys.com',
    username: 'chryselys'
  }
];

// Function to test the password reset request endpoint
async function testPasswordResetRequest() {
  console.log('=== Testing Password Reset Request API ===');
  console.log('Base URL:', baseUrl);
  
  for (const testUser of testUsers) {
    try {
      console.log(`\nTesting password reset request for ${testUser.email}...`);
      
      // Try by email first
      console.log(`Requesting password reset by email: ${testUser.email}`);
      const emailResponse = await axios.post(`${baseUrl}/api/request-password-reset`, {
        email: testUser.email
      });
      
      console.log('Email-based reset response:', emailResponse.data);
      
      // Wait a few seconds before trying by username
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Try by username 
      console.log(`\nRequesting password reset by username: ${testUser.username}`);
      const usernameResponse = await axios.post(`${baseUrl}/api/request-password-reset`, {
        username: testUser.username
      });
      
      console.log('Username-based reset response:', usernameResponse.data);
      
      console.log(`\n✅ Password reset request tests completed for ${testUser.email}`);
    } catch (error) {
      console.error(`❌ Error testing password reset request for ${testUser.email}:`, error.message);
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
    }
    
    // Wait a bit before testing the next user
    console.log('\nWaiting 10 seconds before testing next user...');
    await new Promise(resolve => setTimeout(resolve, 10000));
  }
}

// Run the test
testPasswordResetRequest()
  .then(() => console.log('\n===== Password reset request tests completed ====='))
  .catch(error => console.error('Error running tests:', error));