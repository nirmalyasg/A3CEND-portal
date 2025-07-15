import { CoachingSession, coachingSessions, users } from "@shared/schema";
import { differenceInMinutes } from "date-fns";
import { and, gt, lt, eq, gte, lte, sql, or, isNull, sql } from "drizzle-orm";
import { db } from "server/db";
import { CalendarEvent } from "server/types";
import { ADMIN_EMAILS } from "server/utils/constant";
import { sendSessionFeedbackEmail,sendNoRecentSessionReminderEmailsToCoachee } from "./email";
import { getBaseUrl } from "./url-helper";

// const diffInMinutes = differenceInMinutes(new Date(scheduledAt), new Date());
export async function sendReminderEmail(
  event: CalendarEvent,
): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    // Always return the meeting URL even if email sending fails
    const meetingUrl = event.url || "";

    // Import SendGrid email utility
    const { sendEmail } = await import("server/utils/sendgrid");

    // Check for SendGrid API key
    if (!process.env.SENDGRID_API_KEY) {
      console.warn(
        "Missing SendGrid API key. Calendar invite will be created but emails won't be sent.",
      );
      return {
        success: true,
        message:
          "Meeting created but emails could not be sent due to missing SendGrid configuration.",
        details: {
          meetingUrl: meetingUrl,
        },
      };
    }
    const EMAIL_FROM = process.env.EMAIL_FROM || "noreply@a3cend.com";
    console.log("sendCalendarInvite email from ", EMAIL_FROM);

    // Use the actual attendees of the event to send emails
    // In development mode, we will not filter emails
    // This is needed to ensure all meeting invites are sent to stakeholders
    // For production, implement domain whitelisting if required

    // Log original attendees
    console.log(
      "Original attendees:",
      event.attendees.map((a) => `${a.name} <${a.email}>`).join(", "),
    );

    // Create an array of attendee emails with basic validation only
    const filteredEmails = event.attendees
      .map((a) => a.email)
      .filter((email) => {
        // Only check basic validity (contains @ symbol)
        if (!Boolean(email) || !email.includes("@")) {
          console.log(`Filtering out invalid email format: ${email}`);
          return false;
        }

        console.log(`Keeping valid email: ${email}`);
        return true;
      });

    // Initialize the final attendee list - IMPORTANT: We need to ensure coaches and learners
    // always receive calendar invites, so we don't filter them by domain
    let attendeeEmails = [...filteredEmails];

    // Always include Nirmalya if not already included
    for (const adminEmail of ADMIN_EMAILS) {
      if (!attendeeEmails.includes(adminEmail)) {
        console.log(`Adding admin email: ${adminEmail}`);
        attendeeEmails.push(adminEmail);
      }
    }

    // If after filtering we have no valid recipients (which could happen if all emails
    // are from non-allowed domains), ensure we at least send to the admin email
    if (attendeeEmails.length === 0) {
      console.log(
        "WARNING: No valid recipients after filtering, using admin emails as fallback",
      );
      attendeeEmails = [...ADMIN_EMAILS];
    }
    // Double-check that both organizer and coach emails are included
    // This is a safety check to ensure the fix above is working

    // Send the emails
    const emailPromises = attendeeEmails.map(async (recipientEmail) => {
      try {
        // Email details - customize for the specific recipient
        const isOrganizer = recipientEmail === event.organizer.email;

        // Use a standard "Invitation:" subject line for all recipients to ensure email clients
        // properly detect and process the calendar invite attachment
        const emailSubject = `[REMINDER] Meeting - ${event.title} (${event.startTime.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} at ${event.startTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} IST)`;

        // HTML email content
        const htmlContent = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #0f766e;">Reminder Meeting Invitation: ${event.title}</h2>

  <!-- Meeting details -->
  <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #0f766e;">
    <p style="margin-top: 0;"><strong>This is friendly reminder that you're invited to a meeting.</strong></p>
    <p>${event.description}</p>
  </div>

  <!-- Time information -->
  <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div style="display: flex; align-items: center; margin-bottom: 10px;">
      <img src="https://img.icons8.com/color/48/000000/calendar--v1.png" alt="Date" style="height: 20px; margin-right: 10px;">
      <strong>Date:</strong> ${event.startTime.toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
    </div>
    <div style="display: flex; align-items: center;">
      <img src="https://img.icons8.com/color/48/000000/clock--v1.png" alt="Time" style="height: 20px; margin-right: 10px;">
      <strong>Time:</strong> ${event.startTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} - ${event.endTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} (IST)
    </div>
  </div>

  <!-- Location and join meeting info -->
  <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div style="display: flex; align-items: center; margin-bottom: 10px;">
      <img src="https://img.icons8.com/color/48/000000/marker--v1.png" alt="Location" style="height: 20px; margin-right: 10px;">
      <strong>Location:</strong> ${event.location}
    </div>
    ${
      event.url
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
        : ""
    }
  </div>

  <!-- Organizer and attendees -->
  <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div style="margin-bottom: 10px;">
      <strong>Organizer:</strong> ${event.organizer.name} <a href="mailto:${event.organizer.email}" style="color: #0f766e;">${event.organizer.email}</a>
    </div>
    ${
      event.attendees.length > 0
        ? `
    <div>
      <strong>Attendees:</strong>
      <ul style="margin-top: 5px;">
        ${event.attendees
          .map(
            (attendee) => `
          <li>${attendee.name} <a href="mailto:${attendee.email}" style="color: #0f766e;">${attendee.email}</a></li>
        `,
          )
          .join("")}
      </ul>
    </div>
    `
        : ""
    }
  </div>

  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    This reminder was sent from the Learning Management System.<br>
    Please mark this sender as safe to ensure you receive future communications.
  </p>
</div>`;

        // Plain text version for non-HTML email clients
        const textContent = `
====== [REMINDER] MEETING INVITATION: ${event.title} ======

This is friendly reminder that you're invited to a meeting.

Date: ${event.startTime.toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
Time: ${event.startTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} - ${event.endTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} (IST)
Location: ${event.location}
${event.url ? `Meeting Link: ${event.url}` : ""}

Description:
${event.description}

Organizer: ${event.organizer.name} (${event.organizer.email})

Attendees:
${event.attendees.map((a) => `- ${a.name} (${a.email})`).join("\n")}

NOTE: This reminder was sent from the Learning Management System. Please mark this sender as safe to ensure you receive future communications.`;

        // Headers for email
        const headers: Record<string, string> = {
          "X-Priority": "1",
          "X-MSMail-Priority": "High",
          Importance: "High",
          "X-Mailer": "Learning Management System",
          "X-Content-Type-Options": "nosniff",
          "X-Auto-Response-Suppress": "OOF, DR, RN, NRN, AutoReply",
        };

        // Send email using SendGrid with improved options
        return await sendEmail({
          to: recipientEmail,
          from: {
            name: "A1 - Leading at the Frontline",
            email: EMAIL_FROM,
          },
          subject: emailSubject,
          text: textContent,
          html: htmlContent,
          headers,
        });
      } catch (emailError) {
        console.error(
          `Error sending reminder email to ${recipientEmail}:`,
          emailError,
        );
        return false;
      }
    });

    // Wait for all emails to be sent
    const emailResults = await Promise.all(emailPromises);
    const successCount = emailResults.filter((result) => result).length;
    const failureCount = emailResults.length - successCount;

    console.log(
      `Successfully sent ${successCount} of ${emailResults.length} calendar invites`,
    );

    return {
      success: successCount > 0,
      message:
        successCount > 0
          ? `Reminder sent successfully to ${successCount} recipient(s)${failureCount > 0 ? ` (${failureCount} failed)` : ""}.`
          : "Failed to send any reminder.",
      details: {
        emailSent: successCount > 0,
        meetingUrl: meetingUrl,
        invitesSent: successCount,
        invitesFailed: failureCount,
      },
    };
  } catch (error) {
    console.error("Error in reminder processing:", error);
    return {
      success: false,
      message: "Could not process reminder",
      details: {
        error: (error as Error).message,
      },
    };
  }
}
interface CoachingSessionWithAttendees {
  session: CoachingSession;
  user: {
    email: string;
    id: number;
    name: string | null;
  };
  coach: {
    email: string;
    id: number;
    name: string | null;
  };
}

const getMeetingData = (
  eventData: CoachingSessionWithAttendees,
): CalendarEvent | undefined | null => {
  const { session, user, coach } = eventData;
  const sessionId = session.id;
  // FIXED: Ensure all relevant people are included in the meeting but use fixed recipients for email
  const attendees = [
    // Include SMTP user as fallback if current user email is missing or different
    ...(process.env.SMTP_USER
      ? [
          {
            name: "System Account",
            email: process.env.SMTP_USER,
          },
        ]
      : []),
    // Include coach and user (learner)
    ...(coach?.email
      ? [
          {
            name: coach.name || coach.email.split("@")[0],
            email: coach.email,
          },
        ]
      : []),
    ...(user.email
      ? [
          {
            name: user.name || user.email.split("@")[0],
            email: user.email,
          },
        ]
      : []),
    // Always include Nirmalya as a required recipient
    { name: "Nirmalya Ghosh", email: "nirmalya@smartgenlearn.com" },
  ].filter(
    (value, index, self) =>
      // Remove duplicates based on email
      index === self.findIndex((t) => t.email === value.email),
  );

  // Check if we're using Jitsi or Teams
  if (session.meetingType === "jitsi") {
    // Generate a Jitsi room name based on the session details
    const jitsiRoomName = `coaching-session-${sessionId}-${session.coachId}-${session.userId}`;

    // Create in-app meeting URL that routes back to our application
    // Using the baseUrl from the request to handle different environments
    const baseUrl = process.env.BASE_URL || "https://a3cend.co.in";
    const appMeetingUrl = `${baseUrl}/coaching/sessions/${sessionId}/meeting`;

    // NOTE: We no longer use direct Jitsi URLs in any user-facing interfaces
    // Instead, we always route through our application's meeting interface

    // Create event for Jitsi, using ONLY the in-app meeting URL
    return {
      title: `Coaching Session: ${session.topic || "General Coaching"}`,
      description: `${session.notes || ""}\n\nJoin In-App Meeting: ${appMeetingUrl}\n\nPlease use this in-app link instead of connecting to Jitsi directly.`,
      startTime: new Date(session.scheduledAt),
      endTime: new Date(
        new Date(session.scheduledAt).getTime() + session.duration * 60000,
      ),
      location: appMeetingUrl,
      url: appMeetingUrl,
      organizer: {
        name: coach?.name || coach?.email.split("@")[0],
        email: process.env.SMTP_USER || "noreply@a3cend.com",
      },
      attendees: attendees.map((a) => ({
        name: a.email.split("@")[0],
        email: a.email,
      })),
    };
  } else {
    return {
      title: `Coaching Session: ${session.topic || "General Coaching"}`,
      description: session.notes || "",
      startTime: new Date(session.scheduledAt),
      endTime: new Date(
        new Date(session.scheduledAt).getTime() + session.duration * 60000,
      ),
      location: session.meetingUrl || "",
      url: session.meetingUrl || "",
      organizer: {
        name: coach.name || coach.email.split("@")[0],
        email: process.env.SMTP_USER || "noreply@a3cend.com",
      },
      attendees: attendees.map((a) => ({
        name: a.email.split("@")[0],
        email: a.email,
      })),
    };
  }
};
export const coachingSessionMeetingReminder = async () => {
  try {
    const now = new Date();

    // remind 30 minutes before the session
    const in30 = new Date(now.getTime() + 30 * 60 * 1000);
    const in29 = new Date(now.getTime() + 29 * 60 * 1000);

    const sessions = await db
      .select({
        session: coachingSessions,
        user: {
          email: users.email,
          id: users.id,
          name: users.displayName,
        },
      })
      .from(coachingSessions)
      .innerJoin(users, eq(coachingSessions.userId, users.id))
      .where(
        and(
          gte(coachingSessions.scheduledAt, in29),
          lte(coachingSessions.scheduledAt, in30),
          eq(coachingSessions.status, "scheduled"),
          eq(coachingSessions.reminderSent, false),
        ),
      );
    console.log("Sessions found for reminder", sessions.length);
    if (!sessions.length) {
      console.log("No sessions found for reminder");
      return;
    }

    const reminder = sessions.map(async ({ session, user }) => {
      try {
        const [coach] = await Promise.all([
          db.query.users.findFirst({ where: eq(users.id, session.coachId) }),
        ]);
        const testEmails = ["tahjib.alsakin@gmail.com", "sakin@a3cend.com"];
        if (!user && !coach) return;
        if (
          !testEmails.includes(user.email) &&
          !testEmails.includes(coach?.email)
        ) {
          // console.log('skipping reminder for ', user?.email, coach?.email)
          return;
        }
        console.log("Sending reminder for session", user?.email, coach?.email);
        const meetingData = getMeetingData({
          session,
          user,
          coach: {
            email: coach?.email,
            id: coach?.id,
            name: coach?.displayName,
          },
        });
        console.log(
          "Meeting data for reminder",
          JSON.stringify(meetingData, null, 2),
        );
        if (
          meetingData &&
          process.env.SMTP_HOST &&
          process.env.SMTP_USER &&
          process.env.SMTP_PASS
        ) {
          const result = await sendReminderEmail(meetingData);
          console.log("Reminder result", JSON.stringify(result, null, 2));
          if (result.success) {
            await db
              .update(coachingSessions)
              .set({ reminderSent: true })
              .where(eq(coachingSessions.id, session.id));
            console.log(`✅ Reminder sent for session ${session.id}`);
          } else {
            console.log(
              `❌ Error sending reminder for session ${session.id}`,
              result.message,

              JSON.stringify({ user, coach }, null, 2),
            );
          }
        }
      } catch (err) {
        console.error(
          `❌ Error sending reminder for session ${session.id}`,
          err,
        );
      }
    });

    // 3. Run all tasks concurrently
    await Promise.all(reminder);
  } catch (e) {
    console.log("Error in reminder", e);
  }
};
export const sendPostSessionFeedbackEmail = async () => {
  try {
    const sessionsToEmail = await db
      .select({
        session: coachingSessions,
        user: users,
      })
      .from(coachingSessions)
      .leftJoin(users, eq(coachingSessions.userId, users.id))
      .where(
        and(
          lte(
            sql`scheduled_at + (duration || ' minutes')::interval`,
            new Date(),
          ),
          eq(coachingSessions.meetingType, "teams"),
          eq(coachingSessions.status, "scheduled"),
          eq(coachingSessions.feedbackEmailSent, false),
        ),
      );

    if (!sessionsToEmail.length) {
      console.log("No teams sessions found for feedback email");
    }
    let successCount = 0;

    for (const { session, user } of sessionsToEmail) {
      const feedbackUrl = `${getBaseUrl()}/feedback?sid=${session.id}`;
      const name = user?.displayName || user?.email.split("@")[0] || "";

      const result = await sendSessionFeedbackEmail(
        name,
        user.email,
        session.topic || "",
        session.notes || "",
        feedbackUrl,
      );

      if (result.success) {
        // Mark feedback email as sent
        console.log(`✅ Sent feedback email for session ${session.id}`);
        successCount++;
        try {
          await db
            .update(coachingSessions)
            .set({ feedbackEmailSent: true })
            .where(eq(coachingSessions.id, session.id));
        } catch (error) {
          console.log("Error updating session feedback email sent:", error);
        }
      } else {
        console.log(
          `❌ Failed to send feedback email for session ${session.id}:`,
          result?.message,
        );
      }
    }

    console.log(
      `🎉 Finished: Sent ${successCount} out of ${sessionsToEmail.length} feedback emails.`,
    );
    return { successCount, total: sessionsToEmail?.length };
  } catch (e) {
    console.error("❌ Error in sending post session feedback email:", e);
  }
};

export const sendNoRecentSessionReminderEmails = async () => {
  try {
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

    // Get users who have no sessions scheduled in last 14 days
    const usersToRemind = await db
      .select()
      .from(users)
      .where(
        sql`
        users.user_type = 'learner'
        AND (
          users.last_session_reminder_sent IS NULL OR
          users.last_session_reminder_sent < ${fourteenDaysAgo}
        )
       AND
       NOT EXISTS (
            SELECT 1 FROM coaching_sessions
            WHERE coaching_sessions.user_id = users.id
            AND coaching_sessions.scheduled_at >= ${fourteenDaysAgo}
          )
        `,
      );

    console.log("users to remind",usersToRemind.length);
    for (const user of usersToRemind) {
      // const result = await sendNoRecentSessionReminderEmailsToCoachee(
      //   user.email,
      //   user.displayName,
      // );

      // if (result.success) {
      //   await db
      //     .update(users)
      //     .set({ lastSessionReminderSent: new Date() })
      //     .where(eq(users.id, user.id));

      //   console.log(`✅ Sent no-session reminder to ${user.email}`);
      // } else {
      //   console.log(
      //     `❌ Failed to send reminder to ${user.email}:`,
      //     result?.message,
      //   );
      // }
    }

    console.log(`🎉 Reminder job complete. Total: ${usersToRemind.length}`);
  } catch (e) {
    console.error("❌ Error sending session reminder emails:", e);
  }
};
