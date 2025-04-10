/**
 * Test script to send a password reset email to academy@chryselys.com
 * This uses the new multi-provider email service with fallback mechanism
 */

const { MultiProviderEmail } = require('./server/utils/multi-provider-email');

// Test email address for Chryselys Academy
const TEST_EMAIL = 'academy@chryselys.com';

async function testEmailFunctionality() {
  console.log('Starting email test for Chryselys Academy...');
  
  // Create a mock request object for URL generation
  const mockRequest = {
    headers: {
      'x-forwarded-proto': 'https',
      'host': 'a3cend-learning.replit.app'
    }
  };
  
  try {
    // Send a password reset email
    console.log(`Sending password reset email to ${TEST_EMAIL}...`);
    const result = await MultiProviderEmail.sendPasswordResetEmail(
      TEST_EMAIL,
      'Chryselys Academy',
      'academy',
      'test-token-chryselys-1234',
      mockRequest
    );
    
    if (result) {
      console.log('✅ Password reset email sent successfully!');
    } else {
      console.error('❌ Failed to send password reset email');
    }
  } catch (error) {
    console.error('Error during email test:', error);
  }
}

// Run the test
testEmailFunctionality().then(() => {
  console.log('Email test completed');
}).catch(err => {
  console.error('Test script error:', err);
});