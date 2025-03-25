/**
 * Test script for email sending functionality
 */
import { sendAssessmentInvitation, sendAssessmentReminder } from './server/utils/email.js';

async function testRespondentEmails() {
  console.log('Testing assessment respondent email functionality...');

  // Test invitation email
  console.log('\nTesting invitation email:');
  try {
    const invitationResult = await sendAssessmentInvitation(
      'John Doe',                     // respondent name
      'test@example.com',            // respondent email
      'manager',                     // relationship
      'Leadership Competency Assessment', // assessment title
      'Jane Smith',                  // assessee name
      'http://localhost:3000/respond/test-token-123'  // invitation link
    );

    console.log('Invitation email result:', invitationResult);
  } catch (error) {
    console.error('Error sending invitation email:', error);
  }

  // Test reminder email
  console.log('\nTesting reminder email:');
  try {
    const reminderResult = await sendAssessmentReminder(
      'John Doe',                     // respondent name
      'test@example.com',            // respondent email 
      'Leadership Competency Assessment', // assessment title
      'Jane Smith',                  // assessee name
      'http://localhost:3000/respond/test-token-123'  // invitation link
    );

    console.log('Reminder email result:', reminderResult);
  } catch (error) {
    console.error('Error sending reminder email:', error);
  }
}

// Run the test
testRespondentEmails().catch(console.error);