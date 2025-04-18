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
  email: string;  // SendGrid requires 'email' not 'address'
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

    console.log("SendGrid email send requested with options:", {
      to: typeof options.to === 'string' ? options.to : Array.isArray(options.to) ? `${options.to.length} recipients` : 'Complex recipient',
      subject: options.subject,
      hasText: !!options.text,
      hasHtml: !!options.html,
      hasAttachments: !!options.attachments
    });

    // Process the 'from' field to ensure it's in the correct format for SendGrid
    let fromField: any;
    
    if (typeof options.from === 'string') {
      // If it's a string, use it directly
      fromField = options.from;
      console.log("Using string from address:", fromField);
    } else if (typeof options.from === 'object' && options.from !== null) {
      // If it's an object, ensure it has the 'email' property (not 'address')
      if (options.from.email) {
        // Already has correct property
        fromField = {
          name: options.from.name || 'Learning Portal',
          email: options.from.email
        };
      } else if ('address' in options.from) {
        // Has the wrong property name ('address' instead of 'email')
        // This is a TS error but we handle it at runtime
        const addressValue = (options.from as any).address;
        fromField = {
          name: options.from.name || 'Learning Portal',
          email: addressValue
        };
      } else {
        // Neither property exists, use default
        fromField = {
          name: options.from.name || 'Learning Portal',
          email: process.env.EMAIL_FROM || 'noreply@a3cend.com'
        };
      }
      console.log("Using object from address:", JSON.stringify(fromField));
    } else {
      // Default fallback if from is not provided correctly
      fromField = {
        name: 'Learning Portal',
        email: process.env.EMAIL_FROM || 'noreply@a3cend.com'
      };
      console.log("Using default from address:", JSON.stringify(fromField));
    }

    // Prepare the message for SendGrid
    const message: any = {
      to: options.to,
      from: fromField, // Now properly formatted
      subject: options.subject,
      text: options.text || '',
      html: options.html || '',
    };

    // Add optional fields if provided
    if (options.headers) message.headers = options.headers;
    if (options.attachments) message.attachments = options.attachments;
    if (options.cc) message.cc = options.cc;
    if (options.bcc) message.bcc = options.bcc;
    if (options.replyTo) message.replyTo = options.replyTo;

    console.log("Sending email with SendGrid...");
    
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
    // Log error details for debugging
    console.error('SendGrid email error:', error);
    if (error.response) {
      console.error('SendGrid API error details:', error.response.body);
    }
    return false;
  }
}