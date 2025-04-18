/**
 * Test script for the updated multi-provider email service with SendGrid as primary
 * This demonstrates the fallback mechanism between SendGrid, Gmail, and Office 365
 */

require('dotenv').config();
const { MultiProviderEmail } = require('./server/utils/multi-provider-email');

// Test email address
const TO_EMAIL = 'nirmalya@smartgenlearn.com';

async function testMultiProviderEmail() {
  console.log('=== Updated Multi-Provider Email Test ===');
  console.log(`Testing with recipient: ${TO_EMAIL}`);
  
  console.log('Email Configuration:');
  console.log(`SendGrid API Key: ${process.env.SENDGRID_API_KEY ? 'Configured' : 'Not configured'}`);
  console.log(`Gmail User: ${process.env.GMAIL_USER || 'Not configured'}`);
  console.log(`Gmail App Password: ${process.env.GMAIL_APP_PASSWORD ? 'Configured' : 'Not configured'}`);
  console.log(`Office 365 Host: ${process.env.SMTP_HOST || 'smtp.office365.com'}`);
  console.log(`Office 365 User: ${process.env.SMTP_USER || 'Not configured'}`);
  console.log(`Office 365 Password: ${process.env.SMTP_PASSWORD ? 'Configured' : 'Not configured'}`);
  
  try {
    // Create a mock request object for URL generation
    const mockRequest = {
      headers: {
        'x-forwarded-proto': 'https',
        'host': 'a3cend-learning.replit.app'
      }
    };
    
    // Test welcome email
    console.log('\nTesting welcome email with updated provider order...');
    const welcomeResult = await MultiProviderEmail.sendWelcomeEmail(
      TO_EMAIL,
      'Test User',
      'testuser',
      mockRequest
    );
    
    console.log(`Welcome email sent: ${welcomeResult ? 'SUCCESS' : 'FAILED'}`);
    
    // Test password reset email
    console.log('\nTesting password reset email with updated provider order...');
    const resetResult = await MultiProviderEmail.sendPasswordResetEmail(
      TO_EMAIL,
      'Test User',
      'testuser',
      'test-token-1234',
      mockRequest
    );
    
    console.log(`Password reset email sent: ${resetResult ? 'SUCCESS' : 'FAILED'}`);
    
  } catch (error) {
    console.error('Error during multi-provider email test:', error);
  }
}

// Run the test
testMultiProviderEmail().then(() => {
  console.log('Updated multi-provider email test completed');
}).catch(err => {
  console.error('Test script error:', err);
});