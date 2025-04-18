/**
 * Direct test script for SendGrid email
 * This bypasses the multi-provider system to test SendGrid directly
 */

require('dotenv').config();
const { MailService } = require('@sendgrid/mail');

// Test recipient email
const TEST_EMAIL = 'nirmalya@smartgenlearn.com';

async function testSendGridDirect() {
  console.log('=== SendGrid Direct Email Test ===');
  console.log(`SendGrid API Key configured: ${process.env.SENDGRID_API_KEY ? 'Yes' : 'No'}`);
  
  if (!process.env.SENDGRID_API_KEY) {
    console.error('Error: SENDGRID_API_KEY is not set. Cannot continue with test.');
    return;
  }

  console.log(`Sending test email to: ${TEST_EMAIL}`);
  
  try {
    // Initialize SendGrid service
    const mailService = new MailService();
    mailService.setApiKey(process.env.SENDGRID_API_KEY);
    
    // Prepare email
    const message = {
      to: TEST_EMAIL,
      from: {
        name: 'A3CEND Learning Portal',
        email: 'noreply@a3cend.com'
      },
      subject: 'SendGrid Direct Integration Test',
      text: 'This is a direct test of SendGrid integration, bypassing the multi-provider system.',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
          <h2 style="color: #333;">SendGrid Direct Integration Test</h2>
          <p>This is a direct test of SendGrid integration, bypassing the multi-provider system.</p>
          <p>If you're reading this, the SendGrid configuration is working correctly!</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 12px;">A3CEND Learning Portal</p>
          </div>
        </div>
      `,
      headers: {
        'X-Test': 'SendGrid Direct Test',
        'X-Priority': '1'
      }
    };
    
    // Send email
    await mailService.send(message);
    console.log(`✅ SendGrid test email sent successfully to ${TEST_EMAIL}`);
  } catch (error) {
    console.error('SendGrid test email error:', error);
  }
}

// Run the test
testSendGridDirect()
  .then(() => console.log('SendGrid direct email test completed'))
  .catch(err => console.error('Test script error:', err));