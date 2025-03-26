import nodemailer from "nodemailer";

interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Creates an email transporter for sending emails
 */
export function createEmailTransporter() {
  // Check if SMTP environment variables are set
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn("Missing SMTP configuration");
    return null;
  }

  const port = parseInt(process.env.SMTP_PORT || "587");
  const secure = port === 465;
  
  // Log SMTP configuration details
  console.log("SMTP Configuration:");
  console.log(`- Host: ${process.env.SMTP_HOST}`);
  console.log(`- Port: ${port}`);
  console.log(`- Secure: ${secure}`);
  console.log(`- User: ${process.env.SMTP_USER}`);
  
  try {
    // Create a basic transporter with minimal options for maximum compatibility
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: port,
      secure: secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    
    return transport;
  } catch (error) {
    console.error("Error creating email transporter:", error);
    return null;
  }
}

/**
 * Sends an email using the configured SMTP settings
 * With enhanced error logging and debugging
 */
export async function sendEmail(options: EmailOptions): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  console.log(`Starting to send email to: ${options.to}`);
  console.log(`Email subject: ${options.subject}`);
  
  try {
    // Create transporter with configured settings
    const transporter = createEmailTransporter();
    if (!transporter) {
      console.error("Email transporter creation failed. Missing SMTP configuration.");
      return {
        success: false,
        message: "Failed to create email transporter. Check SMTP configuration."
      };
    }

    // Log the SMTP configuration being used
    console.log(`SMTP Host: ${process.env.SMTP_HOST}`);
    console.log(`SMTP User: ${process.env.SMTP_USER}`);
    console.log(`Using App Base URL: ${process.env.BASE_URL || "Not configured"}`);
    
    // Verify connection to SMTP server before attempting to send
    try {
      console.log("Verifying SMTP connection...");
      await transporter.verify();
      console.log("SMTP verification successful");
    } catch (verifyError) {
      console.error("SMTP verification failed:", verifyError);
      // Add more detailed error information for debugging
      let errorDetail = "Unknown error";
      
      if (verifyError instanceof Error) {
        errorDetail = verifyError.message;
        console.error("Error details:", verifyError.stack);
      }
      
      return {
        success: false,
        message: "SMTP verification failed. Please check your email configuration.",
        details: {
          error: errorDetail,
          host: process.env.SMTP_HOST,
          port: process.env.SMTP_PORT || "587",
          user: process.env.SMTP_USER,
          secure: process.env.SMTP_PORT === "465" ? "true" : "false"
        }
      };
    }

    // Prepare email with message ID for tracking
    const emailContent = {
      from: `"LMS System" <${process.env.SMTP_USER}>`,
      ...options,
      messageId: `${Date.now()}.${Math.random().toString(36).substring(2)}@${process.env.SMTP_HOST?.split('.').slice(-2).join('.')}`
    };
    
    console.log("Sending email with configuration:", {
      to: emailContent.to,
      from: emailContent.from,
      subject: emailContent.subject,
      messageId: emailContent.messageId
    });

    // Attempt to send the email
    const info = await transporter.sendMail(emailContent);

    console.log("Email sent successfully:", {
      messageId: info.messageId,
      response: info.response,
      envelope: info.envelope
    });
    
    return {
      success: true,
      message: "Email sent successfully",
      details: {
        messageId: info.messageId,
        response: info.response,
        envelope: info.envelope,
        accepted: info.accepted,
        rejected: info.rejected
      }
    };
  } catch (error) {
    console.error("Error sending email:", error);
    
    // Enhanced error reporting
    let errorMessage = "Unknown error";
    let errorStack = "";
    
    if (error instanceof Error) {
      errorMessage = error.message;
      errorStack = error.stack || "";
      console.error("Error stack:", errorStack);
    }
    
    return {
      success: false,
      message: "Failed to send email: " + errorMessage,
      details: {
        error: errorMessage,
        stack: errorStack,
        recipient: options.to,
        subject: options.subject
      }
    };
  }
}

/**
 * Send assessment invitation email with a link to complete the assessment
 */
export async function sendAssessmentInvitation(
  name: string,
  email: string,
  relationship: string,
  assessmentTitle: string,
  assesseeDisplayName: string,
  invitationLink: string
): Promise<{ success: boolean; message: string }> {
  const subject = `360° Assessment Invitation: Provide feedback for ${assesseeDisplayName}`;
  
  const text = `
Hello ${name},

You have been invited to provide feedback for ${assesseeDisplayName} as part of a 360° Assessment titled "${assessmentTitle}".

Your relationship to the assessee: ${relationship}

Please click the link below to complete the assessment:
${invitationLink}

Your feedback is valuable and will help in the professional development of your colleague.

Thank you for your participation.
`;

  const html = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #1c64f2;">360° Assessment Invitation</h2>
  <p>Hello ${name},</p>
  <p>You have been invited to provide feedback for <strong>${assesseeDisplayName}</strong> as part of a 360° Assessment titled "<strong>${assessmentTitle}</strong>".</p>
  <p><strong>Your relationship to the assessee:</strong> ${relationship}</p>
  <div style="margin: 20px 0;">
    <a href="${invitationLink}" style="background-color: #1c64f2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
      Complete Assessment
    </a>
  </div>
  <p>Your feedback is valuable and will help in the professional development of your colleague.</p>
  <p>If the button doesn't work, copy and paste this link into your browser:</p>
  <p style="word-break: break-all; font-size: 12px;">${invitationLink}</p>
  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    Thank you for your participation.
  </p>
</div>
`;

  return sendEmail({
    to: email,
    subject,
    text,
    html
  });
}

/**
 * Send assessment reminder email
 */
export async function sendAssessmentReminder(
  name: string,
  email: string,
  assessmentTitle: string,
  assesseeDisplayName: string,
  invitationLink: string
): Promise<{ success: boolean; message: string }> {
  const subject = `Reminder: 360° Assessment for ${assesseeDisplayName}`;
  
  const text = `
Hello ${name},

This is a reminder that you have been invited to provide feedback for ${assesseeDisplayName} as part of a 360° Assessment titled "${assessmentTitle}".

Your feedback is still pending. Please click the link below to complete the assessment:
${invitationLink}

Your input is valuable and will help in the professional development of your colleague.

Thank you for your participation.
`;

  const html = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #1c64f2;">360° Assessment Reminder</h2>
  <p>Hello ${name},</p>
  <p>This is a reminder that you have been invited to provide feedback for <strong>${assesseeDisplayName}</strong> as part of a 360° Assessment titled "<strong>${assessmentTitle}</strong>".</p>
  <p><strong>Your feedback is still pending.</strong></p>
  <div style="margin: 20px 0;">
    <a href="${invitationLink}" style="background-color: #1c64f2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
      Complete Assessment
    </a>
  </div>
  <p>Your input is valuable and will help in the professional development of your colleague.</p>
  <p>If the button doesn't work, copy and paste this link into your browser:</p>
  <p style="word-break: break-all; font-size: 12px;">${invitationLink}</p>
  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    Thank you for your participation.
  </p>
</div>
`;

  return sendEmail({
    to: email,
    subject,
    text,
    html
  });
}