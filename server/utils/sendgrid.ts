import sgMail,{ MailService, MailDataRequired } from "@sendgrid/mail";

// const mailService = new MailService();

// Warn or set API key
if (!process.env.SENDGRID_API_KEY) {
  console.warn("SENDGRID_API_KEY is not set. Email sending will fail.");
} else {
  // mailService.setApiKey(process.env.SENDGRID_API_KEY);
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  console.log("SendGrid mail service initialized.");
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
  email: string;
}

interface EmailOptions {
  to: string | string[] | EmailAddress | EmailAddress[];
  from: string | EmailAddress;
  subject: string;
  text?: string;
  html?: string;
  content?: { type: string; value: string }[]; // NEW
  headers?: Record<string, string>;
  attachments?: EmailAttachment[];
  cc?: string | string[] | EmailAddress | EmailAddress[];
  bcc?: string | string[] | EmailAddress | EmailAddress[];
  replyTo?: string | EmailAddress;
  customArgs?: Record<string, string>;
  categories?: string[];
  sendAt?: number;
  templateId?: string;
  mailSettings?: {
    bypassListManagement?: { enable: boolean };
    sandboxMode?: { enable: boolean };
  };
}

export async function sendEmail(options: MailDataRequired,isMultiple:boolean=false): Promise<boolean> {
  try {
    if (!process.env.SENDGRID_API_KEY) {
      console.error("SENDGRID_API_KEY not set. Cannot send email.");
      return false;
    }

    // if (typeof options.to === "string" && !options.to.includes("sakin")) {
    //   console.log("skipping email for now", options.to);
    //   return false;
    // }
    // TEMP: Filter out unintended test emails
    // const toAddressList = Array.isArray(options.to)
    //   ? options.to.map((t) => (typeof t === "string" ? t : t.email))
    //   : [typeof options.to === "string" ? options.to : options.to?.email];
 

    // const fromField =
    //   typeof options.from === "string"
    //     ? options.from
    //     : {
    //         name: options.from.name || "Learning Portal",
    //         email:
    //           "email" in options.from
    //             ? options.from.email
    //             : (options.from as any).address || process.env.EMAIL_FROM,
    //       };

    // const message: MailDataRequired = {
    //   to: options.to,
    //   from: fromField,
    //   subject: options.subject,
    //   text: options.text || '',
    //   html: options.html || '',
    //   ...(options.content ? { content: options.content } : {}),
    //   ...(options.headers && { headers: options.headers }),
    //   ...(options.attachments && { attachments: options.attachments }),
    //   ...(options.cc && { cc: options.cc }),
    //   ...(options.bcc && { bcc: options.bcc }),
    //   ...(options.replyTo && { replyTo: options.replyTo }),
    //   ...(options.customArgs && { customArgs: options.customArgs }),
    //   ...(options.categories && { categories: options.categories }),
    //   ...(options.sendAt && { sendAt: options.sendAt }),
    //   ...(options.templateId && { templateId: options.templateId }),
    //   mailSettings: options.mailSettings || {
    //     bypassListManagement: { enable: true },
    //     sandboxMode: { enable: false },
    //   },
    // };

    console.log("Sending email with subject:", options.subject);

    if (
      options.attachments?.some(
        (a) => a.type?.includes("text/calendar") || a.filename.endsWith(".ics"),
      )
    ) {
      console.log("Calendar invite detected. CustomArgs:", options.customArgs);
    }
    if(isMultiple){
      await sgMail.sendMultiple(options);
    }else{
      
    await sgMail.send(options);
    }

    console.log(
      `Email sent to ${options.to} | Subject: ${options.subject}`,
    );
    return true;
  } catch (error: any) {
    console.error("Failed to send email:", error?.message);
    if (error?.response?.body) {
      console.error("SendGrid response:", error.response.body);
    }
    return false;
  }
}
