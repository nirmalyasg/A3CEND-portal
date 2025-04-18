import { MailService } from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  console.warn("SENDGRID_API_KEY environment variable is not set - SendGrid functionality will be disabled");
}

const mailService = new MailService();
if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

interface EmailParams {
  to: string;
  from: {
    name: string;
    address: string;
  } | string;
  subject: string;
  text?: string;
  html?: string;
  headers?: Record<string, string>;
  attachments?: any[];
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  try {
    if (!process.env.SENDGRID_API_KEY) {
      console.error('SendGrid email error: SENDGRID_API_KEY not set');
      return false;
    }
    
    // Normalize the from field for SendGrid
    const from = typeof params.from === 'string' 
      ? params.from 
      : `${params.from.name} <${params.from.address}>`;
    
    await mailService.send({
      to: params.to,
      from: from,
      subject: params.subject,
      text: params.text || '',
      html: params.html || '',
      headers: params.headers,
      attachments: params.attachments,
    });
    
    console.log(`[SendGrid] Email sent successfully to ${params.to}`);
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}