/**
 * Enhanced multi-provider email service
 * This module provides a failover mechanism that attempts to send emails using the primary
 * email provider (SendGrid) and falls back to secondary providers (Gmail, then Office 365) if the primary attempt fails.
 */

import nodemailer from "nodemailer";
import Mail from "nodemailer/lib/mailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { Request } from "express";
import { emailTemplates } from "./email-templates";
import { sendEmail as sendGridEmail } from "./sendgrid";
import { getBaseUrl } from "./url-helper";
// Function to get base URL from request or default
// function getBaseUrl(req?: Request): string {
//   // If BASE_URL environment variable is set, use it as the highest priority
//   if (process.env.BASE_URL) {
//     console.log(
//       `[Email] Using BASE_URL environment variable: ${process.env.BASE_URL}`,
//     );
//     return process.env.BASE_URL;
//   }

//   // If we have a request object, extract the base URL from it - this is important for getting the actual deployed domain
//   if (req) {
//     const protocol = req.headers["x-forwarded-proto"] || "http";
//     const host = req.headers.host || "localhost:5000";
//     const baseUrl = `${protocol}://${host}`;
//     console.log(`[Email] Using request headers for base URL: ${baseUrl}`);
//     return baseUrl;
//   }

//   // Check if running in Replit environment
//   if (process.env.REPL_ID && process.env.REPL_SLUG) {
//     // Use REPLIT_DOMAINS as the primary source of truth for Replit domains
//     if (process.env.REPLIT_DOMAINS) {
//       return `https://${process.env.REPLIT_DOMAINS}`;
//     }

//     // Use REPLIT_SLUG and REPL_OWNER for workspace URL
//     if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
//       return `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`;
//     }
//   }

//   // Default fallback for local development
//   console.log(`[Email] Using fallback URL: http://localhost:5000`);
//   return "http://localhost:5000";
// }

// Email configuration for Gmail (primary provider)
const gmailConfig = {
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.GMAIL_USER || "", // nirmalya@smartgenlearn.com
    pass: process.env.GMAIL_APP_PASSWORD || "",
  },
  tls: {
    rejectUnauthorized: false,
  },
  connectionTimeout: 30000,
  debug: true,
};

// Email configuration for Office 365 (backup provider)
const office365Config = {
  host: process.env.SMTP_HOST || "smtp.office365.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || "", // nirmalya.sengupta@a3cend.com
    pass: process.env.SMTP_PASSWORD || "",
  },
  tls: {
    ciphers: "SSLv3",
    rejectUnauthorized: false,
  },
  connectionTimeout: 30000,
  debug: true,
};

// Create Office 365 transport
const office365Transport = nodemailer.createTransport(office365Config);

// Create Gmail transport
const gmailTransport = nodemailer.createTransport(gmailConfig);

// Standard mail options
interface MailOptions extends Mail.Options {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Multi-provider email service
 * Attempts to send emails using the primary provider and falls back to secondary provider if needed
 */
export class MultiProviderEmail {
  /**
   * Sends an email using the multi-provider system with fallback
   * Priority order: SendGrid (primary) -> Gmail (first fallback) -> Office 365 (second fallback)
   */
  static async sendEmail(mailOptions: MailOptions): Promise<boolean> {
    try {
      // Set sender information
      mailOptions = {
        ...mailOptions,
        from: {
          name: "A3CEND Learning Portal",
          address:
            process.env.GMAIL_USER ||
            process.env.SMTP_USER ||
            "noreply@a3cend.com",
        },
        // Add common headers for improved deliverability
        headers: {
          "X-Priority": "1",
          "X-MSMail-Priority": "High",
          Importance: "High",
          "X-Mailer": "A3CEND Learning Portal",
          "Message-ID": `<${Math.random().toString(36).substring(2, 12)}-${Date.now()}@a3cend.com>`,
          "List-Unsubscribe": "<mailto:unsubscribe@a3cend.com>",
        },
      };

      // First attempt: SendGrid (primary provider)
      try {
        if (process.env.SENDGRID_API_KEY) {
          console.log(
            `[Email] Attempting to send email via SendGrid (primary provider)`,
          );

          // Ensure 'from' is properly typed for SendGrid
          const fromAddress =
            typeof mailOptions.from === "string"
              ? mailOptions.from
              : {
                  name: mailOptions.from.name || "A3CEND Learning Portal",
                  address: mailOptions.from.address || "noreply@a3cend.com",
                };

          // Convert headers to a simple Record<string, string> if they exist
          const headers: Record<string, string> = {};
          if (mailOptions.headers) {
            Object.keys(mailOptions.headers).forEach((key) => {
              const value = mailOptions.headers?.[key];
              if (typeof value === "string") {
                headers[key] = value;
              }
            });
          }

          const sendgridResult = await sendGridEmail({
            to: mailOptions.to,
            from: fromAddress,
            subject: mailOptions.subject,
            text: mailOptions.text || "",
            html: mailOptions.html,
            headers: headers,
            // SendGrid supports attachments in a compatible format
            attachments: mailOptions.attachments,
          });

          if (sendgridResult) {
            console.log(`[Email] Email sent successfully via SendGrid`);
            return true;
          }

          console.log(
            `[Email] SendGrid email sending returned false, trying Gmail fallback`,
          );
        } else {
          console.log(
            `[Email] SendGrid API key not configured, trying Gmail fallback`,
          );
        }
      } catch (error) {
        console.log(
          `[Email] SendGrid email sending failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
        console.log(`[Email] Trying Gmail fallback`);
      }

      // Second attempt: Gmail (first fallback provider)
      try {
        if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
          console.log(
            `[Email] Attempting to send email via Gmail (first fallback)`,
          );

          // Override the from address with Gmail address
          const gmailOptions = {
            ...mailOptions,
            from: {
              name: "A3CEND Learning Portal",
              address: process.env.GMAIL_USER,
            },
            // Add Gmail-specific headers for improved deliverability
            headers: {
              ...mailOptions.headers,
              "X-Google-Smtp-Source": "A3CEND Learning Portal",
              "Feedback-ID": `${Math.random().toString(36).substring(2, 12)}:A3CEND:Gmail`,
            },
          };

          const gmailResult = await gmailTransport.sendMail(gmailOptions);
          console.log(
            `[Email] Email sent successfully via Gmail fallback with ID: ${gmailResult.messageId}`,
          );
          return true;
        } else {
          console.log(
            `[Email] Gmail not configured, trying Office 365 fallback`,
          );
        }
      } catch (error) {
        console.log(
          `[Email] Gmail email sending failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
        console.log(`[Email] Trying Office 365 fallback`);
      }

      // Third attempt: Office 365 (second fallback provider)
      try {
        if (process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
          console.log(
            `[Email] Attempting to send email via Office 365 (second fallback)`,
          );

          const office365Result =
            await office365Transport.sendMail(mailOptions);
          console.log(
            `[Email] Email sent successfully via Office 365 fallback with ID: ${office365Result.messageId}`,
          );
          return true;
        } else {
          console.error("[Email] No email providers configured successfully");
          return false;
        }
      } catch (error) {
        console.error(
          `[Email] Office 365 fallback email sending failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
        console.error("[Email] All email providers failed");
        return false;
      }
    } catch (error) {
      console.error(
        `[Email] Email sending completely failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      return false;
    }
  }

  /**
   * Sends a password reset email
   */
  static async sendPasswordResetEmail(
    email: string,
    name: string,
    username: string,
    token: string,
    req: Request,
  ): Promise<boolean> {
    try {
      // Log request information for debugging
      console.log(`[Email] Password reset email request info:`, {
        headers: req.headers
          ? {
              host: req.headers.host,
              "x-forwarded-proto": req.headers["x-forwarded-proto"],
              "x-forwarded-host": req.headers["x-forwarded-host"],
            }
          : "No headers",
        originalUrl: req.originalUrl || "No originalUrl",
        protocol: req.protocol || "No protocol",
      });

      const baseUrl = getBaseUrl(req);
      console.log(
        `[Email] Base URL determined for password reset email: ${baseUrl}`,
      );

      const resetLink = `${baseUrl}/reset-password?username=${encodeURIComponent(username)}&token=${encodeURIComponent(token)}`;
      console.log(`[Email] Generated reset link: ${resetLink}`);

      const template = emailTemplates.passwordReset(name, resetLink);

      const mailOptions: MailOptions = {
        to: email,
        from: {
          name: "A3CEND Learning Portal",
          email: process.env.EMAIL_FROM || "noreply@a3cend.com",
        },
        subject: "Reset Your A3CEND Learning Portal Password",
        html: template.html,
        text: `Hello ${name},\n\nWe received a request to reset your password for your A3CEND Learning Portal account. To complete the reset process, please visit this link: ${resetLink}\n\nIf you did not request a password reset, you can safely ignore this email.\n\nRegards,\nA3CEND Learning Portal Team`,
      };
      const result = await sendGridEmail({
        ...mailOptions,
        trackingSettings: {
          clickTracking: { enable: false, enableText: false },
          openTracking: { enable: false },
        },
      } as any);

      if (result) {
        console.log(
          `[Email] Password reset email sent successfully to ${email}`,
        );
      } else {
        console.error(
          `[Email] Failed to send password reset email to ${email}`,
        );
      }

      return result;
    } catch (error) {
      console.error(
        `[Email] Error sending password reset email: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      return false;
    }
  }

  /**
   * Sends a welcome email to new users
   */
  static async sendWelcomeEmail(
    email: string,
    name: string,
    username: string,
    req: Request,
  ): Promise<boolean> {
    try {
      // Log request information for debugging
      console.log(`[Email] Welcome email request info:`, {
        headers: req.headers
          ? {
              host: req.headers.host,
              "x-forwarded-proto": req.headers["x-forwarded-proto"],
              "x-forwarded-host": req.headers["x-forwarded-host"],
            }
          : "No headers",
        originalUrl: req.originalUrl || "No originalUrl",
        protocol: req.protocol || "No protocol",
      });

      const baseUrl = getBaseUrl(req);
      console.log(`[Email] Base URL determined for welcome email: ${baseUrl}`);

      // Use /auth endpoint for login (not /login)
      const loginLink = `${baseUrl}/auth`;
      console.log(`[Email] Generated login link: ${loginLink}`);

      const template = emailTemplates.welcome(name, loginLink);

      const mailOptions: MailOptions = {
        to: email,
        subject: "Welcome to A3CEND Learning Portal",
        from: {
          name: "A3CEND Learning Portal",
          email: process.env.EMAIL_FROM || "noreply@a3cend.com",
        },
        html: template.html,
        text: `Hello ${name},\n\nThank you for joining A3CEND Learning Platform. We're excited to have you on board!\n\nYour account has been successfully created, and you can now access all our learning resources, courses, and features.\n\nLog in to your account here: ${loginLink}\n\nYou can log in using the credentials you provided during registration.\n\nIf you have any questions or need assistance, please don't hesitate to contact our support team.\n\nRegards,\nA3CEND Learning Portal Team`,
      };
      // const result = await this.sendEmail(mailOptions);
      const result = await sendGridEmail(mailOptions);

      if (result) {
        console.log(`[Email] Welcome email sent successfully to ${email}`);
      } else {
        console.error(`[Email] Failed to send welcome email to ${email}`);
      }

      return result;
    } catch (error) {
      console.error(
        `[Email] Error sending welcome email: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      return false;
    }
  }

  /**
   * Sends a registration email with password reset link
   */
  static async sendRegistrationEmail(
    email: string,
    displayName: string,
    username: string,
    token: string,
    req?: Request,
  ): Promise<boolean> {
    try {
      // Log request information for debugging
      console.log(`[Email] Registration email request info:`, {
        headers: req?.headers
          ? {
              host: req.headers.host,
              "x-forwarded-proto": req.headers["x-forwarded-proto"],
              "x-forwarded-host": req.headers["x-forwarded-host"],
            }
          : "No headers",
        originalUrl: req?.originalUrl || "No originalUrl",
        protocol: req?.protocol || "No protocol",
      });

      const baseUrl = getBaseUrl(req);
      console.log(
        `[Email] Base URL determined for registration email: ${baseUrl}`,
      );

      const resetLink = `${baseUrl}/reset-password?username=${encodeURIComponent(username)}&token=${encodeURIComponent(token)}`;
      console.log(`[Email] Generated reset link: ${resetLink}`);

      const template = emailTemplates.registration(
        displayName || username,
        resetLink,
      );

      const mailOptions: MailOptions = {
        to: email,
        subject:
          "Welcome to A3CEND Learning Platform - Complete Your Registration",
        from: {
          name: "A3CEND Learning Portal",
          email: process.env.EMAIL_FROM || "noreply@a3cend.com",
        },
        html: template.html,
        text: `Hello ${displayName || username},\n\nThank you for registering with A3CEND Learning Platform. We're excited to have you join our community of learners and professionals.\n\nTo ensure the security of your account, please set up a secure password by visiting this link: ${resetLink}\n\nThis link will expire in 24 hours for security reasons.\n\nRegards,\nA3CEND Learning Portal Team`,
      };

      // const result = await this.sendEmail(mailOptions);
      const result = await sendGridEmail(mailOptions);

      if (result) {
        console.log(`[Email] Registration email sent successfully to ${email}`);
      } else {
        console.error(`[Email] Failed to send registration email to ${email}`);
      }

      return result;
    } catch (error) {
      console.error(
        `[Email] Error sending registration email: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      return false;
    }
  }

  /**
   * Sends an assessment respondent email
   */
  static async sendRespondentEmail(
    email: string,
    subject: string,
    assessmentLink: string,
  ): Promise<boolean> {
    try {
      // Log link information for debugging
      console.log(
        `[Email] Assessment respondent email using link: ${assessmentLink}`,
      );

      const template = emailTemplates.respondentRequest(assessmentLink);

      const mailOptions: MailOptions = {
        to: email,
        subject: subject || "A3CEND Learning - 360 Assessment Request",
        from: {
          name: "A3CEND Learning Portal",
          email: process.env.EMAIL_FROM || "noreply@a3cend.com",
        },
        html: template.html,
        text: `Hello,\n\nYou have been invited to provide feedback as part of a 360-degree assessment on the A3CEND Learning Platform.\n\nYour feedback is invaluable to the professional development of your colleague. Please use this link to complete the assessment: ${assessmentLink}\n\nYour responses will remain confidential and will be used solely for professional development purposes.\n\nRegards,\nA3CEND Learning Portal Team`,
      };
      const result = await sendGridEmail(mailOptions);

      // const result = await this.sendEmail(mailOptions);

      if (result) {
        console.log(`[Email] Respondent email sent successfully to ${email}`);
      } else {
        console.error(`[Email] Failed to send respondent email to ${email}`);
      }

      return result;
    } catch (error) {
      console.error(
        `[Email] Error sending respondent email: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      return false;
    }
  }

  /**
   * Sends a coaching session notification email
   */
  static async sendCoachingSessionEmail(
    email: string,
    subject: string,
    sessionDetails: any,
  ): Promise<boolean> {
    try {
      // Log session details for debugging
      console.log(`[Email] Sending coaching session email with details:`, {
        title: sessionDetails.title || "New Session",
        startTime: sessionDetails.startTime
          ? new Date(sessionDetails.startTime).toLocaleString()
          : "To be determined",
        location: sessionDetails.location || "Virtual Meeting",
        hasMeetingLink: !!sessionDetails.meetingLink,
      });

      if (sessionDetails.meetingLink) {
        console.log(
          `[Email] Coaching session meeting link: ${sessionDetails.meetingLink}`,
        );
      }

      const template = emailTemplates.coachingSession(sessionDetails);

      const mailOptions: MailOptions = {
        to: email,
        subject:
          subject ||
          `A3CEND Learning - Coaching Session: ${sessionDetails.title || "New Session"}`,
        from: {
          name: "A3CEND Learning Portal",
          email: process.env.EMAIL_FROM || "noreply@a3cend.com",
        },
        html: template.html,
        text: `Hello,\n\nYou have a coaching session scheduled through the A3CEND Learning Platform.\n\nSession Details:\nTitle: ${sessionDetails.title || "Coaching Session"}\nDate & Time: ${sessionDetails.startTime ? new Date(sessionDetails.startTime).toLocaleString() : "To be determined"}\nLocation: ${sessionDetails.location || "Virtual Meeting"}\n${sessionDetails.meetingLink ? `Meeting Link: ${sessionDetails.meetingLink}` : ""}\n${sessionDetails.notes ? `Notes: ${sessionDetails.notes}` : ""}\n\nIf you need to reschedule or have any questions, please contact your coach or administrator.\n\nRegards,\nA3CEND Learning Portal Team`,
      };

      // const result = await this.sendEmail(mailOptions);
      const result = await sendGridEmail(mailOptions);

      if (result) {
        console.log(
          `[Email] Coaching session email sent successfully to ${email}`,
        );
      } else {
        console.error(
          `[Email] Failed to send coaching session email to ${email}`,
        );
      }

      return result;
    } catch (error) {
      console.error(
        `[Email] Error sending coaching session email: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      return false;
    }
  }
}

export default MultiProviderEmail;
