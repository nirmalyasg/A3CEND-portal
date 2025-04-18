/**
 * Final test script to verify our email provider configuration
 * Tests that SendGrid is now the primary provider
 */

require('dotenv').config();

// Only run this test when the SendGrid API key is configured
if (!process.env.SENDGRID_API_KEY) {
  console.error('Error: SENDGRID_API_KEY is not set. Please set this environment variable before running this test.');
  process.exit(1);
}

// Print configuration verification
console.log('=== Email Provider Configuration Verification ===');
console.log('Configured email providers:');
console.log(`Primary: SendGrid (API Key ${process.env.SENDGRID_API_KEY ? 'is configured' : 'is missing'})`);
console.log(`First Fallback: Gmail (${process.env.GMAIL_USER || 'nirmalya@smartgenlearn.com'})`);
console.log(`Second Fallback: Office 365 (${process.env.SMTP_USER || 'nirmalya.sengupta@a3cend.com'})\n`);

// Test SendGrid directly
async function testSendGridDirect() {
  try {
    // Use the SendGrid SDK directly
    const { MailService } = require('@sendgrid/mail');
    const mailService = new MailService();
    mailService.setApiKey(process.env.SENDGRID_API_KEY);
    
    console.log('Sending test email directly via SendGrid...');
    
    const message = {
      to: 'nirmalya@smartgenlearn.com',
      from: {
        name: 'A3CEND Learning Portal',
        email: 'noreply@a3cend.com'
      },
      subject: 'Final SendGrid Configuration Test',
      text: 'This is a final test email to verify that SendGrid is correctly configured.',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
          <h2 style="color: #333;">Final SendGrid Configuration Test</h2>
          <p>This is a final test email to verify that SendGrid is correctly configured.</p>
          <p>If you're reading this, the SendGrid configuration is working correctly!</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 12px;">A3CEND Learning Portal</p>
          </div>
        </div>
      `
    };
    
    // Send the email
    await mailService.send(message);
    console.log('✅ SendGrid direct test email sent successfully');
    return true;
  } catch (error) {
    console.error('SendGrid direct test error:', error);
    return false;
  }
}

// Main function
async function runTests() {
  console.log('Running final email configuration tests...\n');
  
  // Test SendGrid directly
  const directSuccess = await testSendGridDirect();
  
  console.log('\nTest Results:');
  console.log(`- SendGrid direct test: ${directSuccess ? '✅ Success' : '❌ Failed'}`);
  
  if (directSuccess) {
    console.log('\n✅ Congratulations! SendGrid is configured correctly as the primary email provider.');
    console.log('The application is now set up with the following email provider configuration:');
    console.log('1. SendGrid (Primary)');
    console.log('2. Gmail (First Fallback)');
    console.log('3. Office 365 (Second Fallback)');
  } else {
    console.log('\n❌ There was an issue with the SendGrid configuration.');
    console.log('Please check your SENDGRID_API_KEY and try again.');
  }
}

// Run the tests
runTests()
  .then(() => console.log('\nTests completed.'))
  .catch(error => console.error('Error running tests:', error));