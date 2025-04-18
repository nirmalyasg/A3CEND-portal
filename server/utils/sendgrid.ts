import { MailService } from '@sendgrid/mail';

// Initialize SendGrid mail service
if (!process.env.SENDGRID_API_KEY) {
  console.warn("SENDGRID_API_KEY environment variable is not set. Email functionality may be limited.");
} else {
  console.log("Initializing SendGrid mail service...");
}

const mailService = new MailService();
if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

interface EmailAttachment {
  filename: string;
  content: string | Buffer;
  contentType?: string;
  disposition?: string;
  contentId?: string;
}

interface EmailAddress {
  name?: string;
  email: string;  // Changed from 'address' to 'email' to match SendGrid's format
}

interface EmailOptions {
  to: string | string[] | EmailAddress | EmailAddress[];
  from: string | EmailAddress;
  subject: string;
  text?: string;
  html?: string;
  headers?: Record<string, string>;
  attachments?: EmailAttachment[];
  cc?: string | string[] | EmailAddress | EmailAddress[];
  bcc?: string | string[] | EmailAddress | EmailAddress[];
  replyTo?: string | EmailAddress;
}

/**
 * Send an email using SendGrid
 * @param options Email options
 * @returns A promise that resolves to true if the email was sent successfully
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    if (!process.env.SENDGRID_API_KEY) {
      console.error('SendGrid API key not set. Cannot send email.');
      return false;
    }

    // Always ensure 'from' is a properly formatted string (SendGrid-specific format)
    let fromField: string | { name?: string; email: string };
    
    if (typeof options.from === 'string') {
      // If it's already a string, use it as is
      fromField = options.from;
    } else if (typeof options.from === 'object' && options.from !== null) {
      // If it's an object, reformat it to SendGrid's format
      if (options.from.name) {
        // Use both name and email
        fromField = {
          name: options.from.name,
          email: options.from.email || options.from.address || (process.env.EMAIL_FROM || 'noreply@a3cend.com')
        };
      } else {
        // Just use the email address
        fromField = options.from.email || options.from.address || (process.env.EMAIL_FROM || 'noreply@a3cend.com');
      }
    } else {
      // Default fallback
      fromField = process.env.EMAIL_FROM || 'noreply@a3cend.com';
    }

    // Convert options to SendGrid format
    const message: any = {
      to: options.to,
      from: fromField,
      subject: options.subject,
      text: options.text,
      html: options.html,
    };

    // Add optional fields if provided
    if (options.headers) message.headers = options.headers;
    if (options.attachments) message.attachments = options.attachments;
    if (options.cc) message.cc = options.cc;
    if (options.bcc) message.bcc = options.bcc;
    if (options.replyTo) message.replyTo = options.replyTo;

    // Send the email
    await mailService.send(message);
    
    // Log success but don't expose sensitive details
    const recipientInfo = typeof options.to === 'string' 
      ? options.to 
      : Array.isArray(options.to) 
        ? `${options.to.length} recipients`
        : 'email address';
    
    console.log(`Successfully sent email via SendGrid to ${recipientInfo}, subject: ${options.subject}`);
    return true;
  } catch (error) {
    // Log error but don't expose sensitive details
    console.error('SendGrid email error:', error);
    return false;
  }
}