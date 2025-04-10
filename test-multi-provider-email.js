/**
 * Test script for the multi-provider email service
 * This demonstrates the fallback mechanism between Office 365 and Gmail
 */

// Use require for CommonJS modules
const { MultiProviderEmail } = require('./server/utils/multi-provider-email');

// Test email addresses
const TO_EMAIL = 'srinika.titir@gmail.com'; // Replace with the email you want to test

async function testMultiProviderEmail() {
  console.log('Starting multi-provider email test...');
  console.log(`Testing with recipient: ${TO_EMAIL}`);
  
  console.log('SMTP Configuration:');
  console.log(`Office 365 Host: ${process.env.SMTP_HOST || 'smtp.office365.com'}`);
  console.log(`Office 365 User: ${process.env.SMTP_USER || 'Not configured'}`);
  console.log(`Office 365 Password: ${process.env.SMTP_PASSWORD ? 'Configured' : 'Not configured'}`);
  console.log(`Gmail User: ${process.env.GMAIL_USER || 'Not configured'}`);
  console.log(`Gmail App Password: ${process.env.GMAIL_APP_PASSWORD ? 'Configured' : 'Not configured'}`);
  
  try {
    // Create a mock request object for URL generation
    const mockRequest = {
      headers: {
        'x-forwarded-proto': 'https',
        'host': 'a3cend-learning.replit.app'
      }
    };
    
    // Test password reset email
    console.log('\nTesting password reset email...');
    const resetResult = await MultiProviderEmail.sendPasswordResetEmail(
      TO_EMAIL,
      'Test User',
      'testuser',
      'test-token-1234',
      mockRequest
    );
    
    console.log(`Password reset email sent: ${resetResult ? 'SUCCESS' : 'FAILED'}`);
    
    // Test welcome email
    console.log('\nTesting welcome email...');
    const welcomeResult = await MultiProviderEmail.sendWelcomeEmail(
      TO_EMAIL,
      'Test User',
      'testuser',
      mockRequest
    );
    
    console.log(`Welcome email sent: ${welcomeResult ? 'SUCCESS' : 'FAILED'}`);
    
    // Test registration email
    console.log('\nTesting registration email...');
    const registrationResult = await MultiProviderEmail.sendRegistrationEmail(
      TO_EMAIL,
      'Test User',
      'testuser',
      'test-token-5678',
      mockRequest
    );
    
    console.log(`Registration email sent: ${registrationResult ? 'SUCCESS' : 'FAILED'}`);
    
    // Test respondent email
    console.log('\nTesting respondent email...');
    const respondentResult = await MultiProviderEmail.sendRespondentEmail(
      TO_EMAIL,
      'Test 360 Assessment Request',
      'https://a3cend-learning.replit.app/respond/test-token-9876'
    );
    
    console.log(`Respondent email sent: ${respondentResult ? 'SUCCESS' : 'FAILED'}`);
    
  } catch (error) {
    console.error('Error during multi-provider email test:', error);
  }
}

// Run the test
testMultiProviderEmail().then(() => {
  console.log('Multi-provider email test completed');
}).catch(err => {
  console.error('Test script error:', err);
});