/**
 * Comprehensive test script for all email functions
 * This uses CommonJS format to directly require the compiled TS functions
 */

// Use require for CommonJS modules
const dotenv = require('dotenv');
const { sendWelcomeEmail, sendRegistrationEmail, sendPasswordResetEmail } = require('./dist/server/utils/email');

// Load environment variables
dotenv.config();

async function testAllEmailFunctions() {
  console.log('Testing all email functions...');
  
  // Show configuration
  console.log('\nEmail Configuration:');
  console.log(`SMTP_HOST: ${process.env.SMTP_HOST || 'Not set'}`);
  console.log(`SMTP_PORT: ${process.env.SMTP_PORT || 'Not set'}`);
  console.log(`SMTP_USER: ${process.env.SMTP_USER || 'Not set'}`);
  console.log(`BASE_URL: ${process.env.BASE_URL || 'Not set'}`);
  
  // Mock request object with headers for URL detection
  const mockReq = {
    headers: {
      'x-forwarded-proto': 'https',
      'host': process.env.BASE_URL ? new URL(process.env.BASE_URL).host : 'localhost:3000'
    }
  };

  // Test email to send to
  const testEmail = process.env.TEST_EMAIL || process.env.SMTP_USER;
  
  if (!testEmail) {
    console.error('No test email configured. Please set TEST_EMAIL or SMTP_USER.');
    return;
  }

  try {
    // 1. Test welcome email
    console.log('\n1. Testing welcome email...');
    const welcomeResult = await sendWelcomeEmail(
      testEmail,
      {
        username: 'testuser',
        displayName: 'Test User',
        userType: 'learner'
      },
      mockReq
    );
    
    console.log(welcomeResult 
      ? '✅ Welcome email sent successfully!' 
      : '❌ Failed to send welcome email');
    
    // 2. Test registration email
    console.log('\n2. Testing registration email...');
    const registrationResult = await sendRegistrationEmail(
      testEmail,
      'Test User',
      'testuser',
      'sample-reset-token',
      mockReq
    );
    
    console.log(registrationResult 
      ? '✅ Registration email sent successfully!' 
      : '❌ Failed to send registration email');
    
    // 3. Test password reset email
    console.log('\n3. Testing password reset email...');
    const resetResult = await sendPasswordResetEmail(
      testEmail,
      'Test User',
      'testuser',
      'sample-reset-token',
      mockReq
    );
    
    console.log(resetResult 
      ? '✅ Password reset email sent successfully!' 
      : '❌ Failed to send password reset email');
    
    console.log('\nEmail function testing completed!');
  } catch (error) {
    console.error('\nError during email function tests:', error);
    if (error.stack) {
      console.error('Stack trace:', error.stack);
    }
  }
}

// Run the test
testAllEmailFunctions().catch(console.error);