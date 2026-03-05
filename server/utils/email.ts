import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { CoachingSession } from "@shared/schema";
import { getBaseUrl, convertDevUrltoProdUrl } from "./url-helper";
import { sendEmail } from "./sendgrid";
import { emailTemplates as emailContentTemplate } from "./email-templates";
import { fancyDateFormat } from "../../shared/utils";
dotenv.config();

// Email transporter configuration
export function createEmailTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || process.env.EMAIL_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || "587"),
    secure:
      process.env.SMTP_SECURE === "true" || process.env.EMAIL_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER || process.env.EMAIL_USER,
      pass:
        process.env.SMTP_PASS ||
        process.env.EMAIL_PASSWORD ||
        process.env.SMTP_PASSWORD,
    },
    tls: {
      // Do not fail on invalid certificates (helpful for some Office 365 configs)
      rejectUnauthorized: false,
    },
  });
}

const transporter = createEmailTransporter();

// Email templates
const emailTemplates = {
  registration: (userName: string, resetLink: string) => ({
    subject: "Welcome to A3CEND Learning Platform - Complete Your Registration",
    html: `
       <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
      </div>
      <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning!</h2>
      <p>Hello ${userName},</p>
      <p>Thank you for registering with A3CEND Learning Platform. We're excited to have you join our community of learners and professionals.</p>
      
      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
        <p style="font-size: 12px; color: #666; text-align: center;">
          If you did not register for an account, please ignore this email or contact support.
        </p>
      </div>
    </div>
    `,
  }),

  passwordReset: (userName: string, resetLink: string) => ({
    subject: "A3CEND Learning - Password Reset Request",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
        </div>
        <h2 style="color: #333; text-align: center;">Password Reset</h2>
        <p>Hello ${userName},</p>
        <p>We received a request to reset your password for your A3CEND Learning account. Click the button below to create a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Reset Password</a>
        </div>
        <p>If the button above doesn't work, you can also copy and paste the following link into your browser:</p>
        <p style="word-break: break-all; font-size: 14px;">${resetLink}</p>
        <p>This link will expire in 24 hours for security reasons.</p>
        <p>If you did not request a password reset, please ignore this email or contact our support team.</p>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
          <p style="font-size: 12px; color: #666; text-align: center;">
            This is an automated email, please do not reply to this message.
          </p>
        </div>
      </div>
    `,
  }),

  welcome: (userName: string, userType: string) => ({
    subject: "Welcome to A3CEND Learning Platform",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="https://a3cend-kb.s3.ap-south-1.amazonaws.com/branding/a3cend-logo.png" alt="A3CEND Learning" style="max-width: 200px;">
        </div>
        <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning!</h2>
        <p>Hello ${userName},</p>
        <p>Thank you for joining A3CEND Learning Platform. Your account has been successfully created as a <strong>${userType}</strong>.</p>
        <p>With A3CEND, you can:</p>
        <ul style="margin-bottom: 20px;">
          ${
            userType === "learner"
              ? `<li>Access personalized learning paths</li>
          <li>Take assessments to identify your skill gaps</li>
          <li>Enroll in courses and webinars</li>
          <li>Connect with coaches for personalized guidance</li>`
              : userType === "coach"
                ? `<li>Connect with learners assigned to you</li>
          <li>Schedule and manage coaching sessions</li>
          <li>Track progress and provide feedback</li>
          <li>Access coaching resources and tools</li>`
                : `<li>Manage users and their permissions</li>
          <li>Configure learning content and assessments</li>
          <li>Track platform usage and analytics</li>
          <li>Administer all aspects of the platform</li>`
          }
        </ul>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.BASE_URL || "http://localhost:3000"}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Get Started Now</a>
        </div>
        <p>Please change your temporary password when you first log in to ensure your account security.</p>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
          <p style="font-size: 12px; color: #666; text-align: center;">
            If you have any questions or need assistance, please contact our support team.
          </p>
        </div>
      </div>
    `,
  }),
};

/**
 * Sends a registration confirmation email with a password setup link
 */
export async function sendRegistrationEmail(
  email: string,
  displayName: string,
  username: string,
  token: string,
  req?: any,
): Promise<boolean> {
  try {
    // Start with enhanced logging for debugging
    console.log(
      `[Email] Attempting to send registration email to ${email} for ${username}`,
    );

    // Generate reset link using the more robust base URL function
    const baseUrl = getBaseUrl(req);
    const resetLink = `${baseUrl}/reset-password?username=${encodeURIComponent(username)}&token=${encodeURIComponent(token)}`;

    console.log(`[Email] Using base URL: ${baseUrl} for registration email`);
    console.log(`[Email] Generated registration reset link: ${resetLink}`);

    // Get email template
    const template = emailTemplates.registration(
      displayName || username,
      resetLink,
    );

    // Set up timeout with Promise to prevent hanging
    const sendEmailPromise = new Promise<boolean>((resolve, reject) => {
      // Set a timeout to prevent hanging indefinitely
      const timeout = setTimeout(() => {
        reject(new Error("Email sending timed out after 30 seconds"));
      }, 30000);

      // Attempt to send the email
      transporter
        .sendMail({
          from:
            process.env.SMTP_USER ||
            process.env.EMAIL_FROM ||
            "noreply@a3cend.com",
          to: email,
          subject: template.subject,
          html: template.html,
        })
        .then((result) => {
          clearTimeout(timeout);
          resolve(true);
        })
        .catch((err) => {
          clearTimeout(timeout);
          reject(err);
        });
    });

    // Wait for the email to be sent
    await sendEmailPromise;

    console.log(`[Email] Registration email sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error("[Email] Error sending registration email:", error);
    // Log specific error details for debugging
    if (error instanceof Error) {
      console.error(`[Email] Error details: ${error.message}`);
      console.error(`[Email] Error stack: ${error.stack}`);
    }
    return false;
  }
}

/**
 * Utility function to determine the appropriate base URL
 * This function makes determining the base URL more robust for various deployment environments
 */
// function getBaseUrl(req?: any): string {
//   // If we have a request object with headers, try to construct the URL from it first
//   // This is most reliable for determining the current host
//   if (req && req.headers) {
//     const protocol = req.headers["x-forwarded-proto"] || req.protocol || "http";
//     const host = req.headers["x-forwarded-host"] || req.headers.host;
//     if (host) {
//       console.log(
//         `[Email] Detected URL from request headers: ${protocol}://${host}`,
//       );
//       return `${protocol}://${host}`;
//     }
//   }

//   // For Replit deployments, use the Replit domain
//   if (
//     process.env.REPLIT_DB_URL ||
//     (process.env.REPL_SLUG && process.env.REPL_OWNER)
//   ) {
//     let replitUrl;
//     if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
//       replitUrl = `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`;
//     } else {
//       // Extract from REPLIT_DB_URL if available
//       const match = process.env.REPLIT_DB_URL?.match(/^https?:\/\/([^\/]+)/);
//       if (match) {
//         replitUrl = `https://${match[1].replace("kv.replit.com", "replit.app")}`;
//       }
//     }

//     if (replitUrl) {
//       console.log(`[Email] Using Replit deployment URL: ${replitUrl}`);
//       return replitUrl;
//     }
//   }

//   // If BASE_URL environment variable is set and not an internal IP/localhost, use it
//   const envBaseUrl = process.env.BASE_URL;
//   if (
//     envBaseUrl &&
//     !envBaseUrl.includes("172.31.") &&
//     !envBaseUrl.includes("localhost") &&
//     !envBaseUrl.includes("127.0.0.1")
//   ) {
//     console.log(`[Email] Using BASE_URL environment variable: ${envBaseUrl}`);
//     return envBaseUrl;
//   }

//   // Fall back to the environment variable or localhost with default port
//   const fallbackUrl = envBaseUrl || "http://localhost:3000";
//   console.log(`[Email] Using fallback URL: ${fallbackUrl}`);
//   return fallbackUrl;
// }

/**
 * Sends a password reset email
 */
export async function sendPasswordResetEmail(
  email: string,
  displayName: string,
  username: string,
  token: string,
  req?: any,
): Promise<boolean> {
  try {
    // Start with enhanced logging for debugging
    console.log(
      `[Email] Attempting to send password reset email to ${email} for ${username}`,
    );

    // Generate reset link using the more robust base URL function
    const baseUrl = getBaseUrl(req);
    const resetLink = `${baseUrl}/reset-password?username=${encodeURIComponent(username)}&token=${encodeURIComponent(token)}`;

    console.log(`[Email] Using base URL: ${baseUrl} for password reset email`);
    console.log(`[Email] Generated reset link: ${resetLink}`);

    // Get email template
    const template = emailTemplates.passwordReset(
      displayName || username,
      resetLink,
    );

    const fromAddress =
      process.env.SMTP_USER ||
      process.env.EMAIL_FROM ||
      "noreply@a3cend.com";

    // Use SendGrid API directly so we can disable click tracking per-message.
    // The SMTP relay path cannot reliably disable tracking; the API can.
    if (process.env.SENDGRID_API_KEY) {
      const success = await sendEmail({
        to: email,
        from: fromAddress,
        subject: template.subject,
        html: template.html,
        // Disable click tracking so the reset link is never wrapped in a
        // SendGrid redirect URL (which can have SSL issues on the tracking subdomain)
        trackingSettings: {
          clickTracking: { enable: false, enableText: false },
          openTracking: { enable: false },
        },
      } as any);

      if (success) {
        console.log(`[Email] Password reset email sent successfully via SendGrid API to ${email}`);
        return true;
      }
      console.warn("[Email] SendGrid API send failed, falling back to SMTP");
    }

    // Fallback: SMTP transporter
    const sendEmailPromise = new Promise<boolean>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error("Email sending timed out after 30 seconds"));
      }, 30000);

      transporter
        .sendMail({
          from: fromAddress,
          to: email,
          subject: template.subject,
          html: template.html,
        })
        .then(() => { clearTimeout(timeout); resolve(true); })
        .catch((err) => { clearTimeout(timeout); reject(err); });
    });

    await sendEmailPromise;

    console.log(`[Email] Password reset email sent successfully via SMTP to ${email}`);
    return true;
  } catch (error) {
    console.error("[Email] Error sending password reset email:", error);
    if (error instanceof Error) {
      console.error(`[Email] Error details: ${error.message}`);
      console.error(`[Email] Error stack: ${error.stack}`);
    }
    return false;
  }
}

/**
 * Sends a welcome email to newly registered users
 */
export async function sendWelcomeEmail(
  email: string,
  userData: {
    username: string;
    displayName: string;
    userType: string;
  },
  req?: any,
): Promise<boolean> {
  try {
    // Start with enhanced logging for debugging
    console.log(
      `[Email] Attempting to send welcome email to ${email} for ${userData.username}`,
    );

    // Generate the login URL with the proper base URL
    const baseUrl = getBaseUrl(req);
    const loginUrl = `${baseUrl}/auth`;

    console.log(`[Email] Using base URL: ${baseUrl} for welcome email`);

    // Create a custom welcome template with the login URL
    const customTemplate = {
      subject: "Welcome to A3CEND Learning Platform",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="https://a3cend-kb.s3.ap-south-1.amazonaws.com/branding/a3cend-logo.png" alt="A3CEND Learning" style="max-width: 200px;">
          </div>
          <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning!</h2>
          <p>Hello ${userData.displayName || userData.username},</p>
          <p>Thank you for joining A3CEND Learning Platform. Your account has been successfully created as a <strong>${userData.userType}</strong>.</p>
          <p>With A3CEND, you can:</p>
          <ul style="margin-bottom: 20px;">
            ${
              userData.userType === "learner"
                ? `<li>Access personalized learning paths</li>
            <li>Take assessments to identify your skill gaps</li>
            <li>Enroll in courses and webinars</li>
            <li>Connect with coaches for personalized guidance</li>`
                : userData.userType === "coach"
                  ? `<li>Connect with learners assigned to you</li>
            <li>Schedule and manage coaching sessions</li>
            <li>Track progress and provide feedback</li>
            <li>Access coaching resources and tools</li>`
                  : `<li>Manage users and their permissions</li>
            <li>Configure learning content and assessments</li>
            <li>Track platform usage and analytics</li>
            <li>Administer all aspects of the platform</li>`
            }
          </ul>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${loginUrl}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Log In Now</a>
          </div>
          <p>You can log in with your username: <strong>${userData.username}</strong></p>
          <p>If the button above doesn't work, you can access the platform directly at: ${loginUrl}</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
            <p style="font-size: 12px; color: #666; text-align: center;">
              If you have any questions or need assistance, please contact our support team.
            </p>
          </div>
        </div>
      `,
    };

    // Set up timeout with Promise to prevent hanging
    const sendEmailPromise = new Promise<boolean>((resolve, reject) => {
      // Set a timeout to prevent hanging indefinitely
      const timeout = setTimeout(() => {
        reject(new Error("Email sending timed out after 30 seconds"));
      }, 30000);

      // Attempt to send the email
      transporter
        .sendMail({
          from:
            process.env.SMTP_USER ||
            process.env.EMAIL_FROM ||
            "noreply@a3cend.com",
          to: email,
          subject: customTemplate.subject,
          html: customTemplate.html,
        })
        .then((result) => {
          clearTimeout(timeout);
          resolve(true);
        })
        .catch((err) => {
          clearTimeout(timeout);
          reject(err);
        });
    });

    // Wait for the email to be sent
    await sendEmailPromise;

    console.log(`[Email] Welcome email sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error("[Email] Error sending welcome email:", error);
    // Log specific error details for debugging
    if (error instanceof Error) {
      console.error(`[Email] Error details: ${error.message}`);
      console.error(`[Email] Error stack: ${error.stack}`);
    }
    return false;
  }
}

/**
 * Sends an assessment invitation email to respondents
 */
export async function sendAssessmentInvitation(
  name: string,
  email: string,
  relationship: string,
  assessmentTitle: string,
  assesseeName: string,
  invitationLink: string,
): Promise<{ success: boolean; message?: string }> {
  try {
    const relationshipText =
      relationship.charAt(0).toUpperCase() + relationship.slice(1);

    // Send email
    const result = await transporter.sendMail({
      from:
        process.env.SMTP_USER || process.env.EMAIL_FROM || "noreply@a3cend.com",
      to: email,
      subject: `You've been invited to provide feedback for ${assesseeName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="https://a3cend-kb.s3.ap-south-1.amazonaws.com/branding/a3cend-logo.png" alt="A3CEND Learning" style="max-width: 200px;">
          </div>
          <h2 style="color: #333; text-align: center;">Assessment Invitation</h2>
          <p>Hello ${name},</p>
          <p>You have been invited as a <strong>${relationshipText}</strong> to provide feedback for <strong>${assesseeName}</strong> on the <strong>${assessmentTitle}</strong>.</p>
          <p>Your feedback is valuable and will help ${assesseeName} understand their strengths and areas for development.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${invitationLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Complete Assessment</a>
          </div>
          <p>If the button above doesn't work, you can also copy and paste the following link into your browser:</p>
          <p style="word-break: break-all; font-size: 14px;">${invitationLink}</p>
          <p>Thank you for your participation!</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
            <p style="font-size: 12px; color: #666; text-align: center;">
              This is an automated email, please do not reply to this message.
            </p>
          </div>
        </div>
      `,
    });

    console.log(
      `[Email] Assessment invitation sent to ${email} for ${assesseeName}`,
    );
    return { success: true };
  } catch (error) {
    console.error("[Email] Error sending assessment invitation:", error);
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Sends an assessment reminder email to respondents
 */
export async function sendAssessmentReminder(
  name: string,
  email: string,
  assessmentTitle: string,
  assesseeName: string,
  invitationLink: string,
): Promise<{ success: boolean; message?: string }> {
  try {
    // Send email
    const result = await transporter.sendMail({
      from:
        process.env.SMTP_USER || process.env.EMAIL_FROM || "noreply@a3cend.com",
      to: email,
      subject: `Reminder: Your feedback for ${assesseeName} is pending`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
          </div>
          <h2 style="color: #333; text-align: center;">Assessment Reminder</h2>
          <p>Hello ${name},</p>
          <p>This is a friendly reminder that your feedback for <strong>${assesseeName}</strong> on the <strong>${assessmentTitle}</strong> is still pending.</p>
          <p>Your feedback is valuable and will help ${assesseeName} understand their strengths and areas for development.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${invitationLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Complete Assessment</a>
          </div>
          <p>If the button above doesn't work, you can also copy and paste the following link into your browser:</p>
          <p style="word-break: break-all; font-size: 14px;">${invitationLink}</p>
          <p>Thank you for your participation!</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
            <p style="font-size: 12px; color: #666; text-align: center;">
              This is an automated email, please do not reply to this message.
            </p>
          </div>
        </div>
      `,
    });

    console.log(
      `[Email] Assessment reminder sent to ${email} for ${assesseeName}`,
    );
    return { success: true };
  } catch (error) {
    console.error("[Email] Error sending assessment reminder:", error);
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
/**
 * Sends an assessment reminder email to respondents
 */
export async function sendSessionFeedbackEmail(
  name: string,
  email: string,
  topic: string,
  notes: string,
  feedbackLink: string,
): Promise<{ success: boolean; message?: string }> {
  try {
    const emailSubject = `Send your feedback - ${topic} `;

    // HTML email content
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0f766e;">Feedback for the Session: ${topic || ""}</h2>

        <!-- Meeting details -->
        <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #0f766e;">
          <p style="margin-top: 0;"><strong>Your feedback is valuable and will help us provide you with the best experience.</strong></p>
          <p>${notes || ""}</p>
        </div>



        <!-- Location and join meeting info -->
        <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0;">


          <div style="margin-top: 15px;">
            <a href="${feedbackLink}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
              Send Feedback
            </a>
            <p style="font-size: 12px; color: #666; margin-top: 5px;">
              Or copy this link: <a href="${feedbackLink}" style="color: #0f766e; word-break: break-all;">${feedbackLink}</a>
            </p>

        </div>

        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This email was sent from the Learning Management System.<br>
          Please mark this sender as safe to ensure you receive future communications.
        </p>
      </div>`;

    // Plain text version for non-HTML email clients
    const textContent = `
      ====== FEEDBACK FOR THE SESSION: ${topic || ""} ======

    Please provide your feedback. Your feedback is valuable and will help us provide you with the best experience.

      Description:
      ${notes || ""}


      NOTE: This is an automated email, please do not reply to this message.
`;
    // Send email
    const result = await transporter.sendMail({
      from:
        process.env.SMTP_USER || process.env.EMAIL_FROM || "noreply@a3cend.com",
      to: email,
      subject: emailSubject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
          </div>
          <h2 style="color: #333; text-align: center;">Feedback for the Session: ${topic || ""}</h2>
          <p>Hello ${name},</p>
          <p>Please share your feedback.</p>
          <p>Your feedback is valuable and will help us provide you with the best experience.</p>
          <p>${notes || ""}</p>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${feedbackLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Send Feedback</a>
          </div>
          <p>If the button above doesn't work, you can also copy and paste the following link into your browser:</p>
          <p style="word-break: break-all; font-size: 14px;">${feedbackLink}</p>
          <p>Thank you for your participation!</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
            <p style="font-size: 12px; color: #666; text-align: center;">
              This is an automated email, please do not reply to this message.
            </p>
          </div>
        </div>
      `,
      text: textContent,
    });
    console.log("session feedback", result);
    console.log(`[Email] session feedback email sent to ${email} for ${topic}`);
    return { success: true, message: "Email sent successfully" };
  } catch (error) {
    console.error("[Email] Error sending feedback email:", error);
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Sends an email to the coachee when a new assessment is assigned to them
 */
export const sendAssessmentAssignedEmailToCoachee = async ({
  coacheeEmail,
  coacheeName,
  coachName,
  assessmentTitle,
  dueDate,
  assessmentLink,
}) => {
  const emailSubject = `You've been assigned a new assessment on A3cend`;

  const textContent = `Hi${coacheeName ? ` ${coacheeName}` : ""},\n\nYou have been assigned a new assessment titled "${assessmentTitle}" on A3cend${coachName ? ` by <strong>${coachName}</strong>` : ""}.\n\nPlease complete it by ${dueDate ? fancyDateFormat(dueDate) : "your convenience"}.\nStart now: ${assessmentLink}`;

  const htmlContent = emailContentTemplate.layoutTemplate(`
    <p>Hello${coacheeName ? ` ${coacheeName}` : ""},</p>
    <p>You have been assigned a new assessment titled "${assessmentTitle}" on A3cend${coachName ? ` by <strong>${coachName}</strong>` : ""}.</p>

    <p>
   Please complete it by ${dueDate ? fancyDateFormat(dueDate) : "your convenience"}
    </p>

    <div style="margin-top: 15px; display: flex; flex-direction: column; align-items: center;">
      <a href="${assessmentLink}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
        Start Assessment
      </a>
     ${
       process.env.NODE_ENV === "production"
         ? `<p style="font-size: 12px; color: #666; margin-top: 5px;">
        Or copy this link: <a href="${assessmentLink}" style="color: #0f766e; word-break: break-all;">${assessmentLink}</a>
      </p>`
         : ""
     }
    </div>

  `);

  const EMAIL_FROM = process.env.NO_REPLY_EMAIL || "noreply@a3cend.com";

  const emailPayload = {
    to: coacheeEmail,
    from: { name: "A3cend Portal", email: EMAIL_FROM },
    subject: emailSubject,
    text: textContent,
    html: htmlContent,
  };

  return await sendEmail(emailPayload);
};

export const sendInviteEmailToCoachee = async ({
  inviteId,
  email,
  coachName,
  coachId,
  name,
  message,
}) => {
  const baseUrl = getBaseUrl();
  const inviteLink = `${baseUrl}/learner/invite/${inviteId}`;
  // convertDevUrltoProdUrl(`${baseUrl}/learner/invite/${inviteId}`);
  const linkHtml =
    process.env.NODE_ENV !== "development"
      ? ` <p style="font-size: 12px; color: #666; margin-top: 5px;">Or copy this link: <a href="${inviteLink}" style="color: #0f766e; word-break: break-all;">${inviteLink}</a></p>`
      : "";

  const emailSubject = `Coach ${coachName} has invited you to join the A3cend portal`;
  const textContent = `Coach ${coachName} has invited you to join the A3cend portal.\nAccept your invitation: ${inviteLink}`;
  const htmlContent = emailContentTemplate.layoutTemplate(`
                                                     <p>Hello${name ? ` ${name}` : ""},</p>
                                                     <p><strong>Coach ${coachName}</strong> has invited you to join the A3cend portal.</p>
                                                     ${message ? `<p>Message from coach: <em>${message}</em></p>` : ""}


                                                     <div style="margin-top: 15px; display: flex; flex; flex-direction:column; justify-items:center; align-items: center;">
                                                       <a href="${inviteLink}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
                                                         Accept Invite
                                                       </a>

                                                         ${linkHtml}

                                                     </div>
                                                   `);

  const emailTo = email;
  const EMAIL_FROM = process.env.NO_REPLY_EMAIL || "noreply@a3cend.com";

  const emailPayload = {
    to: emailTo,
    from: { name: "A3cend Portal", email: EMAIL_FROM },
    subject: emailSubject,
    text: textContent,
    html: htmlContent,
  };

  return await sendEmail(emailPayload);
};
export const sendRecommendationInviteEmail = async ({
  coachName,
  coachProfileUrl,
  email,
  name,
  message,
}:{
  coachName: string;
  coachProfileUrl: string;
  email: string;
  name: string;
  message: string
}) => {
  // convertDevUrltoProdUrl(`${baseUrl}/learner/invite/${inviteId}`);
  const linkHtml =
    process.env.NODE_ENV !== "development"
      ? ` <p style="font-size: 12px; color: #666; margin-top: 5px;">Or copy this link: <a href="${coachProfileUrl}" style="color: #0f766e; word-break: break-all;">${coachProfileUrl}</a></p>`
      : "";

  const emailSubject = `${coachName} has invited you to recommend him.`;
  const textContent = `${coachName} has invited you to recommend him on the A3cend portal.\nYour feedback will help highlight his strengths and contributions. Write a recommendation: ${coachProfileUrl}`;
  const htmlContent = emailContentTemplate.layoutTemplate(`
                                                     <p>Hello${name ? ` ${name}` : ""},</p>
                                                     <p><strong>${coachName}</strong> has invited you to recommend him on the A3cend portal. Your feedback will help highlight his strengths and contributions.</p>
                                                     ${message ? `<p>Message from ${coachName}: <em>${message}</em></p>` : ""}


                                                     <div style="margin-top: 15px; display: flex; flex; flex-direction:column; justify-items:center; align-items: center;">
                                                       <a href="${coachProfileUrl}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
                                                         Write a recommendation
                                                       </a>

                                                         ${linkHtml}

                                                     </div>
                                                   `);

  const emailTo = email;
  const EMAIL_FROM = process.env.NO_REPLY_EMAIL || "noreply@a3cend.com";

  const emailPayload = {
    to: emailTo,
    from: { name: "A3cend Portal", email: EMAIL_FROM },
    subject: emailSubject,
    text: textContent,
    html: htmlContent,
  };

  return await sendEmail(emailPayload);
};
export const sendInviteAcceptedEmailToCoach = async ({
  learnerName,
  coachName,
  coachEmail,
}) => {
  try {
    const baseUrl = getBaseUrl();
    const coachDashboardLink = `${baseUrl}/coach-dashboard?tab=coachees`;
    const emailSubject = `${learnerName} has accepted your invite.`;
    const textContent = `${learnerName} has accepted your invite and is now assigned to you as a coachee`;
    const htmlBody = `
       <p>Hello${coachName ? ` ${coachName}` : ""},</p>
       <p><strong>${learnerName}</strong> has accepted your invite and is now assigned to you as a coachee.</p>
       <p>You can now view their profile, schedule sessions, and start guiding them through their journey on A3cend Portal.</p>

       <div style="margin-top: 15px; display: flex; flex-direction: column; align-items: center;">
         <a href="${coachDashboardLink}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
           View Coachees
         </a>

       </div>

       `;
    const htmlContent = emailContentTemplate.layoutTemplate(htmlBody);

    const emailTo = coachEmail;
    const EMAIL_FROM = process.env.NO_REPLY_EMAIL || "noreply@a3cend.com";

    const emailPayload = {
      to: emailTo,
      from: { name: "A3cend Portal", email: EMAIL_FROM },
      subject: emailSubject,
      text: textContent,
      html: htmlContent,
    };

    return await sendEmail(emailPayload);
  } catch (e) {
    console.error("failed to send invited accepted email to coach", e);
  }
};
export const sendReportSharedEmailToCoach = async (
  learnerName,
  coachName,
  coachEmail,
  reportLink,
) => {
  try {
     const emailSubject = `${learnerName||"Learner"} has shared assessment report.`;
    const textContent = `${learnerName||"Learner"} has shared his assessment report.`;
    const htmlBody = `
       <p>Hello${coachName ? ` ${coachName}` : ""},</p>
       <p><strong>${learnerName||"Learner"}</strong> has shared his  assessment report.</p>
       

       <div style="margin-top: 15px; display: flex; flex-direction: column; align-items: center;">
         <a href="${reportLink}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
           View Report
         </a>

       </div>

       `;
    const htmlContent = emailContentTemplate.layoutTemplate(htmlBody);

    const emailTo = coachEmail;
    const EMAIL_FROM = process.env.NO_REPLY_EMAIL || "noreply@a3cend.com";

    const emailPayload = {
      to: emailTo,
      from: { name: "A3cend Portal", email: EMAIL_FROM },
      subject: emailSubject,
      text: textContent,
      html: htmlContent,
    };

    return await sendEmail(emailPayload);
  } catch (e) {
    console.error("failed to send invited accepted email to coach", e);
  }
};
const EMAIL_FROM = process.env.NO_REPLY_EMAIL || "noreply@a3cend.com";
export const sendNoRecentSessionReminderEmailsToCoachee = async (email: string, name: string) => {
  const emailSubject = `Let’s book your next coaching session`
  const url = getBaseUrl()+'/coaching/sessions';
  const textContent = `Hi ${name||''},\n\nWe noticed you haven’t booked a coaching session in a while. We're here to help you stay on track!\n\nBook your next session now: ${url}`
  const htmlContent =  `<p>Hi ${name||''},</p>
     <p>We noticed you haven’t booked a coaching session in a while. We're here to help you stay on track!</p>

      <div style="margin-top: 15px; display: flex; flex-direction: column; align-items: center;">
        <a href="${url}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
          Book session
        </a></div>
     `
    
  return sendEmail({
    to: email,
    subject: emailSubject,
    from: { name: "A3cend Portal", email: EMAIL_FROM },
    text:textContent,
    html:emailContentTemplate.layoutTemplate(htmlContent),
  });
};

export const sendAssessmentCompletedEmailToCoach = async (
  learnerName,
  coachName,
  coachEmail,
  assessmentLink,
  assessmentTitle
) => {
  try {
     const emailSubject = `${learnerName||'Learner'} has shared assessment report.`;
    const textContent = `${learnerName||'Learner'} has completed the assessment${assessmentTitle? ` titled ${assessmentTitle}`:''}.`;
    const htmlBody = `
       <p>Hello${coachName ? ` ${coachName}` : ""},</p>
       <p><strong>${learnerName||'Learner'}</strong> has completed the assessment${assessmentTitle? ` titled ${assessmentTitle}`:''}.</p>
       

       <div style="margin-top: 15px; display: flex; flex-direction: column; align-items: center;">
         <a href="${assessmentLink}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
           View Assessment
         </a>

       </div>

       `;
    const htmlContent = emailContentTemplate.layoutTemplate(htmlBody);

    const emailTo = coachEmail;
  

    const emailPayload = {
      to: emailTo,
      from: { name: "A3cend Portal", email: EMAIL_FROM },
      subject: emailSubject,
      text: textContent,
      html: htmlContent,
    };

    return await sendEmail(emailPayload);
  } catch (e) {
    console.error("failed to send invited accepted email to coach", e);
  }
};
export const sendInviteAcceptedEmailToCoachee = async ({
  learnerName,
  learnerEmail,
  coachName,
}) => {
  try {
    const baseUrl = getBaseUrl();
    const dashboardLink = baseUrl;
    const emailSubject = `You've been assigned to coach ${coachName}`;
    const textContent = `Hello ${learnerName ? ` ${learnerName}` : ""},\n\nGreat news — you’ve been successfully assigned to coach ${coachName} on A3cend Portal. ${coachName} is excited to begin working with you!`;

    const htmlBody = `
       <p>Hello ${learnerName ? `${learnerName}` : ""},</p>
           <p>Great news — you’ve been successfully assigned to <strong>Coach ${coachName}</strong> on A3cend Portal.</p>
           <p>${coachName} is excited to begin working with you.</p>

               <p>You can now schedule sessions, access shared resources, and track your progress in your dashboard.</p>

               <div style="margin-top: 15px; display: flex; flex-direction: column; align-items: center;">
                 <a href="${dashboardLink}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
                   Go to Dashboard
                 </a>

               </div>
`;
    const htmlContent = emailContentTemplate.layoutTemplate(htmlBody);

    const emailTo = learnerEmail;
    const EMAIL_FROM = process.env.NO_REPLY_EMAIL || "noreply@a3cend.com";

    const emailPayload = {
      to: emailTo,
      from: { name: "A3cend Portal", email: EMAIL_FROM },
      subject: emailSubject,
      text: textContent,
      html: htmlContent,
    };

    return await sendEmail(emailPayload);
  } catch (e) {
    console.error("failed to send invite accepted email to coachee", e);
  }
};
