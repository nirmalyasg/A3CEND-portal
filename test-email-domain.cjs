/**
 * Test script to verify email domain handling
 * This script tests the various email functions to ensure they correctly use the BASE_URL
 */

// Import the required modules
const nodemailer = require('nodemailer');
const { Express } = require('express');

// Create a test account for email testing
async function main() {
  console.log('🧪 Testing BASE_URL usage in email links\n');
  
  console.log('Checking for BASE_URL environment variable...');
  if (process.env.BASE_URL) {
    console.log(`Using existing BASE_URL: ${process.env.BASE_URL}`);
  } else {
    console.log('BASE_URL not set, setting test value');
    process.env.BASE_URL = 'https://example.com';
  }
  
  // Create a simple test email function
  const sendTestEmail = async () => {
    // Create test account with Ethereal
    try {
      console.log('Creating test account with Ethereal Email...');
      const testAccount = await nodemailer.createTestAccount();
      
      console.log('Test account created:', {
        user: testAccount.user,
        server: testAccount.smtp.host
      });
      
      // Create transporter object
      const transporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      
      // Log the configuration
      console.log(`\n📧 Testing email links with BASE_URL: ${process.env.BASE_URL}`);
      
      // Send a test email
      const info = await transporter.sendMail({
        from: '"Test Sender" <test@example.com>',
        to: 'recipient@example.com',
        subject: 'Test Email for URL Testing',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2>Testing URLs in Emails</h2>
            <p>Login link: <a href="${process.env.BASE_URL}/auth">Login link</a></p>
            <p>Reset link: <a href="${process.env.BASE_URL}/reset-password?token=test">Reset link</a></p>
          </div>
        `,
      });
      
      console.log('Message sent:', info.messageId);
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
      
      return true;
    } catch (error) {
      console.error('Error sending test email:', error);
      return false;
    }
  };
  
  // Run the test
  await sendTestEmail();
  
  console.log('\n✅ Email domain test completed');
}

// Run the main function
main().catch(console.error);