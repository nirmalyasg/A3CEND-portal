/**
 * Test script for the welcome email functionality
 * This directly tests the sendWelcomeEmail function from server/utils/email.ts
 */

import { sendWelcomeEmail } from './server/utils/email';
import dotenv from 'dotenv';

dotenv.config();

async function testWelcomeEmail() {
  console.log('Testing welcome email functionality...');
  
  // Test data for a learner
  const testLearner = {
    email: 'nirmalya.sengupta@a3cend.com', // Using the original SMTP_USER as test receiver
    userData: {
      username: 'testuser',
      displayName: 'Test User',
      userType: 'learner'
    }
  };
  
  // Test data for a coach
  const testCoach = {
    email: 'nirmalya.sengupta@a3cend.com', // Using the original SMTP_USER as test receiver 
    userData: {
      username: 'testcoach',
      displayName: 'Test Coach',
      userType: 'coach'
    }
  };
  
  try {
    console.log('Sending welcome email for test learner...');
    const learnerResult = await sendWelcomeEmail(
      testLearner.email,
      testLearner.userData
    );
    console.log('Learner welcome email sent:', learnerResult);
    
    // Wait a moment before sending the next email
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('Sending welcome email for test coach...');
    const coachResult = await sendWelcomeEmail(
      testCoach.email,
      testCoach.userData
    );
    console.log('Coach welcome email sent:', coachResult);
    
    console.log('\nEmails sent successfully. Check your inbox!');
  } catch (error) {
    console.error('Error sending test emails:', error);
  }
}

testWelcomeEmail().catch(console.error);