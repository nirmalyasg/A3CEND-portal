/**
 * Test script for direct testing of the email functionality with URL helpers
 * This script can safely run in a test environment without sending actual emails
 */

import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

// Load environment variables
dotenv.config();

// URL helper functions
function getBaseUrl(req) {
  console.log('Test getBaseUrl called with request:', req ? 'Request provided' : 'No request');
  
  // 1. Check if BASE_URL is explicitly configured in environment
  if (process.env.BASE_URL) {
    console.log(`Using BASE_URL from environment: ${process.env.BASE_URL}`);
    return process.env.BASE_URL;
  }
  
  // 2. Extract from request if available
  if (req && req.headers) {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    
    if (host) {
      const urlFromRequest = `${protocol}://${host}`;
      console.log(`Detected base URL from request: ${urlFromRequest}`);
      return urlFromRequest;
    }
  }
  
  // 3. For Replit deployments
  if (process.env.REPLIT_DEPLOYMENT_URL) {
    console.log(`Using REPLIT_DEPLOYMENT_URL: ${process.env.REPLIT_DEPLOYMENT_URL}`);
    return process.env.REPLIT_DEPLOYMENT_URL;
  }
  
  // 4. For custom/user-defined domains
  if (process.env.CUSTOM_DOMAIN) {
    const protocol = process.env.CUSTOM_DOMAIN.startsWith('http') ? '' : 'https://';
    const url = `${protocol}${process.env.CUSTOM_DOMAIN}`;
    console.log(`Using CUSTOM_DOMAIN: ${url}`);
    return url;
  }
  
  // 5. Fallback to localhost
  const port = process.env.PORT || 3000;
  const fallbackUrl = `http://localhost:${port}`;
  console.log(`Falling back to localhost: ${fallbackUrl}`);
  return fallbackUrl;
}

function createAppUrl(path, req) {
  const baseUrl = getBaseUrl(req);
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const normalizedBaseUrl = baseUrl.endsWith('/') 
    ? baseUrl.substring(0, baseUrl.length - 1) 
    : baseUrl;
  
  return `${normalizedBaseUrl}${normalizedPath}`;
}

function createResetPasswordUrl(username, token, req) {
  return createAppUrl(`/reset-password?username=${encodeURIComponent(username)}&token=${encodeURIComponent(token)}`, req);
}

function createLoginUrl(req) {
  return createAppUrl('/auth', req);
}

function createRespondentUrl(token, req) {
  return createAppUrl(`/respond/${encodeURIComponent(token)}`, req);
}

// Create a test account using ethereal.email
async function createTestEmailAccount() {
  console.log('Creating test email account...');
  try {
    const testAccount = await nodemailer.createTestAccount();
    console.log('Test email account created:');
    console.log(`- Email: ${testAccount.user}`);
    console.log(`- Password: ${testAccount.pass}`);
    console.log(`- SMTP Host: ${testAccount.smtp.host}`);
    console.log(`- SMTP Port: ${testAccount.smtp.port}`);
    
    return testAccount;
  } catch (error) {
    console.error('Error creating test email account:', error);
    return null;
  }
}

// Test email function - won't actually send emails but will log the configuration
async function testEmailConfiguration() {
  // Test SMTP configuration only
  console.log('\n=== Testing Email Configuration ===');
  
  // Check if SMTP settings are available in environment
  const smtpHost = process.env.SMTP_HOST || 'smtp.office365.com';
  const smtpPort = Number(process.env.SMTP_PORT) || 587;
  const smtpUser = process.env.SMTP_USER || '(not configured)';
  const smtpPass = process.env.SMTP_PASS ? '(configured)' : '(not configured)';
  
  console.log('Current SMTP Configuration:');
  console.log(`- SMTP Host: ${smtpHost}`);
  console.log(`- SMTP Port: ${smtpPort}`);
  console.log(`- SMTP User: ${smtpUser}`);
  console.log(`- SMTP Pass: ${smtpPass}`);
  
  // Create transporter without actually sending emails
  const transporter = {
    verify: async () => {
      if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.log('SMTP credentials not fully configured, but continuing for testing purposes');
      }
      console.log('Transporter verification would happen here');
      return true;
    },
    sendMail: async (options) => {
      console.log('\nEmail that would be sent:');
      console.log(`From: ${options.from}`);
      console.log(`To: ${options.to}`);
      console.log(`Subject: ${options.subject}`);
      console.log('HTML Content: (preview)');
      console.log(options.html.substring(0, 150) + '...');
      
      if (options.headers) {
        console.log('Headers:');
        Object.keys(options.headers).forEach(key => {
          console.log(`  ${key}: ${options.headers[key]}`);
        });
      }
      
      return { messageId: 'test-message-id-' + Date.now() };
    }
  };
  
  return transporter;
}

// Test sending a password reset email
async function testSendPasswordResetEmail(email, displayName, username, token, req) {
  console.log(`\n=== Testing Password Reset Email for ${email} ===`);
  
  // Get the reset link using URL helper
  const resetLink = createResetPasswordUrl(username, token, req);
  console.log(`Generated reset link: ${resetLink}`);
  
  // Create transporter for testing
  const transporter = await testEmailConfiguration();
  await transporter.verify();
  
  // Mock email template
  const template = {
    subject: 'A3CEND Learning Portal - Password Reset Request',
    html: `<div>
      <h1>Password Reset Request</h1>
      <p>Hello ${displayName},</p>
      <p>We received a request to reset your password for your A3CEND Learning Portal account. 
         To complete the reset process, please click the button below:</p>
      <a href="${resetLink}" style="display:inline-block; background-color:#4CAF50; color:white; 
         padding:10px 20px; text-decoration:none; border-radius:5px;">Reset Password</a>
      <p>If you did not request a password reset, you can safely ignore this email.</p>
      <p>The link will expire in 24 hours.</p>
      <p>Regards,<br>A3CEND Learning Portal Team</p>
    </div>`
  };
  
  // Get a "from" address that would be used
  const fromAddress = `"A3CEND Learning Portal" <${process.env.SMTP_USER || 'noreply@a3cend.com'}>`;
  
  // Test email options
  const mailOptions = {
    from: fromAddress,
    to: email,
    subject: template.subject,
    html: template.html,
    priority: 'high',
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'High',
      'Message-ID': `<test-message-${Date.now()}@a3cend.com>`,
      'X-A3CEND-Application': 'A3CEND Learning Platform',
      'X-A3CEND-Email-Type': 'Password Reset',
    }
  };
  
  // Send test email
  const result = await transporter.sendMail(mailOptions);
  console.log(`Email would have been sent with ID: ${result.messageId}`);
  
  return true;
}

// Test functions for different environments
async function runTests() {
  // Test URL helpers with different request contexts
  const localRequest = {
    headers: {
      host: 'localhost:3000',
      'x-forwarded-proto': 'http'
    }
  };
  
  const productionRequest = {
    headers: {
      host: 'a3cend.com',
      'x-forwarded-proto': 'https'
    }
  };
  
  const replitRequest = {
    headers: {
      host: 'a3cend-learning.replit.app',
      'x-forwarded-proto': 'https'
    }
  };
  
  console.log('=== Testing URL Helpers ===');
  
  console.log('Local environment:');
  console.log(`Base URL: ${getBaseUrl(localRequest)}`);
  console.log(`Reset URL: ${createResetPasswordUrl('testuser', 'token123', localRequest)}`);
  
  console.log('\nProduction environment:');
  console.log(`Base URL: ${getBaseUrl(productionRequest)}`);
  console.log(`Reset URL: ${createResetPasswordUrl('testuser', 'token123', productionRequest)}`);
  
  console.log('\nReplit environment:');
  console.log(`Base URL: ${getBaseUrl(replitRequest)}`);
  console.log(`Reset URL: ${createResetPasswordUrl('testuser', 'token123', replitRequest)}`);
  
  // Test email functionality with URL helpers
  // Creates an email account using ethereal.email for testing (doesn't actually send)
  const testAccount = await createTestEmailAccount();
  
  if (testAccount) {
    console.log('\nUsing test account for email testing');
  } else {
    console.log('\nFalling back to direct configuration testing');
  }
  
  // Test password reset email for each environment
  await testSendPasswordResetEmail(
    'test@example.com',
    'Test User',
    'testuser',
    'reset-token-123',
    localRequest
  );
  
  await testSendPasswordResetEmail(
    'test@example.com',
    'Test User',
    'testuser',
    'reset-token-123',
    productionRequest
  );
  
  await testSendPasswordResetEmail(
    'test@example.com',
    'Test User',
    'testuser',
    'reset-token-123',
    replitRequest
  );
  
  console.log('\nAll tests completed!');
}

// Execute all tests
runTests().catch(error => {
  console.error('Error in tests:', error);
});