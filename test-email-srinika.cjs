/**
 * Test script to send a password reset email to srinika.titir@gmail.com
 * This uses the new multi-provider email service with fallback mechanism
 */

const { MultiProviderEmail } = require('./server/utils/multi-provider-email');

// Test email address for Srinika
const TEST_EMAIL = 'srinika.titir@gmail.com';

async function testEmailFunctionality() {
  console.log('Starting email test for Srinika...');
  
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
      'Srinika Titir',
      'srinika',
      'test-token-srinika-1234',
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