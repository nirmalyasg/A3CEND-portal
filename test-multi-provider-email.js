/**
 * Test script for multi-provider email functionality
 * This script tests both Gmail and Microsoft as email providers with fallback
 */

require('dotenv').config();
const nodemailer = require('nodemailer');

// Multi-provider email configuration
const emailProviders = [
  // Primary provider - Gmail
  {
    name: 'Gmail',
    transport: nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS
      }
    })
  },
  // Backup provider - Microsoft
  {
    name: 'Microsoft',
    transport: nodemailer.createTransport({
      host: 'smtp.office365.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.MS_USER,
        pass: process.env.MS_PASS
      },
      tls: {
        ciphers: 'SSLv3'
      }
    })
  }
];

/**
 * Send an email using multiple providers with fallback
 * Tries each provider in order until one succeeds
 */
async function sendEmailWithFallback(mailOptions) {
  for (const provider of emailProviders) {
    try {
      console.log(`Attempting to send email via ${provider.name}...`);
      
      // Verify transporter connection
      await provider.transport.verify();
      console.log(`${provider.name} connection verified successfully`);
      
      // Send the email
      const info = await provider.transport.sendMail(mailOptions);
      console.log(`Email sent successfully via ${provider.name}`);
      console.log(`Message ID: ${info.messageId}`);
      
      // Return success information
      return {
        success: true,
        provider: provider.name,
        messageId: info.messageId
      };
    } catch (error) {
      console.error(`Failed to send via ${provider.name}:`, error.message);
      
      // If this is the last provider, we've exhausted all options
      if (provider === emailProviders[emailProviders.length - 1]) {
        console.error('All email providers failed.');
        return {
          success: false,
          error: 'All email providers failed'
        };
      }
      
      // Otherwise, continue to the next provider
      console.log(`Trying next provider...`);
    }
  }
}

/**
 * Test the multi-provider email functionality
 */
async function testMultiProviderEmail() {
  console.log('===== Testing Multi-Provider Email Functionality =====');
  
  // Check if required environment variables are present
  console.log('Checking environment variables...');
  
  if (!process.env.GMAIL_USER || !process.env.GMAIL_PASS) {
    console.error('Gmail credentials missing from environment variables');
    console.log('Required: GMAIL_USER, GMAIL_PASS');
    return;
  }
  
  if (!process.env.MS_USER || !process.env.MS_PASS) {
    console.warn('Microsoft credentials missing from environment variables');
    console.log('Recommended: MS_USER, MS_PASS for fallback provider');
  }
  
  // Get email test parameters from environment or use defaults
  const toEmail = process.env.TEST_EMAIL || 'test@example.com';
  
  // Create mail options for the test
  const mailOptions = {
    from: process.env.GMAIL_USER,
    to: toEmail,
    subject: 'Test Email with Multi-Provider Fallback',
    text: 'This is a test email sent using the multi-provider email system with fallback.',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
        <h2 style="color: #4a4a4a;">Multi-Provider Email Test</h2>
        <p>This email was sent using the multi-provider email system with fallback support.</p>
        <p>The system first tried Gmail, and if that failed, it would fall back to Microsoft.</p>
        <p>If you're seeing this email, at least one provider was successful!</p>
        <div style="margin-top: 20px; padding: 15px; background-color: #f5f5f5; border-radius: 4px;">
          <p style="margin: 0;"><strong>Test Details:</strong></p>
          <p style="margin: 5px 0 0 0;">Timestamp: ${new Date().toISOString()}</p>
          <p style="margin: 5px 0 0 0;">Environment: ${process.env.NODE_ENV || 'development'}</p>
        </div>
      </div>
    `
  };
  
  // Send the test email
  console.log(`Sending test email to ${toEmail}...`);
  const result = await sendEmailWithFallback(mailOptions);
  
  if (result.success) {
    console.log(`✅ Test email sent successfully via ${result.provider}`);
  } else {
    console.error('❌ Failed to send test email through any provider');
  }
}

// Execute the test
testMultiProviderEmail()
  .then(() => console.log('Test completed'))
  .catch(err => console.error('Test failed with error:', err));