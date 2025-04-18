/**
 * Test script for SendGrid email implementation
 * This verifies that our new SendGrid configuration works correctly
 */

import 'dotenv/config';
import { sendEmail } from './server/utils/sendgrid.js';

// Test recipient email - change this to a valid test email
const TEST_EMAIL = 'nirmalya@smartgenlearn.com';

async function testSendGridEmail() {
  console.log('=== SendGrid Email Test ===');
  console.log(`SendGrid API Key configured: ${process.env.SENDGRID_API_KEY ? 'Yes' : 'No'}`);
  
  if (!process.env.SENDGRID_API_KEY) {
    console.error('Error: SENDGRID_API_KEY is not set. Cannot continue with test.');
    return;
  }

  console.log(`Sending test email to: ${TEST_EMAIL}`);
  
  try {
    const result = await sendEmail({
      to: TEST_EMAIL,
      from: {
        name: 'A3CEND Learning Portal',
        address: 'noreply@a3cend.com'
      },
      subject: 'SendGrid Integration Test',
      text: 'This is a test email sent via SendGrid to verify our integration is working properly.',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
          <h2 style="color: #333;">SendGrid Integration Test</h2>
          <p>This is a test email sent via SendGrid to verify our integration is working properly.</p>
          <p>If you're reading this, the SendGrid configuration is working correctly!</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 12px;">A3CEND Learning Portal</p>
          </div>
        </div>
      `,
      headers: {
        'X-Test': 'SendGrid Test',
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'High'
      }
    });
    
    if (result) {
      console.log(`✅ SendGrid test email sent successfully to ${TEST_EMAIL}`);
    } else {
      console.error(`❌ SendGrid test email failed to send to ${TEST_EMAIL}`);
    }
  } catch (error) {
    console.error('SendGrid test email error:', error);
  }
}

// Run the test
testSendGridEmail()
  .then(() => console.log('SendGrid email test completed'))
  .catch(err => console.error('Test script error:', err));