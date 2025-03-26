/**
 * Script to test the assessment reminder functionality
 */
import { createEmailTransporter, sendAssessmentReminder } from './server/utils/email.js';

async function testReminder() {
  try {
    console.log('Testing email reminder functionality...');
    
    // Test if email transporter can be created
    const transporter = createEmailTransporter();
    if (!transporter) {
      console.error('Failed to create email transporter. Check SMTP configuration.');
      return;
    }
    
    // Test email connection
    try {
      await transporter.verify();
      console.log('SMTP connection verified successfully.');
    } catch (error) {
      console.error('SMTP connection failed:', error);
      return;
    }
    
    // Test reminder email
    const testResult = await sendAssessmentReminder(
      'Test User',
      'test@example.com',
      '360° Leadership Assessment',
      'John Smith',
      'https://example.com/respond/test-token-123'
    );
    
    console.log('Reminder email test result:', testResult);
    
    if (testResult.success) {
      console.log('✅ Reminder email sent successfully.');
    } else {
      console.error('❌ Failed to send reminder email:', testResult.message);
    }
  } catch (error) {
    console.error('Error in test:', error);
  }
}

// Run the test
testReminder();