/**
 * Multi-Provider Email Service for A3CEND Learning Portal
 * This provides fallback email capability using multiple SMTP providers
 * Primary: Microsoft 365 (Office 365)
 * Backup: Gmail SMTP
 */

import nodemailer from 'nodemailer';
import { emailTemplates } from './email-templates';
import { REPLIT_DOMAINS } from '../replit-vars';

// Configure transporters with appropriate settings
const createOffice365Transporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.office365.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // TLS
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASSWORD || '',
    },
    tls: {
      ciphers: 'SSLv3',
      rejectUnauthorized: false,
    },
    pool: true, // Use pooled connections
    maxConnections: 5, // Max pooled connections
    maxMessages: 100, // Max messages per connection
    connectionTimeout: 10000, // Timeout for connections in ms
    socketTimeout: 60000, // Timeout for socket operations in ms
    debug: true, // Enable debug logs
    logger: true // Enable logger
  });
};

const createGmailTransporter = () => {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // TLS
    auth: {
      user: process.env.GMAIL_USER || '',
      pass: process.env.GMAIL_APP_PASSWORD || '', // Use app password, not regular password
    },
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    connectionTimeout: 10000,
    socketTimeout: 60000,
    debug: true,
    logger: true
  });
};

// Create transporters
const office365Transporter = createOffice365Transporter();
const gmailTransporter = createGmailTransporter();

// Helper to construct the proper display name for emails
const getFromAddress = () => {
  const emailAddress = process.env.SMTP_USER || process.env.EMAIL_FROM || 'noreply@a3cend.com';
  return `"A3CEND Learning Portal" <${emailAddress}>`;
};

// Helper to get Gmail From Address
const getGmailFromAddress = () => {
  const emailAddress = process.env.GMAIL_USER || 'noreply@gmail.com';
  return `"A3CEND Learning Portal" <${emailAddress}>`;
};

// Helper to add anti-spam headers to all emails with enhanced Gmail/Outlook compatibility
const addAntiSpamHeaders = (emailOptions: any, emailType: string) => {
  // Get the domain part from the email address
  const fromEmail = emailOptions.from.toString();
  const domainMatch = fromEmail.match(/@([^>]+)/);
  const domain = domainMatch ? domainMatch[1] : 'a3cend.com';
  
  // Add message ID with proper domain
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 10);
  const messageId = `${randomString}-${timestamp}@${domain}`;
  
  // Enhance for Gmail recipients
  let enhancedHeaders: any = {
    'X-Priority': '1',
    'X-MSMail-Priority': 'High',
    'Importance': 'High',
    'Message-ID': `<${messageId}>`,
    'X-A3CEND-Application': 'A3CEND Learning Portal',
    'X-A3CEND-Email-Type': emailType,
    // Additional headers to improve deliverability
    'X-Mailer': 'A3CEND Learning Mailer 1.0',
    'Organization': 'A3CEND Learning',
    'List-Unsubscribe': `<mailto:unsubscribe@${domain}>`,
    'Reply-To': emailOptions.from,
    // Additional headers specifically to improve Gmail deliverability
    'Precedence': 'bulk',
    'X-Auto-Response-Suppress': 'OOF, AutoReply',
    'Auto-Submitted': 'auto-generated',
    'X-Report-Abuse': `Please report abuse to postmaster@${domain}`,
    'Feedback-ID': `${emailType}:a3cend:${randomString}:a3cend-feedback`
  };
  
  // Special case for Gmail recipients
  if (emailOptions.to && emailOptions.to.includes('gmail.com')) {
    // Gmail-specific headers
    enhancedHeaders = {
      ...enhancedHeaders,
      'X-Gmail-Precedence': 'bulk',
      'X-Gmail-Labels': 'important',
      'X-Google-Appengine-App-Id': 'a3cend-lms'
    };
  }
  
  return {
    ...emailOptions,
    priority: 'high',
    messageId: messageId,
    headers: enhancedHeaders
  };
};

// Helper function to get the base URL - exported for use in all areas of the app
export function getBaseUrl(req?: any): string {
  // If BASE_URL is explicitly set in the environment, use that
  if (process.env.BASE_URL) {
    console.log(`[Email] Using BASE_URL from environment: ${process.env.BASE_URL}`);
    return process.env.BASE_URL;
  }

  // Otherwise, try to detect it from the request
  if (req) {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers['x-forwarded-host'] || req.headers.host || req.hostname;
    
    if (host) {
      const baseUrl = `${protocol}://${host}`;
      console.log(`[Email] Detected BASE_URL from request: ${baseUrl}`);
      return baseUrl;
    }
  }

  // Fallback to Replit domain if available
  if (REPLIT_DOMAINS && REPLIT_DOMAINS.length > 0) {
    const replitDomain = REPLIT_DOMAINS[0];
    const baseUrl = `https://${replitDomain}`;
    console.log(`[Email] Using Replit domain as BASE_URL: ${baseUrl}`);
    return baseUrl;
  }

  // Last resort fallback
  console.log('[Email] Unable to determine BASE_URL, falling back to localhost');
  return 'http://localhost:3000';
}

// Test both email connections
export async function testEmailConnections(): Promise<{office365: boolean, gmail: boolean}> {
  const results = {
    office365: false,
    gmail: false
  };
  
  try {
    await office365Transporter.verify();
    console.log('[Email] Office 365 SMTP connection verified successfully');
    results.office365 = true;
  } catch (error) {
    console.error('[Email] Office 365 SMTP connection verification failed:', error);
  }
  
  try {
    await gmailTransporter.verify();
    console.log('[Email] Gmail SMTP connection verified successfully');
    results.gmail = true;
  } catch (error) {
    console.error('[Email] Gmail SMTP connection verification failed:', error);
  }
  
  return results;
}

// Multi-provider send email function with fallback
async function sendEmailWithFallback(mailOptions: any, emailType: string): Promise<boolean> {
  // Try Office 365 first
  try {
    console.log(`[Email] Attempting to send email via Office 365 to ${mailOptions.to}`);
    const info = await office365Transporter.sendMail(mailOptions);
    console.log(`[Email] Email sent successfully via Office 365 with ID: ${info.messageId}`);
    return true;
  } catch (office365Error) {
    console.error('[Email] Office 365 send failed, attempting Gmail fallback:', office365Error);
    
    // Fall back to Gmail
    try {
      // Update the from address to use Gmail
      const gmailOptions = {
        ...mailOptions,
        from: getGmailFromAddress()
      };
      
      console.log(`[Email] Attempting to send email via Gmail to ${gmailOptions.to}`);
      const info = await gmailTransporter.sendMail(gmailOptions);
      console.log(`[Email] Email sent successfully via Gmail fallback with ID: ${info.messageId}`);
      return true;
    } catch (gmailError) {
      console.error('[Email] Both Office 365 and Gmail send attempts failed:');
      console.error('[Email] Office 365 error:', office365Error);
      console.error('[Email] Gmail error:', gmailError);
      return false;
    }
  }
}

// Send a password reset email with enhanced deliverability for Gmail and other strict providers
export async function sendPasswordResetEmail(
  email: string, 
  displayName: string, 
  username: string, 
  token: string,
  req?: any
): Promise<boolean> {
  try {
    // Start with enhanced logging for debugging
    console.log(`[Email] Attempting to send password reset email to ${email} for ${username}`);
    
    // Generate reset link using the more robust base URL function
    const baseUrl = getBaseUrl(req);
    const resetLink = `${baseUrl}/reset-password?username=${username}&token=${token}`;
    
    console.log(`[Email] Using base URL: ${baseUrl} for password reset email`);
    console.log(`[Email] Generated reset link: ${resetLink}`);
    
    // Get email template
    const template = emailTemplates.passwordReset(displayName || username, resetLink);
    
    // Custom from address based on the recipient's email domain
    // This can help with deliverability for certain providers
    let fromAddress = getFromAddress();
    if (email.includes('gmail.com')) {
      // Use the default from address with special formatting for Gmail
      fromAddress = `"A3CEND Learning Portal - Password Reset" <${process.env.SMTP_USER || process.env.EMAIL_FROM || 'noreply@a3cend.com'}>`;
    }
    
    // Enhanced email options with high priority and anti-spam headers
    const mailOptions = addAntiSpamHeaders({
      from: fromAddress,
      to: email,
      // Use consistent branding in subject line
      subject: `A3CEND Learning Portal - Password Reset Request`,
      html: template.html,
      // Add text alternative for better deliverability
      text: `Hello ${displayName || username},\n\nWe received a request to reset your password for your A3CEND Learning Portal account. To complete the reset process, please visit this link: ${resetLink}\n\nIf you did not request a password reset, you can safely ignore this email.\n\nRegards,\nA3CEND Learning Portal Team`,
      // Add envelope sender for better deliverability
      envelope: {
        from: process.env.SMTP_USER || process.env.EMAIL_FROM || 'noreply@a3cend.com',
        to: email
      }
    }, 'Password Reset');
    
    // Send email with fallback capability
    const result = await sendEmailWithFallback(mailOptions, 'Password Reset');
    
    if (result) {
      console.log(`[Email] Password reset email sent successfully to ${email}`);
      return true;
    } else {
      console.error(`[Email] Failed to send password reset email to ${email} after all fallback attempts`);
      return false;
    }
  } catch (error) {
    console.error('[Email] Error sending password reset email:', error);
    if (error instanceof Error) {
      console.error('[Email] Error details:', error.message);
      if (error.stack) {
        console.error('[Email] Error stack:', error.stack);
      }
    }
    return false;
  }
}

// Send a welcome email to new users
export async function sendWelcomeEmail(
  email: string,
  user: { username: string; displayName: string; userType: string },
  req?: any
): Promise<boolean> {
  try {
    console.log(`[Email] Sending welcome email to ${email}`);
    
    // Get the base URL from the request
    const baseUrl = getBaseUrl(req);
    console.log(`[Email] Using base URL: ${baseUrl} for welcome email`);
    
    // Get the appropriate template based on user type
    let template;
    if (user.userType === 'coach') {
      template = emailTemplates.coachWelcome(user.displayName || user.username, baseUrl);
    } else {
      template = emailTemplates.welcome(user.displayName || user.username, baseUrl);
    }
    
    // Set up email options with anti-spam headers
    const mailOptions = addAntiSpamHeaders({
      from: getFromAddress(),
      to: email,
      subject: template.subject,
      html: template.html,
      text: `Hello ${user.displayName || user.username},\n\nWelcome to the A3CEND Learning Portal. Your account has been created successfully.\n\nYou can access your account at: ${baseUrl}\n\nRegards,\nA3CEND Learning Portal Team`
    }, 'Welcome');
    
    // Send the email and wait for response
    const result = await sendEmailWithFallback(mailOptions, 'Welcome');
    
    if (result) {
      console.log(`[Email] Welcome email sent successfully to ${email}`);
      return true;
    } else {
      console.error(`[Email] Failed to send welcome email to ${email} after all fallback attempts`);
      return false;
    }
  } catch (error) {
    console.error('[Email] Error sending welcome email:', error);
    if (error instanceof Error) {
      console.error('[Email] Error details:', error.message);
      console.error('[Email] Error stack:', error.stack);
    }
    return false;
  }
}

// Send a registration email with password reset link
export async function sendRegistrationEmail(
  email: string,
  displayName: string,
  username: string,
  token: string,
  req?: any
): Promise<boolean> {
  try {
    console.log(`[Email] Sending registration email to ${email}`);
    
    // Generate reset link
    const baseUrl = getBaseUrl(req);
    const resetLink = `${baseUrl}/reset-password?username=${username}&token=${token}`;
    
    console.log(`[Email] Using base URL: ${baseUrl}`);
    console.log(`[Email] Generated reset link: ${resetLink}`);
    
    // Get the email template
    const template = emailTemplates.registration(displayName || username, resetLink);
    
    // Set up the email with anti-spam headers
    const mailOptions = addAntiSpamHeaders({
      from: getFromAddress(),
      to: email,
      subject: template.subject,
      html: template.html,
      text: `Hello ${displayName || username},\n\nThank you for registering with A3CEND Learning Portal. To complete your registration, please set your password by visiting this link: ${resetLink}\n\nThis link will expire in 24 hours.\n\nRegards,\nA3CEND Learning Portal Team`
    }, 'Registration');
    
    // Send the email with fallback capability
    const result = await sendEmailWithFallback(mailOptions, 'Registration');
    
    if (result) {
      console.log(`[Email] Registration email sent successfully to ${email}`);
      return true;
    } else {
      console.error(`[Email] Failed to send registration email to ${email} after all fallback attempts`);
      return false;
    }
  } catch (error) {
    console.error('[Email] Error sending registration email:', error);
    return false;
  }
}

// For 360 assessments
export async function sendRespondentEmail(
  email: string,
  subject: string,
  assessmentLink: string
): Promise<boolean> {
  try {
    console.log(`[Email] Sending respondent email to ${email} with link ${assessmentLink}`);
    
    // Get respondent email template
    const template = emailTemplates.respondentRequest(assessmentLink);
    
    // Set up email options with anti-spam headers
    const mailOptions = addAntiSpamHeaders({
      from: getFromAddress(),
      to: email,
      subject: subject || template.subject,
      html: template.html,
      text: `Hello,\n\nYou have been invited to provide feedback as part of a 360-degree assessment on the A3CEND Learning Portal. Your feedback is valuable for professional development.\n\nPlease complete the assessment by visiting: ${assessmentLink}\n\nRegards,\nA3CEND Learning Portal Team`
    }, 'Assessment');
    
    // Send email with fallback capability
    const result = await sendEmailWithFallback(mailOptions, 'Assessment');
    
    if (result) {
      console.log(`[Email] Respondent email sent successfully to ${email}`);
      return true;
    } else {
      console.error(`[Email] Failed to send respondent email to ${email} after all fallback attempts`);
      return false;
    }
  } catch (error) {
    console.error('[Email] Error sending respondent email:', error);
    if (error instanceof Error) {
      console.error('[Email] Error details:', error.message);
    }
    return false;
  }
}

// Send coaching session notification
export async function sendCoachingSessionEmail(
  email: string,
  subject: string,
  sessionDetails: any
): Promise<boolean> {
  try {
    console.log(`[Email] Sending coaching session email to ${email}`);
    
    // Get coaching session template
    const template = emailTemplates.coachingSession(sessionDetails);
    
    // Create text version
    const date = sessionDetails.startTime ? new Date(sessionDetails.startTime).toLocaleString() : 'To be determined';
    const location = sessionDetails.location || 'Virtual Meeting';
    const textContent = `Hello,\n\nYou have a coaching session scheduled through the A3CEND Learning Portal.\n\nSession Details:\nTitle: ${sessionDetails.title || 'Coaching Session'}\nDate & Time: ${date}\nLocation: ${location}\n${sessionDetails.meetingLink ? `Meeting Link: ${sessionDetails.meetingLink}\n` : ''}${sessionDetails.notes ? `Notes: ${sessionDetails.notes}\n` : ''}\n\nRegards,\nA3CEND Learning Portal Team`;
    
    // Set up email options with anti-spam headers
    const mailOptions = addAntiSpamHeaders({
      from: getFromAddress(),
      to: email,
      subject: subject || template.subject,
      html: template.html,
      text: textContent
    }, 'Coaching Session');
    
    // Send email with fallback capability
    const result = await sendEmailWithFallback(mailOptions, 'Coaching Session');
    
    if (result) {
      console.log(`[Email] Coaching session email sent successfully to ${email}`);
      return true;
    } else {
      console.error(`[Email] Failed to send coaching session email to ${email} after all fallback attempts`);
      return false;
    }
  } catch (error) {
    console.error('[Email] Error sending coaching session email:', error);
    if (error instanceof Error) {
      console.error('[Email] Error details:', error.message);
    }
    return false;
  }
}

// Export all functions from this module
export const MultiProviderEmail = {
  testEmailConnections,
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendRegistrationEmail, 
  sendRespondentEmail,
  sendCoachingSessionEmail,
  getBaseUrl
};