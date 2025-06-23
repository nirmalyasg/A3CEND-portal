/**
 * Email testing routes
 * Provides endpoints for testing email functionality
 */

import express, { Request, Response, Router } from "express";
import { MultiProviderEmail } from "../utils/multi-provider-email";
import { sendEmail, sendEmail as sendGridEmail } from "../utils/sendgrid";
import sgMail from "@sendgrid/mail";
import dotenv from "dotenv";
import ejs from "ejs";
import fs from "fs";
import {
  generateConsistentEventUid,
  generateICalendarEvent,
  generateICalendarEventFromFile,
  sendCalendarInvite,
} from "server/utils/calendar";
import { createEmailTransporter } from "server/utils/email";
import { CalendarEvent } from "server/types";
import ical from "ical-generator";
import path from "path";
dotenv.config();
const router: Router = express.Router();

// Route to send a test email
router.post("/send-email", async (req: Request, res: Response) => {
  // Check if user is authenticated
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized - You must be logged in to use this endpoint",
    });
  }
  try {
    const { email, subject, message } = req.body;

    if (!email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: "Email, subject, and message are required",
      });
    }

    // Create HTML content
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
        <h2>${subject}</h2>
        <p>${message}</p>
        <p style="margin-top: 20px; font-size: 12px; color: #666;">
          This is a test email sent from the A3CEND Learning Platform at ${new Date().toISOString()}
        </p>
      </div>
    `;

    // Send the email
    console.log(`[Email Test] Sending test email to ${email}`);

    // Using raw email sending to test the provider order
    const emailResult = await MultiProviderEmail.sendEmail({
      to: email,
      subject: subject,
      html: htmlContent,
      text: message,
    });

    if (emailResult) {
      console.log(`[Email Test] Email sent successfully to ${email}`);
      return res.status(200).json({
        success: true,
        message: "Test email sent successfully",
        details: {
          provider:
            "Using configured provider order: SendGrid primary, Gmail fallback, Office 365 second fallback",
          email: email,
          time: new Date().toISOString(),
        },
      });
    } else {
      console.error(`[Email Test] Failed to send email to ${email}`);
      return res.status(500).json({
        success: false,
        message: "Failed to send test email",
      });
    }
  } catch (error) {
    console.error(
      "[Email Test] Error:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return res.status(500).json({
      success: false,
      message: "Error sending test email",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Route to test SendGrid directly
router.post("/send-sendgrid", async (req: Request, res: Response) => {
  // Check if user is authenticated
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized - You must be logged in to use this endpoint",
    });
  }
  try {
    const { email, subject, message } = req.body;

    if (!email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: "Email, subject, and message are required",
      });
    }

    // Create HTML content
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
        <h2>SendGrid Direct Test: ${subject}</h2>
        <p>${message}</p>
        <p style="margin-top: 20px; font-size: 12px; color: #666;">
          This is a test email sent directly via SendGrid from the A3CEND Learning Platform at ${new Date().toISOString()}
        </p>
      </div>
    `;

    // Send the email via SendGrid directly
    console.log(`[SendGrid Test] Sending test email to ${email}`);

    // Using SendGrid directly to test
    const emailResult = await sendGridEmail({
      to: email,
      from: {
        name: "A3CEND Learning Portal",
        address: "noreply@a3cend.com",
      },
      subject: `SendGrid Direct: ${subject}`,
      html: htmlContent,
      text: message,
    });

    if (emailResult) {
      console.log(`[SendGrid Test] Email sent successfully to ${email}`);
      return res.status(200).json({
        success: true,
        message: "SendGrid test email sent successfully",
        details: {
          provider: "SendGrid direct (bypassing multi-provider system)",
          email: email,
          time: new Date().toISOString(),
        },
      });
    } else {
      console.error(`[SendGrid Test] Failed to send email to ${email}`);
      return res.status(500).json({
        success: false,
        message: "Failed to send SendGrid test email",
      });
    }
  } catch (error) {
    console.error(
      "[SendGrid Test] Error:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return res.status(500).json({
      success: false,
      message: "Error sending SendGrid test email",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});
sgMail.setApiKey(process.env.SENDGRID_API_KEY!);
// Very simple HTML that works in Outlook
export function generateSimpleHTML(event: any): string {
  const startTime = event.startTime.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "full",
    timeStyle: "short",
  });

  const endTime = event.endTime.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    timeStyle: "short",
  });

  return `
 <div style="font-family: Arial, sans-serif; font-size: 14px; color: #333;">
   <h2 style="color: #0066cc;">Meeting Invitation</h2>

   <h3>${event.title}</h3>
 
   <p><strong>When:</strong><br>
   ${startTime} - ${endTime} (IST)</p>
 
   <p><strong>Organizer:</strong><br>
   ${event.organizer.name} (${event.organizer.email})</p>
 
   <hr>
   <p style="font-size: 12px; color: #666;">
   This meeting invitation was sent from the Learning Management System.
   </p>
 </div>`;
}

router.get("/send-calender-invite", async (req, res) => {
  const icsContent = `BEGIN:VCALENDAR
METHOD:REQUEST
VERSION:2.0
PRODID:-//sebbo.net//ical-generator//EN
NAME:Learning Management System Calendar
X-WR-CALNAME:Learning Management System Calendar
TIMEZONE-ID:Asia/Kolkata
X-WR-TIMEZONE:Asia/Kolkata
BEGIN:VEVENT
UID:lms-event-b3b0a43c9afe9ac4@a3cend.com
SEQUENCE:0
DTSTAMP:20250529T103714
DTSTART;TZID=Asia/Kolkata:20250529T142700
DTEND;TZID=Asia/Kolkata:20250529T152700
SUMMARY:Coaching Session: pt session 1
TRANSP:OPAQUE
LOCATION:http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk
 .replit.dev/coaching/sessions/164/meeting
DESCRIPTION:Join In-App Meeting: http://3265b15b-df70-4dd6-a0ce-cce6fb8158
 56-00-22s2f8wa687oz.kirk.replit.dev/coaching/sessions/164/meeting. Please 
 use this in-app link instead of connecting to Jitsi directly.\n\nJoin meet
 ing: http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk.rep
 lit.dev/coaching/sessions/164/meeting
ORGANIZER;CN="Tahjib Al Sakin":mailto:nirmalya.sengupta@a3cend.com
ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="sakin":MAILTO:sakin@a3cend.com
ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="sakin":MAILTO:sakin@parenthese
 slabs.com
BEGIN:VALARM
ACTION:EMAIL
TRIGGER:-PT30M
DESCRIPTION:This is a reminder for: Coaching Session: pt session 1\n\nTime
 : 5/29/2025\, 2:27:00 PM\n\nLocation: http://3265b15b-df70-4dd6-a0ce-cce6f
 b815856-00-22s2f8wa687oz.kirk.replit.dev/coaching/sessions/164/meeting\n\n
 Meeting URL: http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.
 kirk.replit.dev/coaching/sessions/164/meeting
SUMMARY:Reminder: Coaching Session: pt session 1
ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="sakin":MAILTO:sakin@a3cend.com
ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="sakin":MAILTO:sakin@parenthese
 slabs.com
END:VALARM
URL;VALUE=URI:http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz
 .kirk.replit.dev/coaching/sessions/164/meeting
STATUS:CONFIRMED
X-GOOGLE-CALENDAR-CONTENT-DISPLAY:CHIP
X-GOOGLE-CALENDAR-CONTENT-ICON:CHIP
X-MICROSOFT-CDO-IMPORTANCE:High
X-CALENDARSERVER-ACCESS:PUBLIC
X-MICROSOFT-CDO-APPT-SEQUENCE:0
END:VEVENT
END:VCALENDAR`;
  //   const icsContent = `BEGIN:VCALENDAR
  // METHOD:REQUEST
  // VERSION:2.0
  // PRODID:-//sebbo.net//ical-generator//EN
  // NAME:Learning Management System Calendar
  // X-WR-CALNAME:Learning Management System Calendar
  // TIMEZONE-ID:Asia/Kolkata
  // X-WR-TIMEZONE:Asia/Kolkata
  // BEGIN:VEVENT
  // UID:lms-event-69b8c7ce8fb018e0@a3cend.com
  // SEQUENCE:0
  // DTSTAMP:20250528T210642
  // DTSTART;TZID=Asia/Kolkata:20250531T090000
  // DTEND;TZID=Asia/Kolkata:20250531T100000
  // SUMMARY:Coaching Session: new meeting
  // TRANSP:OPAQUE
  // LOCATION:http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk
  //  .replit.dev/coaching/sessions/166/meeting
  // DESCRIPTION:\n\nJoin In-App Meeting: http://3265b15b-df70-4dd6-a0ce-cce6fb
  //  815856-00-22s2f8wa687oz.kirk.replit.dev/coaching/sessions/166/meeting\n\nP
  //  lease use this in-app link instead of connecting to Jitsi directly.\n\nJoi
  //  n meeting: http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.ki
  //  rk.replit.dev/coaching/sessions/166/meeting
  // ORGANIZER;CN="Tahjib Al Sakin":mailto:nirmalya.sengupta@a3cend.com
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="littleleagueslive":MAILTO:litt
  //  leleagueslive@gmail.com
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="nirmalya.sengupta":MAILTO:nirm
  //  alya.sengupta@a3cend.com
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="sakin":MAILTO:sakin@a3cend.com
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="tahjib.alsakin":MAILTO:tahjib.
  //  alsakin@gmail.com
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="nirmalya":MAILTO:nirmalya@smar
  //  tgenlearn.com
  // BEGIN:VALARM
  // ACTION:EMAIL
  // TRIGGER:-PT30M
  // DESCRIPTION:This is a reminder for: Coaching Session: new meeting\n\nTime:
  //   5/31/2025\, 9:00:00 AM\n\nLocation: http://3265b15b-df70-4dd6-a0ce-cce6fb
  //  815856-00-22s2f8wa687oz.kirk.replit.dev/coaching/sessions/166/meeting\n\nM
  //  eeting URL: http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.k
  //  irk.replit.dev/coaching/sessions/166/meeting
  // SUMMARY:Reminder: Coaching Session: new meeting
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="littleleagueslive":MAILTO:litt
  //  leleagueslive@gmail.com
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="nirmalya.sengupta":MAILTO:nirm
  //  alya.sengupta@a3cend.com
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="sakin":MAILTO:sakin@a3cend.com
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="tahjib.alsakin":MAILTO:tahjib.
  //  alsakin@gmail.com
  // ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="nirmalya":MAILTO:nirmalya@smar
  //  tgenlearn.com
  // END:VALARM
  // URL;VALUE=URI:http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz
  //  .kirk.replit.dev/coaching/sessions/166/meeting
  // STATUS:CONFIRMED
  // X-GOOGLE-CALENDAR-CONTENT-DISPLAY:CHIP
  // X-GOOGLE-CALENDAR-CONTENT-ICON:CHIP
  // X-MICROSOFT-CDO-IMPORTANCE:High
  // X-CALENDARSERVER-ACCESS:PUBLIC
  // X-MICROSOFT-CDO-APPT-SEQUENCE:0
  // END:VEVENT
  // END:VCALENDAR
  //   `;

  const ms = {
    to: [
      "sakin@a3cend.com",
      "sakin@parentheseslabs.com",
      "tahjib.alsakin@gmail.com",
    ],
    from: {
      name: "A1 - Leading at the Frontline",
      email: "noreply@a3cend.com",
    },
    subject: "Meeting Invitation: Project Kickoff",
    content: [
      {
        type: "text/plain",
        value: "Please find the meeting invite below.",
      },
      {
        type: "text/calendar; method=REQUEST",
        value: icsContent,
      },
    ],
  };

  try {
    // console.log("Sending email with SendGrid...", msg);

    // const result = await sendEmail(msg,true)
    
    const event = {
      title: "Coaching Session: pt session 1",
      description:
        "Join In-App Meeting inside a3cend portal",
      startTime: new Date("2025-06-29T14:27:00.000Z"),
      endTime: new Date("2025-06-29T15:27:00.000Z"),
      location:
        "Inside a3cend portal",
      url:`https://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk.replit.dev/coaching/sessions/164/meeting`,
      organizer: {
        name: "Tahjib Al Sakin",
        email: "nirmalya.sengupta@a3cend.com",
      },
      attendees: [
        // {
        //   "name": "littleleagueslive",
        //   "email": "littleleagueslive@gmail.com"
        // },
        // {
        //   "name": "nirmalya.sengupta",
        //   "email": "nirmalya.sengupta@a3cend.com"
        // },
        {
          name: "sakin",
          email: "sakin@a3cend.com",
        },
        {
          name: "sakin",
          email: "sakin@parentheseslabs.com",
        },
        // {
        //   "name": "nirmalya",
        //   "email": "nirmalya@smartgenlearn.com"
        // }
      ],
    };
    // const result = await sendCalendarInvite(event)
    const emailSubject = `Invitation: ${event.title} (${event.startTime.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} at ${event.startTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} IST)`;

    // HTML email content
    // Pre-build reusable HTML chunks
    const formattedDate = event.startTime.toLocaleDateString("en-IN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const formattedStartTime = event.startTime.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const formattedEndTime = event.endTime.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const meetingLinkBlock = event.url
      ? `
        <div style="margin-top: 15px;">
          <a href="${event.url}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
            Join Meeting
          </a>
          <p style="font-size: 12px; color: #666; margin-top: 5px;">
            Or copy this link: <a href="${event.url}" style="color: #0f766e; word-break: break-all;">${event.url}</a>
          </p>
        </div>
      `
      : "";

    const attendeesBlock =
      event.attendees?.length > 0
        ? `
        <div>
          <strong>Attendees:</strong>
          <ul style="margin-top: 5px;">
            ${event.attendees
              .map(
                (att) => `
              <li>${att.name} <a href="mailto:${att.email}" style="color: #0f766e;">${att.email}</a></li>
            `,
              )
              .join("")}
          </ul>
        </div>
      `
        : "";

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0f766e;">Meeting Invitation: ${event.title}</h2>

        <!-- Meeting details -->
        <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #0f766e;">
          <p style="margin-top: 0;"><strong>You're invited to a meeting.</strong></p>
          <p>${event.description}</p>
        </div>

        <!-- Time information -->
        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
          <div style="display: flex; align-items: center; margin-bottom: 10px;">
            <img src="https://img.icons8.com/color/48/000000/calendar--v1.png" alt="Date" style="height: 20px; margin-right: 10px;">
            <strong>Date:</strong> ${formattedDate}
          </div>
          <div style="display: flex; align-items: center;">
            <img src="https://img.icons8.com/color/48/000000/clock--v1.png" alt="Time" style="height: 20px; margin-right: 10px;">
            <strong>Time:</strong> ${formattedStartTime} - ${formattedEndTime} (IST)
          </div>
        </div>

        <!-- Location and join meeting info -->
        <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0;">
          <div style="display: flex; align-items: center; margin-bottom: 10px;">
            <img src="https://img.icons8.com/color/48/000000/marker--v1.png" alt="Location" style="height: 20px; margin-right: 10px;">
            <strong>Location:</strong> ${event.location}
          </div>
          ${meetingLinkBlock}
        </div>

        <!-- Organizer and attendees -->
        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
          <div style="margin-bottom: 10px;">
            <strong>Organizer:</strong> ${event.organizer.name} <a href="mailto:${event.organizer.email}" style="color: #0f766e;">${event.organizer.email}</a>
          </div>
          ${attendeesBlock}
        </div>

        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This invitation was sent from the Learning Management System.<br>
          Please mark this sender as safe to ensure you receive future communications.
        </p>
      </div>
    `;

    // Plain text version for non-HTML email clients
    const textContent = `
    ====== MEETING INVITATION: ${event.title} ======

    You're invited to the following meeting:

    Date: ${event.startTime.toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
    Time: ${event.startTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} - ${event.endTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} (IST)
    Location: ${event.location}
    ${event.url ? `Meeting Link: ${event.url}` : ""}

    Description:
    ${event.description}

    Organizer: ${event.organizer.name} (${event.organizer.email})

    Attendees:
    ${event.attendees.map((a) => `- ${a.name} (${a.email})`).join("\n")}

    NOTE: This invitation was sent from the Learning Management System. Please mark this sender as safe to ensure you receive future communications.`;
    // let icsEvent = generateICalendarEventStringTemplate(event);
    // let icsEvent = generateICalendarEventExact(event);

    let icsEvent = generateICalendarEvent(event);
    // let icsEvent = await generateICalendarEventFromFile(event);
    // let icsEvent = createAndSendCalendarEventWithBetterIntegration(event);
    const base64Html = Buffer.from(htmlContent, "utf-8").toString("base64");
    const decodedHtml = Buffer.from(base64Html, "base64").toString("utf-8");

    const headers: Record<string, string> = {
      "X-Priority": "1",
      "X-MSMail-Priority": "High",
      Importance: "High",
      "X-Mailer": "Learning Management System",
      "X-Content-Type-Options": "nosniff",
      "X-Auto-Response-Suppress": "OOF, DR, RN, NRN, AutoReply",
    };

    // Merge the calendar-specific headers with regular headers
    const mergedHeaders = {
      ...headers,
      "Content-class": "urn:content-classes:calendarmessage",
      "X-MS-TNEF-Correlator": "",
      "X-MS-Exchange-Calendar-Series-Instance": "Yes",
      "X-Calendar-Msg-Type": "REQUEST",
      // 'Content-disposition':''
      // Business communication headers
      "X-MSMail-Priority": "Normal",
    };

    const msg = {
      to: [
        "sakin@a3cend.com",
        // "sakin@parentheseslabs.com",
        "tahjib.alsakin@gmail.com",
      ],
      from: {
        name: "A1 - Leading at the Frontline",
        email: "nirmalya.sengupta@a3cend.com",
      },
      subject: emailSubject,
      // html: "<p>Please find the meeting invite below.</p>",
      text: textContent,
      html:htmlContent,
      //  content: [
      //   {
      //     type: "text/plain",
      //     value: textContent,
      //   },
      //   // {
      //   //   type: "text/html",
      //   //   value: htmlContent,
      //   //  },
      //   {
      //     type: "text/calendar; method=REQUEST",
      //     value: icsEvent,

      //   },
      // ],

      attachments: [
        {
          content: Buffer.from(icsEvent).toString("base64"),
          filename: "invite.ics",
          type: "text/calendar; method=REQUEST",
          disposition: "attachment",
          contentId: "calendar",
        },
      ],
      // headers: mergedHeaders,
    };

    console.log(
      "Sending email with SendGrid...",

      event,
    );
    const result = await sgMail.sendMultiple(msg);
    // const result = await sendCalendarInviteWithSMTP(event, icsEvent,emailSubject, htmlContent, textContent);
    // const result = await sendCalendarInviteAsAttachment(event, icsEvent,emailSubject, htmlContent, textContent);
    // const result = await sendCalendarInviteManualMIME(event, icsEvent,emailSubject, htmlContent, textContent);
    // const result = await sendCalendarInviteFixed(event, icsEvent,emailSubject, htmlContent, textContent);
    console.log("Email sent successfully:", result);
    res.send({ message: "Calendar invite sent successfully!", success: true });
  } catch (error) {
    console.error(error?.response?.body || error?.message);
    res.status(500).send({
      message: "Failed to send invite",
      success: false,

      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

router.get("/send-calender-invite-cancel", async (req, res) => {
  const icsContent = `BEGIN:VCALENDAR
METHOD:CANCEL
VERSION:2.0
PRODID:-//sebbo.net//ical-generator//EN
NAME:Learning Management System Calendar
X-WR-CALNAME:Learning Management System Calendar
TIMEZONE-ID:Asia/Kolkata
X-WR-TIMEZONE:Asia/Kolkata
BEGIN:VEVENT
UID:lms-event-a2fa836bb2edcb7b@a3cend.com
SEQUENCE:3
DTSTAMP:20250527T121807
DTSTART;TZID=Asia/Kolkata:20250529T090000
DTEND;TZID=Asia/Kolkata:20250529T100000
SUMMARY:[CANCELLED] A1 - Leading at the Frontline: New session 2
LOCATION:http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk
 .replit.dev/coaching/sessions/140/meeting
DESCRIPTION:\n\n[CANCELLED] The coaching session has been cancelled\n\nThi
 s meeting has been cancelled.
ORGANIZER;CN="A1 - Leading at the Frontline":mailto:sakin@a3ce
 nd.com
ATTENDEE;ROLE=REQ-PARTICIPANT;CUTYPE=INDIVIDUAL;PARTSTAT=DECLINED;RSVP=TRU
 E;CN="Tahjib Al":MAILTO:tahjib.alsakin@gmail.com
ATTENDEE;ROLE=REQ-PARTICIPANT;CUTYPE=INDIVIDUAL;PARTSTAT=DECLINED;RSVP=TRU
 E;CN="Tahjib Al Sakin":MAILTO:sakin@a3cend.com
ATTENDEE;ROLE=REQ-PARTICIPANT;VALUE=URI:http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz
 .kirk.replit.dev/coaching/sessions/140/meeting
STATUS:CANCELLED
X-MICROSOFT-CDO-BUSYSTATUS:FREE
X-MICROSOFT-CDO-INTENDEDSTATUS:CANCELLED
X-MICROSOFT-DISALLOW-COUNTER:TRUE
X-GOOGLE-CALENDAR-CONTENT-DISPLAY:CHIP
X-GOOGLE-CALENDAR-CONTENT-ICON:CHIP
X-MICROSOFT-CDO-IMPORTANCE:High
X-CALENDARSERVER-ACCESS:PUBLIC
X-MICROSOFT-CDO-APPT-SEQUENCE:3
X-GOOGLE-CALENDAR-STATUS:CANCELLED
END:VEVENT
END:VCALENDAR
  `.trim();

  const msg = {
    to: ["sakin@a3cend.com", "tahjib.alsakin@gmail.com"],
    from: "noreply@a3cend.com",
    subject: "Cancel Meeting Invitation: Project Kickoff",
    content: [
      {
        type: "text/plain",
        value:
          "The meeting has been cancelled. See attached calendar cancellation.",
      },
      {
        type: "text/calendar; method=CANCEL",
        value: icsContent, // ideally folded
      },
    ],
  };

  try {
    console.log("Sending email with SendGrid...", msg);
    const result = await sgMail.sendMultiple(msg);
    console.log("Email sent successfully:", result);
    res.send({
      message: "Calendar invite cancelled successfully!",
      success: true,
    });
  } catch (error) {
    console.error(error?.response?.body || error?.message);
    res.status(500).send({
      message: "Failed to send invite",
      success: false,

      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});
export default router;
export async function sendTransportEmail({ subject, text, html, icsEvent }) {
  const transporter = createEmailTransporter();

  const mailOptions = {
    from: `nirmalya@smartgenlearn.com`,
    to: ["sakin@a3cend.com", "tahjib.alsakin@gmail.com"],
    subject: subject,
    text: text,
    html: html,
    alternatives: [
      {
        contentType: "text/calendar; method=REQUEST",
        content: icsEvent,
      },
    ],
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent: ", info.messageId);
    return info;
  } catch (error) {
    console.error("Error sending email:", error);
    throw error;
  }
}

// Function to generate iCalendar in the exact format from your console log
export function generateICalendarEventExact(
  event: CalendarEvent,
  options?: {
    forceUid?: string;
    sequenceNumber?: number;
    method?: "REQUEST" | "CANCEL";
  },
): string {
  const method = options?.method || "REQUEST";
  const sequence = options?.sequenceNumber || 0;
  const uid = options?.forceUid || generateConsistentEventUid(event);

  // Format dates exactly like in the console log (no Z suffix, TZID format)
  const formatDateTime = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hour = String(date.getHours()).padStart(2, "0");
    const minute = String(date.getMinutes()).padStart(2, "0");
    const second = String(date.getSeconds()).padStart(2, "0");
    return `${year}${month}${day}T${hour}${minute}${second}`;
  };

  // Format current timestamp for DTSTAMP
  const formatDTStamp = (): string => {
    const now = new Date();
    return formatDateTime(now);
  };

  // Format description with proper line folding (space continuation)
  const formatDescription = (desc: string): string => {
    // Add meeting URL to description if exists
    let fullDesc = desc;
    if (event.url) {
      fullDesc = `${desc}\n\nJoin meeting: ${event.url}`;
    }

    // Replace newlines with \n and handle line folding at 75 characters
    const escapedDesc = fullDesc.replace(/\n/g, "\\n");

    // Fold long lines (split at 75 chars and continue with space)
    const foldLine = (line: string, prefix: string = ""): string => {
      if (line.length <= 75 - prefix.length) {
        return prefix + line;
      }

      const maxLineLength = 75 - prefix.length;
      let result = prefix + line.substring(0, maxLineLength);
      let remaining = line.substring(maxLineLength);

      while (remaining.length > 0) {
        const nextChunk = remaining.substring(0, 74); // 74 because we add a space
        result += "\n " + nextChunk;
        remaining = remaining.substring(74);
      }

      return result;
    };

    return foldLine(escapedDesc, "DESCRIPTION:");
  };

  // Format location with line folding
  const formatLocation = (location: string): string => {
    const foldLine = (line: string, prefix: string): string => {
      if (line.length <= 75 - prefix.length) {
        return prefix + line;
      }

      const maxLineLength = 75 - prefix.length;
      let result = prefix + line.substring(0, maxLineLength);
      let remaining = line.substring(maxLineLength);

      while (remaining.length > 0) {
        const nextChunk = remaining.substring(0, 74);
        result += "\n " + nextChunk;
        remaining = remaining.substring(74);
      }

      return result;
    };

    return foldLine(location || "Online", "LOCATION:");
  };

  // Format URL with line folding
  const formatURL = (url: string): string => {
    if (!url) return "";

    const foldLine = (line: string, prefix: string): string => {
      if (line.length <= 75 - prefix.length) {
        return prefix + line;
      }

      const maxLineLength = 75 - prefix.length;
      let result = prefix + line.substring(0, maxLineLength);
      let remaining = line.substring(maxLineLength);

      while (remaining.length > 0) {
        const nextChunk = remaining.substring(0, 74);
        result += "\n " + nextChunk;
        remaining = remaining.substring(74);
      }

      return result;
    };

    return foldLine(url, "URL;VALUE=URI:");
  };

  // Format attendees exactly like console log
  const formatAttendees = (): string => {
    return event.attendees
      .map((attendee) => {
        const attendeeLine = `ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="${attendee.name}":MAILTO:${attendee.email}`;

        // Fold long attendee lines
        if (attendeeLine.length <= 75) {
          return attendeeLine;
        }

        const maxLineLength = 75;
        let result = attendeeLine.substring(0, maxLineLength);
        let remaining = attendeeLine.substring(maxLineLength);

        while (remaining.length > 0) {
          const nextChunk = remaining.substring(0, 74);
          result += "\n " + nextChunk;
          remaining = remaining.substring(74);
        }

        return result;
      })
      .join("\n");
  };

  // Format alarm description with line folding
  const formatAlarmDescription = (): string => {
    const alarmDesc = [
      `This is a reminder for: ${event.title}`,
      `Time: ${event.startTime.toLocaleString()}`,
      `Location: ${event.location || "Online meeting"}`,
      `Meeting URL: ${event.url || "Not specified"}`,
    ].join("\\n\\n");

    // Fold the description line
    const descLine = `DESCRIPTION:${alarmDesc}`;
    if (descLine.length <= 75) {
      return descLine;
    }

    let result = descLine.substring(0, 75);
    let remaining = descLine.substring(75);

    while (remaining.length > 0) {
      const nextChunk = remaining.substring(0, 74);
      result += "\n " + nextChunk;
      remaining = remaining.substring(74);
    }

    return result;
  };

  // Format alarm attendees
  const formatAlarmAttendees = (): string => {
    return event.attendees
      .map((attendee) => {
        const attendeeLine = `ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="${attendee.name}":MAILTO:${attendee.email}`;

        if (attendeeLine.length <= 75) {
          return attendeeLine;
        }

        let result = attendeeLine.substring(0, 75);
        let remaining = attendeeLine.substring(75);

        while (remaining.length > 0) {
          const nextChunk = remaining.substring(0, 74);
          result += "\n " + nextChunk;
          remaining = remaining.substring(74);
        }

        return result;
      })
      .join("\n");
  };

  // Build the exact iCalendar format as shown in console log
  const lines = [
    "BEGIN:VCALENDAR",
    `METHOD:${method}`,
    "VERSION:2.0",
    "PRODID:-//sebbo.net//ical-generator//EN",
    "NAME:Learning Management System Calendar",
    "X-WR-CALNAME:Learning Management System Calendar",
    "TIMEZONE-ID:Asia/Kolkata",
    "X-WR-TIMEZONE:Asia/Kolkata",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `SEQUENCE:${sequence}`,
    `DTSTAMP:${formatDTStamp()}`,
    `DTSTART;TZID=Asia/Kolkata:${formatDateTime(event.startTime)}`,
    `DTEND;TZID=Asia/Kolkata:${formatDateTime(event.endTime)}`,
    `SUMMARY:${event.title}`,
    "TRANSP:OPAQUE",
    formatLocation(event.location || event.url || "Online"),
    formatDescription(event.description),
    `ORGANIZER;CN="${event.organizer.name}":mailto:${event.organizer.email}`,
    formatAttendees(),
    "BEGIN:VALARM",
    "ACTION:EMAIL",
    "TRIGGER:-PT30M",
    formatAlarmDescription(),
    `SUMMARY:Reminder: ${event.title}`,
    formatAlarmAttendees(),
    "END:VALARM",
  ];

  // Add URL if exists
  if (event.url) {
    lines.push(formatURL(event.url));
  }

  // Add remaining properties
  lines.push(
    "STATUS:CONFIRMED",
    "X-GOOGLE-CALENDAR-CONTENT-DISPLAY:CHIP",
    "X-GOOGLE-CALENDAR-CONTENT-ICON:CHIP",
    "X-MICROSOFT-CDO-IMPORTANCE:High",
    "X-CALENDARSERVER-ACCESS:PUBLIC",
    `X-MICROSOFT-CDO-APPT-SEQUENCE:${sequence}`,
    "END:VEVENT",
    "END:VCALENDAR",
  );

  // Join with \n (not \r\n) to match console log exactly
  return lines.join("\n");
}

// Alternative: Direct string template matching your console log exactly
export function generateICalendarEventStringTemplate(
  event: CalendarEvent,
  options?: {
    forceUid?: string;
    sequenceNumber?: number;
    method?: "REQUEST" | "CANCEL";
  },
): string {
  const method = options?.method || "REQUEST";
  const sequence = options?.sequenceNumber || 0;
  const uid = options?.forceUid || generateConsistentEventUid(event);

  // Simple date formatting without Z
  const formatDate = (date: Date): string => {
    return date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "");
  };

  const dtstamp = formatDate(new Date());
  const dtstart = formatDate(event.startTime);
  const dtend = formatDate(event.endTime);

  // Build description with meeting URL
  let description = event.description;
  if (event.url) {
    description = `${event.description}\\n\\nJoin meeting: ${event.url}`;
  }

  // Format attendees
  const attendees = event.attendees
    .map(
      (a) =>
        `ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="${a.name}":MAILTO:${a.email}`,
    )
    .join("\n");

  // Alarm description
  const alarmDesc = `This is a reminder for: ${event.title}\\n\\nTime: ${event.startTime.toLocaleString()}\\n\\nLocation: ${event.location || "Online meeting"}\\n\\nMeeting URL: ${event.url || "Not specified"}`;

  const alarmAttendees = event.attendees
    .map(
      (a) =>
        `ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE;CN="${a.name}":MAILTO:${a.email}`,
    )
    .join("\n");

  return `BEGIN:VCALENDAR
METHOD:${method}
VERSION:2.0
PRODID:-//sebbo.net//ical-generator//EN
NAME:Learning Management System Calendar
X-WR-CALNAME:Learning Management System Calendar
TIMEZONE-ID:Asia/Kolkata
X-WR-TIMEZONE:Asia/Kolkata
BEGIN:VEVENT
UID:${uid}
SEQUENCE:${sequence}
DTSTAMP:${dtstamp}
DTSTART;TZID=Asia/Kolkata:${dtstart}
DTEND;TZID=Asia/Kolkata:${dtend}
SUMMARY:${event.title}
TRANSP:OPAQUE
LOCATION:${event.location || event.url || "Online"}
DESCRIPTION:${description}
ORGANIZER;CN="${event.organizer.name}":mailto:${event.organizer.email}
${attendees}
BEGIN:VALARM
ACTION:EMAIL
TRIGGER:-PT30M
DESCRIPTION:${alarmDesc}
SUMMARY:Reminder: ${event.title}
${alarmAttendees}
END:VALARM
URL;VALUE=URI:${event.url || ""}
STATUS:CONFIRMED
X-GOOGLE-CALENDAR-CONTENT-DISPLAY:CHIP
X-GOOGLE-CALENDAR-CONTENT-ICON:CHIP
X-MICROSOFT-CDO-IMPORTANCE:High
X-CALENDARSERVER-ACCESS:PUBLIC
X-MICROSOFT-CDO-APPT-SEQUENCE:${sequence}
END:VEVENT
END:VCALENDAR`;
}
async function createAndSendCalendarEvent() {
  try {
    // Create calendar
    const calendar = ical({
      domain: "a3cend.com",
      name: "Meeting Calendar",
      timezone: "UTC",
    });

    // Create event
    const event = calendar.createEvent({
      start: new Date("2025-06-01T10:00:00Z"), // Change this to your desired date/time
      end: new Date("2025-06-01T11:00:00Z"), // Change this to your desired end time
      summary: "Team Meeting", // Change this to your event title
      description: "Important team meeting discussion", // Change description
      location: "Conference Room A", // Change location
      organizer: {
        name: "Nirmalya Sengupta",
        email: "nirmalya.sengupta@a3cend.com",
      },
      attendees: [
        {
          name: "Sakin",
          email: "sakin@a3cend.com",
          rsvp: true,
          status: "needsAction",
        },
        {
          name: "Tahjib Al Sakin",
          email: "tahjib.alsakin@gmail.com",
          rsvp: true,
          status: "needsAction",
        },
      ],
      // Add alarm 15 minutes before
      alarms: [
        {
          type: "display",
          trigger: 900, // 15 minutes in seconds (15 * 60 = 900)
          description: "Meeting reminder",
        },
      ],
    });

    // Generate ICS content
    const icsContent = calendar.toString();

    // Save ICS file temporarily
    const icsFilePath = path.join(__dirname, "meeting-invite.ics");
    fs.writeFileSync(icsFilePath, icsContent);

    // Prepare email with ICS attachment
    const msg = {
      to: ["sakin@a3cend.com", "tahjib.alsakin@gmail.com"],
      from: "nirmalya.sengupta@a3cend.com",
      subject: "Meeting Invitation - Team Meeting",
      html: `
              <h2>You're invited to a meeting</h2>
              <p><strong>Event:</strong> Team Meeting</p>
              <p><strong>Date:</strong> June 1, 2025</p>
              <p><strong>Time:</strong> 10:00 AM - 11:00 AM UTC</p>
              <p><strong>Location:</strong> Conference Room A</p>
              <p><strong>Organizer:</strong> Nirmalya Sengupta</p>

              <p>Please find the calendar invitation attached. The event will be automatically added to your calendar when you accept the invitation.</p>

              <p><em>You will receive a reminder 15 minutes before the meeting.</em></p>
          `,
      attachments: [
        {
          content: Buffer.from(icsContent).toString("base64"),
          filename: "meeting-invite.ics",
          type: "text/calendar",
          disposition: "attachment",
        },
      ],
      // Alternative method: Include ICS in email headers for better calendar integration
      headers: {
        "Content-Type": "text/calendar; charset=utf-8; method=REQUEST",
      },
    };

    // Send email
    const response = await sgMail.send(msg);
    console.log("Calendar invitation sent successfully!");
    console.log("Email sent to:", msg.to);

    // Clean up temporary file
    fs.unlinkSync(icsFilePath);

    return response;
  } catch (error) {
    console.error("Error sending calendar invitation:", error);
    if (error.response) {
      console.error("SendGrid Error Details:", error.response.body);
    }
    throw error;
  }
}

// Alternative function for better calendar integration
function createAndSendCalendarEventWithBetterIntegration(event: CalendarEvent) {
  try {
    const calendar = ical({
      domain: "a3cend.com",
      name: "Meeting Calendar",
      method: "REQUEST", // Important for calendar invitations
    });
    const uid = generateConsistentEventUid(event);
    const calEvent = {
      start: event.startTime,
      end: event.endTime,
      summary: event.title,
      description: event.description,
      location: event.location,
      url: event.url?.replace("http://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk.replit.dev","https://a3cend.co.in"),
      uid, // Unique identifier
      sequence: 0,
      organizer: event.organizer,

      attendees: event.attendees.map((a) => ({
        name: a.name,
        email: a.email,
        rsvp: true,
      })),

      alarms: [
        {
          type: "display",
          trigger: 900, // 15 minutes before
          summary: `Reminder: ${event.title}`,
        },
      ],
    };
    console.log("calEvent ", calEvent);
    calendar.createEvent(calEvent);

    const icsContent = calendar.toString();
    return icsContent;
    // // Send individual emails for better calendar integration
    // const attendees = [
    //     { email: 'sakin@a3cend.com', name: 'Sakin' },
    //     { email: 'tahjib.alsakin@gmail.com', name: 'Tahjib Al Sakin' }
    // ];

    // for (const attendee of attendees) {
    //     const msg = {
    //         to: attendee.email,
    //         from: 'nirmalya.sengupta@a3cend.com',
    //         subject: 'Meeting Invitation: Team Meeting',
    //         html: `
    //             <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    //                 <h2 style="color: #333;">You're Invited to a Meeting</h2>

    //                 <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
    //                     <h3 style="margin-top: 0; color: #495057;">Team Meeting</h3>
    //                     <p><strong>📅 Date:</strong> June 1, 2025</p>
    //                     <p><strong>🕐 Time:</strong> 10:00 AM - 11:00 AM UTC</p>
    //                     <p><strong>📍 Location:</strong> Conference Room A</p>
    //                     <p><strong>👤 Organizer:</strong> Nirmalya Sengupta</p>
    //                 </div>

    //                 <p>Hello ${attendee.name},</p>
    //                 <p>Please find the calendar invitation attached. The event will be automatically added to your calendar when you open the attachment.</p>

    //                 <div style="background-color: #e7f3ff; padding: 15px; border-radius: 5px; margin: 15px 0;">
    //                     <p style="margin: 0;"><strong>📢 Reminder:</strong> You will receive an automatic reminder 15 minutes before the meeting.</p>
    //                 </div>

    //                 <p>Looking forward to seeing you there!</p>

    //                 <hr style="margin: 30px 0; border: none; border-top: 1px solid #dee2e6;">
    //                 <p style="font-size: 12px; color: #6c757d;">
    //                     This is an automated calendar invitation. Please contact the organizer if you have any questions.
    //                 </p>
    //             </div>
    //         `,
    //         attachments: [
    //             {
    //                 content: Buffer.from(icsContent).toString('base64'),
    //                 filename: 'invite.ics',
    //                 type: 'text/calendar; method=REQUEST',
    //                 disposition: 'attachment',
    //                 contentId: 'calendar'
    //             }
    //         ]
    //     };

    //     const result = await sgMail.send(msg);
    //     console.log(`Calendar invitation sent to: ${attendee.email}`, result);
    // }
    console.log("All calendar invitations sent successfully!");
    return true;
  } catch (error) {
    console.error("Error:", error);
    if (error.response) {
      console.error("SendGrid Error:", error.response.body);
    }
  }
}
