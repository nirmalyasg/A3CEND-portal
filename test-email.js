/**
 * Test script for email sending functionality
 */
import { sendAssessmentInvitation, sendAssessmentReminder } from './server/utils/email.js';
import { getAppBaseUrl } from './server/config.js';

async function testRespondentEmails() {
  console.log('Testing assessment respondent email functionality...');
  
  // Get the actual base URL for the application
  const baseUrl = getAppBaseUrl();
  console.log('Using base URL:', baseUrl);

  // Test invitation email with real sender email
  const senderEmail = process.env.SMTP_USER;
  const testRecipientEmail = process.env.SMTP_USER; // Send to the same email for testing
  
  console.log('Using sender email:', senderEmail);
  console.log('Using test recipient email:', testRecipientEmail);

  // Test invitation email
  console.log('\nTesting invitation email:');
  try {
    const invitationResult = await sendAssessmentInvitation(
      'Test Recipient',                // respondent name
      testRecipientEmail,              // respondent email (sending to ourselves for testing)
      'manager',                       // relationship
      'Leadership Competency Assessment', // assessment title
      'Test Employee',                 // assessee name
      `${baseUrl}/respond/test-token-123`  // invitation link with correct base URL
    );

    console.log('Invitation email result:', invitationResult);
    
    if (!invitationResult.success) {
      console.error('Invitation email error details:', invitationResult.details);
    }
  } catch (error) {
    console.error('Error sending invitation email:', error);
  }

  // Test reminder email
  console.log('\nTesting reminder email:');
  try {
    const reminderResult = await sendAssessmentReminder(
      'Test Recipient',                // respondent name
      testRecipientEmail,              // respondent email (sending to ourselves for testing)
      'Leadership Competency Assessment', // assessment title
      'Test Employee',                 // assessee name
      `${baseUrl}/respond/test-token-123`  // invitation link with correct base URL
    );

    console.log('Reminder email result:', reminderResult);
    
    if (!reminderResult.success) {
      console.error('Reminder email error details:', reminderResult.details);
    }
  } catch (error) {
    console.error('Error sending reminder email:', error);
  }
}

// Run the test
testRespondentEmails().catch(console.error);