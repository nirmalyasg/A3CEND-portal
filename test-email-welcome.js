/**
 * Test script for welcome email functionality
 * This script uses ES modules
 */

import { sendWelcomeEmail } from './server/utils/email.ts';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Check for email environment variables
console.log('Email environment check:');
console.log('- EMAIL_HOST:', process.env.EMAIL_HOST ? 'Set' : 'Not set');
console.log('- EMAIL_PORT:', process.env.EMAIL_PORT ? 'Set' : 'Not set');
console.log('- EMAIL_USER:', process.env.EMAIL_USER ? 'Set' : 'Not set');
console.log('- EMAIL_PASSWORD:', process.env.EMAIL_PASSWORD ? 'Set (hidden)' : 'Not set');
console.log('- BASE_URL:', process.env.BASE_URL ? 'Set' : 'Not set');

async function testWelcomeEmail() {
  try {
    console.log('Testing welcome email functionality...');
    
    // Test welcome email for a learner
    const learnerResult = await sendWelcomeEmail(
      'test-learner@example.com',
      {
        username: 'test-learner',
        displayName: 'Test Learner',
        userType: 'learner'
      }
    );
    console.log('Learner welcome email result:', learnerResult);
    
    // Test welcome email for a coach
    const coachResult = await sendWelcomeEmail(
      'test-coach@example.com',
      {
        username: 'test-coach',
        displayName: 'Test Coach',
        userType: 'coach'
      }
    );
    console.log('Coach welcome email result:', coachResult);
    
    console.log('Email tests completed!');
  } catch (error) {
    console.error('Error testing welcome email:', error);
  }
}

testWelcomeEmail();