/**
 * Test script specifically for password reset email functionality
 * This sends a real password reset email using the enhanced email module
 */

const dotenv = require('dotenv');
const { sendPasswordResetEmail } = require('./server/utils/email-enhanced');

// Load environment variables
dotenv.config();

// Helper for better console output
const formatOutput = (text, color = 'white') => {
  const colors = {
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
    reset: '\x1b[0m'
  };
  return `${colors[color]}${text}${colors.reset}`;
};

// Test function for password reset email
async function testPasswordResetEmail() {
  console.log(formatOutput('=== Testing Password Reset Email ===', 'cyan'));

  // Test email addresses
  const testEmails = [
    {
      email: 'srinika.titir@gmail.com',
      displayName: 'Srinika Titir',
      username: 'srinika',
      token: 'test-token-' + Date.now()
    },
    {
      email: 'academy@chryselys.com',
      displayName: 'Chryselys Academy',
      username: 'academy',
      token: 'test-token-' + Date.now()
    }
  ];

  // Log environment details
  console.log('Environment details:');
  console.log(`- SMTP Host: ${process.env.SMTP_HOST || 'Not set'}`);
  console.log(`- SMTP User: ${process.env.SMTP_USER || 'Not set'}`);
  console.log(`- BASE_URL: ${process.env.BASE_URL || 'Not set'}`);
  console.log('');

  // Send test emails
  for (const test of testEmails) {
    try {
      console.log(`Testing password reset email to: ${test.email}`);
      const result = await sendPasswordResetEmail(
        test.email,
        test.displayName,
        test.username,
        test.token
      );

      if (result) {
        console.log(formatOutput(`✅ Password reset email successfully sent to ${test.email}`, 'green'));
        console.log(`   Username: ${test.username}`);
        console.log(`   Token: ${test.token.substring(0, 8)}...`);
        console.log('');
      } else {
        console.log(formatOutput(`❌ Failed to send password reset email to ${test.email}`, 'red'));
      }

      // Add delay between sends
      if (testEmails.indexOf(test) < testEmails.length - 1) {
        console.log('Waiting 5 seconds before sending next email...');
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    } catch (error) {
      console.error(formatOutput(`❌ Error sending to ${test.email}:`, 'red'), error);
    }
  }

  console.log(formatOutput('=== Password reset email test completed ===', 'cyan'));
}

// Run the test
testPasswordResetEmail().catch(console.error);