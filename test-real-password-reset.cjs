/**
 * Script to test the real password reset API endpoint
 * This uses the actual API to trigger a password reset email
 */

const axios = require('axios');

// Email to test the password reset
const testEmail = 'academy@chryselys.com';

async function testPasswordResetRequest() {
  try {
    console.log(`Testing password reset for email: ${testEmail}`);
    
    // Call the password reset API
    const response = await axios.post('http://localhost:5000/api/request-password-reset', {
      email: testEmail
    });
    
    console.log('API Response:', response.data);
    
    if (response.data.success) {
      console.log('✅ Password reset requested successfully!');
    } else {
      console.error('❌ Password reset request failed:', response.data.message);
    }
  } catch (error) {
    console.error('Error during password reset request:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

// Run the test
testPasswordResetRequest().then(() => {
  console.log('Password reset test completed');
}).catch(err => {
  console.error('Test script error:', err);
});