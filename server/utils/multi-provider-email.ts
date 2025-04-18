/**
 * Multi-provider email service with fallback
 * 
 * This module provides email functionality with multiple providers:
 * - Primary: Gmail
 * - Fallback: Microsoft Office 365
 * 
 * The system will try each provider in sequence until one succeeds
 */

import nodemailer, { Transporter } from 'nodemailer';
import Mail from 'nodemailer/lib/mailer';

// Email provider configuration type
interface EmailProvider {
  name: string;
  transport: Transporter;
  isConfigured: boolean;
}

// Configure email providers
const emailProviders: EmailProvider[] = [
  // Primary provider - Gmail
  {
    name: 'Gmail',
    transport: nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS
      }
    }),
    isConfigured: !!(process.env.GMAIL_USER && process.env.GMAIL_PASS)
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
    }),
    isConfigured: !!(process.env.MS_USER && process.env.MS_PASS)
  }
];

/**
 * Email sending result
 */
interface EmailResult {
  success: boolean;
  provider?: string;
  messageId?: string;
  error?: string;
}

/**
 * Send an email using multiple providers with fallback
 * Tries each provider in order until one succeeds
 */
export async function sendEmailWithFallback(mailOptions: Mail.Options): Promise<EmailResult> {
  // Filter to only configured providers
  const configuredProviders = emailProviders.filter(provider => provider.isConfigured);
  
  if (configuredProviders.length === 0) {
    console.error('No email providers configured. Check environment variables.');
    return {
      success: false,
      error: 'No email providers configured'
    };
  }
  
  for (const provider of configuredProviders) {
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
      if (provider === configuredProviders[configuredProviders.length - 1]) {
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
  
  // This should never be reached but is needed for TypeScript
  return {
    success: false,
    error: 'Unexpected error in email sending process'
  };
}

/**
 * Get the default sender email address based on available providers
 */
export function getDefaultSenderEmail(): string {
  // First try Gmail
  if (process.env.GMAIL_USER) {
    return process.env.GMAIL_USER;
  }
  
  // Fall back to Microsoft
  if (process.env.MS_USER) {
    return process.env.MS_USER;
  }
  
  // Last resort default
  return 'noreply@example.com';
}

/**
 * Check if any email provider is properly configured
 */
export function isEmailConfigured(): boolean {
  return emailProviders.some(provider => provider.isConfigured);
}

/**
 * Log the current email configuration status
 */
export function logEmailConfiguration(): void {
  console.log('\n===== Email Configuration Status =====');
  
  if (!isEmailConfigured()) {
    console.error('❌ No email providers are configured. Email functionality will not work.');
    console.log('Please set the following environment variables:');
    console.log('For Gmail (primary): GMAIL_USER, GMAIL_PASS');
    console.log('For Microsoft (backup): MS_USER, MS_PASS');
    return;
  }
  
  console.log('Email providers configuration:');
  
  emailProviders.forEach(provider => {
    console.log(`- ${provider.name}: ${provider.isConfigured ? '✅ Configured' : '❌ Not configured'}`);
  });
  
  console.log(`Default sender email: ${getDefaultSenderEmail()}`);
  console.log('======================================\n');
}

/**
 * Static class for sending emails with multi-provider support
 * This is used by other parts of the application for various email types
 */
export class MultiProviderEmail {
  /**
   * Send a welcome email to a new user
   */
  static async sendWelcomeEmail(email: string, user: any, req: any): Promise<EmailResult> {
    console.log(`Sending welcome email to ${email} using multi-provider email service`);
    
    // Create a base URL for links in the email
    const baseUrl = req?.protocol 
      ? `${req.protocol}://${req.get('host')}` 
      : process.env.BASE_URL || 'https://a3cend.app';
    
    // Create mail options
    const mailOptions = {
      from: getDefaultSenderEmail(),
      to: email,
      subject: 'Welcome to the Learning Platform',
      text: `
Welcome to the Learning Platform, ${user.displayName || 'Learner'}!

Your account has been successfully created. You can now log in using your credentials.

Login URL: ${baseUrl}/login

Thank you for joining us!
      `,
      html: `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
  <h2 style="color: #4a4a4a;">Welcome to the Learning Platform!</h2>
  <p>Hello ${user.displayName || 'Learner'},</p>
  <p>Your account has been successfully created. You can now log in using your credentials.</p>
  
  <div style="margin: 30px 0; text-align: center;">
    <a href="${baseUrl}/login" style="background-color: #4CAF50; color: white; padding: 12px 20px; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Log In Now
    </a>
  </div>
  
  <p>Thank you for joining us!</p>
</div>
      `
    };
    
    // Send the email using our multi-provider system
    return await sendEmailWithFallback(mailOptions);
  }
  
  /**
   * Send a password reset email to a user
   */
  static async sendPasswordResetEmail(email: string, displayName: string, username: string, token: string, req: any): Promise<EmailResult> {
    console.log(`Sending password reset email to ${email} using multi-provider email service`);
    
    // Create a base URL for links in the email
    const baseUrl = req?.protocol 
      ? `${req.protocol}://${req.get('host')}` 
      : process.env.BASE_URL || 'https://a3cend.app';
    
    // Create the reset URL
    const resetUrl = `${baseUrl}/reset-password?username=${encodeURIComponent(username)}&token=${encodeURIComponent(token)}`;
    
    // Create mail options
    const mailOptions = {
      from: getDefaultSenderEmail(),
      to: email,
      subject: 'Password Reset Request',
      text: `
Hello ${displayName || 'User'},

We received a request to reset your password. Please use the link below to reset your password:

${resetUrl}

This link will expire in 1 hour.

If you did not request a password reset, please ignore this email.
      `,
      html: `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
  <h2 style="color: #4a4a4a;">Password Reset Request</h2>
  <p>Hello ${displayName || 'User'},</p>
  <p>We received a request to reset your password. Please use the button below to reset your password:</p>
  
  <div style="margin: 30px 0; text-align: center;">
    <a href="${resetUrl}" style="background-color: #4285F4; color: white; padding: 12px 20px; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Reset Password
    </a>
  </div>
  
  <p style="margin-top: 20px;">Or copy and paste this link into your browser:</p>
  <p style="background-color: #f5f5f5; padding: 10px; border-radius: 4px; word-break: break-all;">
    ${resetUrl}
  </p>
  
  <p style="margin-top: 20px; color: #757575; font-size: 14px;">This link will expire in 1 hour.</p>
  <p style="color: #757575; font-size: 14px;">If you did not request a password reset, please ignore this email.</p>
</div>
      `
    };
    
    // Send the email using our multi-provider system
    return await sendEmailWithFallback(mailOptions);
  }
  
  /**
   * Send a registration email with verification link
   */
  static async sendRegistrationEmail(email: string, displayName: string, username: string, token: string, req: any): Promise<EmailResult> {
    console.log(`Sending registration verification email to ${email} using multi-provider email service`);
    
    // Create a base URL for links in the email
    const baseUrl = req?.protocol 
      ? `${req.protocol}://${req.get('host')}` 
      : process.env.BASE_URL || 'https://a3cend.app';
    
    // Create the verification URL
    const verifyUrl = `${baseUrl}/verify-email?username=${encodeURIComponent(username)}&token=${encodeURIComponent(token)}`;
    
    // Create mail options
    const mailOptions = {
      from: getDefaultSenderEmail(),
      to: email,
      subject: 'Verify Your Email Address',
      text: `
Hello ${displayName || 'User'},

Thank you for registering! Please verify your email address by clicking the link below:

${verifyUrl}

This link will expire in 24 hours.
      `,
      html: `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
  <h2 style="color: #4a4a4a;">Verify Your Email Address</h2>
  <p>Hello ${displayName || 'User'},</p>
  <p>Thank you for registering! Please verify your email address by clicking the button below:</p>
  
  <div style="margin: 30px 0; text-align: center;">
    <a href="${verifyUrl}" style="background-color: #4CAF50; color: white; padding: 12px 20px; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Verify Email
    </a>
  </div>
  
  <p style="margin-top: 20px;">Or copy and paste this link into your browser:</p>
  <p style="background-color: #f5f5f5; padding: 10px; border-radius: 4px; word-break: break-all;">
    ${verifyUrl}
  </p>
  
  <p style="margin-top: 20px; color: #757575; font-size: 14px;">This link will expire in 24 hours.</p>
</div>
      `
    };
    
    // Send the email using our multi-provider system
    return await sendEmailWithFallback(mailOptions);
  }
  
  /**
   * Send a respondent email with assessment link
   */
  static async sendRespondentEmail(email: string, subject: string, token: string, req: any): Promise<EmailResult> {
    console.log(`Sending respondent email to ${email} using multi-provider email service`);
    
    // Create a base URL for links in the email
    const baseUrl = req?.protocol 
      ? `${req.protocol}://${req.get('host')}` 
      : process.env.BASE_URL || 'https://a3cend.app';
    
    // Create the respondent URL
    const respondentUrl = `${baseUrl}/respond?token=${encodeURIComponent(token)}`;
    
    // Create mail options
    const mailOptions = {
      from: getDefaultSenderEmail(),
      to: email,
      subject: subject || 'Assessment Invitation',
      text: `
You have been invited to provide feedback. Please use the link below to access the assessment form:

${respondentUrl}

Thank you for your participation!
      `,
      html: `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
  <h2 style="color: #4a4a4a;">Assessment Invitation</h2>
  <p>You have been invited to provide feedback. Please use the button below to access the assessment form:</p>
  
  <div style="margin: 30px 0; text-align: center;">
    <a href="${respondentUrl}" style="background-color: #4285F4; color: white; padding: 12px 20px; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Complete Assessment
    </a>
  </div>
  
  <p style="margin-top: 20px;">Or copy and paste this link into your browser:</p>
  <p style="background-color: #f5f5f5; padding: 10px; border-radius: 4px; word-break: break-all;">
    ${respondentUrl}
  </p>
  
  <p style="margin-top: 20px;">Thank you for your participation!</p>
</div>
      `
    };
    
    // Send the email using our multi-provider system
    return await sendEmailWithFallback(mailOptions);
  }

  /**
   * Send a coaching session invitation email
   */
  static async sendCoachingSessionEmail(email: string, subject: string, sessionDetails: any, req: any): Promise<EmailResult> {
    console.log(`Sending coaching session email to ${email} using multi-provider email service`);
    
    // Create a base URL for links in the email
    const baseUrl = req?.protocol 
      ? `${req.protocol}://${req.get('host')}` 
      : process.env.BASE_URL || 'https://a3cend.app';
    
    // Get the meeting URL (hopefully standardized by our utility)
    const meetingUrl = sessionDetails.meetingUrl || 
                       `${baseUrl}/coaching/sessions/${sessionDetails.id}/meeting`;
    
    // Format the session date and time
    const sessionDate = new Date(sessionDetails.scheduledAt).toLocaleDateString('en-IN', 
      { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    const startTime = new Date(sessionDetails.scheduledAt).toLocaleTimeString('en-IN', 
      { hour: '2-digit', minute: '2-digit' });
    
    // Calculate end time based on duration (default to 1 hour if not specified)
    const endTime = new Date(
      new Date(sessionDetails.scheduledAt).getTime() + 
      (sessionDetails.duration || 60) * 60000
    ).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    
    // Create mail options
    const mailOptions = {
      from: getDefaultSenderEmail(),
      to: email,
      subject: subject || `Coaching Session: ${sessionDetails.topic || 'Discussion'}`,
      text: `
Coaching Session: ${sessionDetails.topic || 'Discussion'}

Date: ${sessionDate}
Time: ${startTime} - ${endTime} (IST)

You can join the meeting using this link:
${meetingUrl}

${sessionDetails.notes ? `Notes: ${sessionDetails.notes}` : ''}

Thank you!
      `,
      html: `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
  <h2 style="color: #4a4a4a;">Coaching Session: ${sessionDetails.topic || 'Discussion'}</h2>
  
  <div style="background-color: #f5f5f5; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div style="display: flex; align-items: center; margin-bottom: 10px;">
      <span style="margin-right: 10px;">📅</span>
      <strong>Date:</strong> ${sessionDate}
    </div>
    <div style="display: flex; align-items: center;">
      <span style="margin-right: 10px;">⏰</span>
      <strong>Time:</strong> ${startTime} - ${endTime} (IST)
    </div>
  </div>
  
  <p>You can join the meeting using the button below:</p>
  
  <div style="margin: 30px 0; text-align: center;">
    <a href="${meetingUrl}" style="background-color: #4285F4; color: white; padding: 12px 20px; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Join Meeting
    </a>
  </div>
  
  ${sessionDetails.notes ? `
  <div style="margin-top: 20px; padding: 15px; border-left: 4px solid #4285F4; background-color: #f5f5f5;">
    <p style="margin: 0;"><strong>Notes:</strong></p>
    <p style="margin: 10px 0 0 0;">${sessionDetails.notes}</p>
  </div>
  ` : ''}
  
  <p style="margin-top: 30px;">Thank you!</p>
</div>
      `
    };
    
    // Send the email using our multi-provider system
    return await sendEmailWithFallback(mailOptions);
  }
}

// Export default as the sendEmailWithFallback function for easy importing
export default sendEmailWithFallback;