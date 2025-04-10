/**
 * Enhanced email utility functions with improved deliverability features
 * This version adds anti-spam headers and display names to improve email deliverability
 * Implements multiple email service providers for better deliverability
 * 
 * This is a comprehensive email solution that improves the deliverability of all emails
 * sent from the A3CEND Learning Platform.
 */

import nodemailer from 'nodemailer';
import { Request } from 'express';
import { emailTemplates } from './email-templates';
import { REPLIT_DOMAINS, REPLIT_SLUG, IS_REPLIT } from '../replit-vars';
import dotenv from 'dotenv';

dotenv.config();

// Create Office 365 SMTP transporter (primary)
const office365Transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.office365.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
  tls: {
    // Do not fail on invalid certificates
    rejectUnauthorized: false,
  },
});

// Create Gmail SMTP transporter (secondary fallback)
// This will be used if Office 365 fails
const gmailTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER || process.env.ALTERNATE_EMAIL_USER || process.env.SMTP_USER || '',
    pass: process.env.GMAIL_PASS || process.env.ALTERNATE_EMAIL_PASS || process.env.SMTP_PASS || '',
  }
});

// Default to using the Office 365 transporter
let transporter = office365Transporter;

// Helper to construct the proper display name for emails
const getFromAddress = () => {
  const emailAddress = process.env.SMTP_USER || process.env.EMAIL_FROM || 'noreply@a3cend.com';
  return `"A3CEND Learning Platform" <${emailAddress}>`;
};

// Helper to add anti-spam headers to all emails
const addAntiSpamHeaders = (emailOptions: any, emailType: string) => {
  // Get the domain part from the email address
  const fromEmail = emailOptions.from.toString();
  const domainMatch = fromEmail.match(/@([^>]+)/);
  const domain = domainMatch ? domainMatch[1] : 'a3cend.com';
  
  // Add message ID with proper domain
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 10);
  const messageId = `${randomString}-${timestamp}@${domain}`;
  
  return {
    ...emailOptions,
    priority: 'high',
    messageId: messageId,
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'High',
      'Message-ID': `<${messageId}>`,
      'X-A3CEND-Application': 'A3CEND Learning Platform',
      'X-A3CEND-Email-Type': emailType,
      // Additional headers to improve deliverability
      'X-Mailer': 'A3CEND Mailer 1.0',
      'Organization': 'A3CEND Learning',
      'List-Unsubscribe': `<mailto:unsubscribe@${domain}>`,
      'Reply-To': emailOptions.from
    }
  };
};

// Helper function to get the base URL - exported for use in all areas of the app
export function getBaseUrl(req?: Request): string {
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

// Test email connectivity
export async function testEmailConnection(): Promise<boolean> {
  try {
    await transporter.verify();
    console.log('[Email] SMTP connection verified successfully');
    return true;
  } catch (error) {
    console.error('[Email] SMTP connection verification failed:', error);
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
    }, 'Welcome');
    
    // First try with Office 365
    try {
      console.log(`[Email] Attempting to send welcome email with primary email provider (Office 365)`);
      const result = await office365Transporter.sendMail(mailOptions);
      console.log(`[Email] Welcome email sent successfully via Office 365 with ID: ${result.messageId}`);
      return true;
    } catch (primaryError) {
      console.error('[Email] Primary email provider (Office 365) failed:', primaryError);
      console.log('[Email] Trying fallback email provider (Gmail) for welcome email...');
      
      // Try with Gmail as fallback
      try {
        // Use a slightly modified "from" field to avoid confusion
        const gmailMailOptions = {
          ...mailOptions,
          from: process.env.GMAIL_USER ? `"A3CEND Learning" <${process.env.GMAIL_USER}>` : mailOptions.from
        };
        
        const result = await gmailTransporter.sendMail(gmailMailOptions);
        console.log(`[Email] Welcome email sent successfully via Gmail fallback with ID: ${result.messageId}`);
        return true;
      } catch (fallbackError) {
        console.error('[Email] Fallback email provider (Gmail) also failed:', fallbackError);
        throw new Error('Both primary and fallback email providers failed to send the welcome email');
      }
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
  req?: Request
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
    }, 'Registration');
    
    // Send the email and wait for response
    const info = await transporter.sendMail(mailOptions);
    console.log(`[Email] Registration email sent successfully to ${email}, ID: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('[Email] Error sending registration email:', error);
    return false;
  }
}

// Send a password reset email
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
    
    // Enhanced email options with high priority and anti-spam headers
    const mailOptions = addAntiSpamHeaders({
      from: getFromAddress(),
      to: email,
      subject: `[IMPORTANT] ${template.subject}`,
      html: template.html,
    }, 'Password Reset');

    // First try with Office 365
    try {
      console.log(`[Email] Attempting to send with primary email provider (Office 365)`);
      const result = await office365Transporter.sendMail(mailOptions);
      console.log(`[Email] Password reset email sent successfully via Office 365 with ID: ${result.messageId}`);
      return true;
    } catch (primaryError) {
      console.error('[Email] Primary email provider (Office 365) failed:', primaryError);
      console.log('[Email] Trying fallback email provider (Gmail)...');
      
      // Try with Gmail as fallback
      try {
        // Use a slightly modified "from" field to avoid confusion
        const gmailMailOptions = {
          ...mailOptions,
          from: process.env.GMAIL_USER ? `"A3CEND Learning" <${process.env.GMAIL_USER}>` : mailOptions.from
        };
        
        const result = await gmailTransporter.sendMail(gmailMailOptions);
        console.log(`[Email] Password reset email sent successfully via Gmail fallback with ID: ${result.messageId}`);
        return true;
      } catch (fallbackError) {
        console.error('[Email] Fallback email provider (Gmail) also failed:', fallbackError);
        throw new Error('Both primary and fallback email providers failed to send the email');
      }
    }
  } catch (error) {
    console.error('[Email] Error sending password reset email:', error);
    // Log specific error details for debugging
    if (error instanceof Error) {
      console.error('[Email] Error details:', error.message);
      if (error.stack) {
        console.error('[Email] Error stack:', error.stack);
      }
    }
    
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
    }, 'Assessment');
    
    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log(`[Email] Respondent email sent to ${email}, ID: ${info.messageId}`);
    return true;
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
    
    // Set up email options with anti-spam headers
    const mailOptions = addAntiSpamHeaders({
      from: getFromAddress(),
      to: email,
      subject: subject || template.subject,
      html: template.html,
    }, 'Coaching Session');
    
    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log(`[Email] Coaching session email sent to ${email}, ID: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('[Email] Error sending coaching session email:', error);
    if (error instanceof Error) {
      console.error('[Email] Error details:', error.message);
    }
    return false;
  }
}