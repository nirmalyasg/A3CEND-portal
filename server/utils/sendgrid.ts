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
  // SendGrid-specific options
  customArgs?: Record<string, string>; // Used for SendGrid-specific metadata like event tracking
  categories?: string[]; // SendGrid categories for email classification
  sendAt?: number; // Schedule email delivery for future timestamp
  templateId?: string; // SendGrid template ID if using templates
  // Mail settings for enhanced delivery control
  mail_settings?: {
    bypass_list_management?: {
      enable: boolean;
    };
    sandbox_mode?: {
      enable: boolean;
    };
  };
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
      mail_settings: options.mail_settings || {
        bypass_list_management: {
          enable: true // Bypass unsubscribe/spam lists for important calendar emails
        },
        sandbox_mode: {
          enable: false // Make sure we're sending real emails, not testing
        }
      }
    };

    // Add optional fields if provided
    if (options.headers) message.headers = options.headers;
    if (options.attachments) message.attachments = options.attachments;
    if (options.cc) message.cc = options.cc;
    if (options.bcc) message.bcc = options.bcc;
    if (options.replyTo) message.replyTo = options.replyTo;
    
    // Add SendGrid-specific options
    if (options.customArgs) message.customArgs = options.customArgs;
    if (options.categories) message.categories = options.categories;
    if (options.sendAt) message.sendAt = options.sendAt;
    if (options.templateId) message.templateId = options.templateId;

    console.log("Sending email with SendGrid...");
    
    // Additional debugging for calendar emails
    if (options.attachments && options.attachments.some(a => 
        a.contentType && 
        (a.contentType.includes('text/calendar') || a.filename.endsWith('.ics'))
    )) {
      console.log("Calendar email detected. Adding detailed logs:");
      console.log("- Email subject:", options.subject);
      console.log("- Calendar attachment:", options.attachments.find(a => 
          a.contentType && a.contentType.includes('text/calendar')
      )?.contentType);
      console.log("- Has customArgs:", !!options.customArgs);
      if (options.customArgs) {
        console.log("- CustomArgs:", JSON.stringify(options.customArgs));
      }
      if (options.headers) {
        console.log("- Headers:", JSON.stringify(options.headers));
      }
    }
    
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
  } catch (error: any) {
    // Log error details for debugging
    console.error('SendGrid email error:', error);
    if (error && error.response) {
      console.error('SendGrid API error details:', error.response.body);
    }
    return false;
  }
}