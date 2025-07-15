import express, { Router, Request, Response } from "express";
import { db } from "../db";
import { coachingSessions, coaches, users, Coach, User } from "@shared/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { storage } from "../storage";

export const coachingRouter = Router();
export const getCoachById = async (coachId: number): Promise<Coach | null> => {
  let coach = null;
  try {
    // Use the pool from server/db.ts
    const { pool } = await import("../db");

    // Execute a direct SQL query
    const result = await pool.query(
      `
      SELECT 
        *
      FROM coaches
      WHERE id = $1
    `,
      [coachId],
    );
    if (result && result.rows && result.rows.length > 0) {
      coach = {
        ...result.rows[0],
        availability:
          typeof result.rows[0].availability === "string"
            ? JSON.parse(result.rows[0].availability)
            : result.rows[0].availability || {},
      };
    }
  } catch (error) {
    console.error(
      `[API] Direct DB query for coach availability failed:`,
      error,
    );
  }
  return coach;
};
type CoachWithUser = Coach & User;

const getCoachUserById = async (
  coachId: number,
): Promise<CoachWithUser | null> => {
  let coach = null;
  try {
    // Use the pool from server/db.ts
    const { pool } = await import("../db");

    // Execute a direct SQL query
    const result = await pool.query(
      `
      SELECT *
FROM coaches
INNER JOIN users ON coaches.user_id = users.id
WHERE coaches.id = $1
    `,
      [coachId],
    );

    if (result && result.rows && result.rows.length > 0) {
      coach = {
        ...result.rows[0],
        availability:
          typeof result.rows[0].availability === "string"
            ? JSON.parse(result.rows[0].availability)
            : result.rows[0].availability || {},
      };
    }
  } catch (error) {
    console.error(
      `[API] Direct DB query for coach availability failed:`,
      error,
    );
  }
  return coach;
};
// Get all coaching sessions for the current user
coachingRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    // Debug log to see if endpoint is being called
    console.log("[Coaching Router] GET / called by user:", req.user?.id);
    const learnerId = req.query?.learnerId;
    // Ensure we have a valid userId
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }
    const isCoach = req.user.userType === "coach";
    let coachId = null;
    if (isCoach) {
      const coach = await storage.getCoachByUserId(userId);
      if (!coach) {
        return res.status(404).json({
          success: false,
          message: "Coach profile not found",
        });
      }
      coachId = coach.id;
    }

    // Admin users can see all sessions
    const isAdmin = req.user?.isAdmin || false;

    // Use a direct SQL query to fetch sessions and join with coaches
    // This avoids any ORM-related complexities that might be causing issues
    let query;
    if (isAdmin) {
      console.log(
        "[Coaching Router] Admin user fetching all coaching sessions",
      );
      query = sql`
        SELECT 
          cs.*,
          c.id as coach_id,
          c.name as coach_name,
          c.user_id as coach_user_id,
          u.display_name as user_display_name,
          u.email as user_email,
          cu.id as creator_id,
          cu.display_name as creator_name,
          cu.user_type as creator_type,
          cu.email as creator_email
        FROM coaching_sessions cs
        LEFT JOIN coaches c ON cs.coach_id = c.id
        LEFT JOIN users u ON cs.user_id = u.id
        LEFT JOIN users cu ON cs.created_by = cu.id
        ORDER BY cs.scheduled_at DESC
      `;
    } else {
      console.log(
        `[Coaching Router] User ${userId} fetching their coaching sessions`,
      );
      let filter;
      if (isCoach && learnerId) {
        filter = sql`cs.coach_id = ${coachId} AND cs.user_id = ${learnerId}`;
      } else {
        filter = sql`cs.user_id = ${userId}`;
      }

      query = sql`
        SELECT 
          cs.*,
          c.id as coach_id,
          c.name as coach_name,
          c.user_id as coach_user_id,
          u.id as user_id,
          u.display_name as user_display_name,
          u.email as user_email,
          cu.id as creator_id,
          cu.display_name as creator_name,
          cu.user_type as creator_type,
          cu.email as creator_email
        FROM coaching_sessions cs
        LEFT JOIN coaches c ON cs.coach_id = c.id
        LEFT JOIN users u ON cs.user_id = u.id
        LEFT JOIN users cu ON cs.created_by = cu.id
        WHERE ${filter}
        ORDER BY cs.scheduled_at DESC
      `;
    }

    const result = await db.execute(query);

    // If no sessions found, return an empty array
    if (!result.rows || result.rows.length === 0) {
      return res.json({
        success: true,
        data: [],
      });
    }

    // Format the sessions with proper structure
    const formattedSessions = result.rows.map((row) => {
      // Map snake_case db fields to camelCase for API consistency
      const session = {
        id: row.id,
        userId: row.user_id,
        coachId: row.coach_id,
        scheduledAt: row.scheduled_at,
        duration: row.duration,
        status: row.status,
        notes: row.notes,
        topic: row.topic,
        meetingType: row.meeting_type,
        meetingUrl: row.meeting_url,
        meetingId: row.meeting_id,
        meetingPassword: row.meeting_password,
        calendarInviteSent: row.calendar_invite_sent,
        meetingNeedsUpdate: row.meeting_needs_update,
        calendarEventId: row.calendar_event_id,
        embeddedView: row.embedded_view || false, // Add the embeddedView field
        createdBy: row.created_by, // Include the creator ID
        createdAt: row.created_at,
        // Add the coach information
        coach: {
          id: row.coach_id,
          name: row.coach_name || "Coach",
          userId: row.coach_user_id || 1,
          user: {
            id: row.coach_user_id || 1,
            displayName: row.coach_name || "Coach",
          },
        },
        // Add creator information if available, explicitly setting userType
        creator: row.creator_id
          ? {
              id: row.creator_id,
              displayName: row.creator_name || "Unknown",
              userType: row.creator_type === "admin" ? "admin" : "learner", // Ensure this is explicitly set
              email: row.creator_email,
              isAdmin: row.creator_type === "admin",
            }
          : null,
      };

      // Always include learner information for all users - this is critical for displaying session details
      const sessionWithUser = session as any; // Type assertion to avoid TS error
      sessionWithUser.user = {
        id: row.user_id,
        displayName: row.user_display_name || "Learner",
        email: row.user_email,
      };

      return session;
    });

    return res.json({
      success: true,
      data: formattedSessions,
    });
  } catch (error) {
    console.error("[Coaching] Error fetching coaching sessions:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coaching sessions",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Get a specific coaching session
coachingRouter.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    if (isNaN(sessionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid session ID",
      });
    }

    // Use raw SQL query to avoid ORM array mapping issues
    const sessionResult = await db.execute(sql`
      SELECT 
        cs.*,
        c.id as coach_id,
        c.name as coach_name,
        c.user_id as coach_user_id,
        c.email as coach_email,
        c.bio as coach_bio,
        c.profile_image as coach_profile_image,
        u.id as user_id,
        u.display_name as user_display_name,
        u.email as user_email,
        u.profile_image as user_profile_image,
        cu.id as creator_id,
        cu.display_name as creator_name,
        cu.user_type as creator_type,
        cu.email as creator_email,
        cu.profile_image as creator_profile_image
      FROM coaching_sessions cs
      LEFT JOIN coaches c ON cs.coach_id = c.id
      LEFT JOIN users u ON cs.user_id = u.id
      LEFT JOIN users cu ON cs.created_by = cu.id
      WHERE cs.id = ${sessionId}
      LIMIT 1
    `);

    if (!sessionResult.rows || sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Coaching session not found",
      });
    }

    const row = sessionResult.rows[0];

    // Format the data with a manual mapping to avoid any array issues
    const formattedSession = {
      id: row.id,
      userId: row.user_id,
      coachId: row.coach_id,
      scheduledAt: row.scheduled_at,
      duration: row.duration,
      status: row.status,
      notes: row.notes,
      topic: row.topic,
      meetingType: row.meeting_type,
      meetingUrl: row.meeting_url,
      meetingId: row.meeting_id,
      meetingPassword: row.meeting_password,
      calendarInviteSent: row.calendar_invite_sent,
      meetingNeedsUpdate: row.meeting_needs_update,
      calendarEventId: row.calendar_event_id,
      embeddedView: row.embedded_view || false,
      createdBy: row.created_by,
      createdAt: row.created_at,
      coach: {
        id: row.coach_id,
        name: row.coach_name || "Coach",
        userId: row.coach_user_id || 1,
        email: row.coach_email,
        bio: row.coach_bio,
        profileImage: row.coach_profile_image,
        user: {
          id: row.coach_user_id || 1,
          displayName: row.coach_name || "Coach",
          email: row.coach_email,
        },
      },
      user: {
        id: row.user_id,
        displayName: row.user_display_name || "User",
        email: row.user_email,
        profileImage: row.user_profile_image,
      },
      creator: row.creator_id
        ? {
            id: row.creator_id,
            displayName: row.creator_name || "Unknown",
            userType: row.creator_type === "admin" ? "admin" : "learner", // Explicitly set userType
            email: row.creator_email,
            profileImage: row.creator_profile_image,
            isAdmin: row.creator_type === "admin",
          }
        : null,
    };

    // Check permissions - only admin or the session participants can view it
    const userId = req.user?.id;
    const coachUserId = row.coach_user_id;

    if (
      !req.user?.isAdmin &&
      row.user_id !== userId &&
      coachUserId !== userId
    ) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to view this coaching session",
      });
    }

    res.json({
      success: true,
      data: formattedSession,
    });
  } catch (error) {
    console.error("Error fetching coaching session:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch coaching session",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Create a new coaching session
coachingRouter.post("/", requireAuth, async (req: Request, res: Response) => {
  try {
    // Ensure we have a valid user
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Use userId from the request body if provided (for admin scheduling),
    // otherwise use the authenticated user's ID
    let sessionUserId = req.user.id;
    const {
      coachId,
      scheduledAt,
      duration,
      topic,
      meetingType,
      userId,
      date,
      startTime,
      endTime,
    } = req.body;

    // Check if user is admin and a userId was provided
    const isAdmin = req.user.isAdmin || req.user.userType === "admin";
    if (isAdmin && userId) {
      sessionUserId = parseInt(userId);
      console.log(
        `[Coaching Router] Admin ${req.user.id} scheduling on behalf of user ${userId}`,
      );
    }

    if (!coachId || !scheduledAt || !duration || !topic || !meetingType) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // Create a new coaching session
    // Note: We're treating the incoming scheduledAt date as already in IST format
    // So we use it directly without timezone conversions
    console.log(
      `[Coaching Router] Creating session with IST date: ${scheduledAt}`,
    );

    const newSession = await db
      .insert(coachingSessions)
      .values({
        coachId: parseInt(coachId),
        userId: sessionUserId,
        // Parse the date directly without timezone adjustments to preserve IST time
        scheduledAt: new Date(scheduledAt),
        duration: parseInt(duration),
        status: "scheduled",
        topic,
        meetingType,
        // Set createdBy to the authenticated user (admin or learner)
        createdBy: req.user.id,
        createdAt: new Date(),
      })
      .returning();

    // If created successfully, automatically trigger calendar invite generation
    let calendarResult = {
      success: false,
      message: "Calendar invite not created",
    };

    // Try to generate calendar invite directly by calling the function (not the API endpoint)
    if (newSession && newSession.length > 0 && meetingType === "teams") {
      try {
        console.log(
          `[Coaching Router] Generating calendar invite directly for new session ${newSession[0].id}`,
        );

        // Get coach information for the calendar invite
        // const coachResult = await db
        //   .select()
        //   .from(coaches)
        //   .innerJoin(users, eq(coaches.userId, users.id))
        //   .where(eq(coaches.id, newSession[0].coachId));
        const coachResult = await getCoachUserById(newSession[0].coachId);
        if (!coachResult) {
          throw new Error(`Coach not found for session ${newSession[0].id}`);
        }

        const coach = {
          id: coachResult.id,
          name: coachResult.name,
          email: coachResult.email,
          displayName: coachResult.displayName,
        };

        // Get learner information for the calendar invite
        const learnerResult = await db
          .select()
          .from(users)
          .where(eq(users.id, newSession[0].userId));

        if (!learnerResult.length) {
          throw new Error(`Learner not found for session ${newSession[0].id}`);
        }

        const learner = {
          id: learnerResult[0].id,
          email: learnerResult[0].email,
          displayName: learnerResult[0].displayName,
        };

        // Try to generate a real Teams meeting instead of a mock one
        let meetingUrl, meetingId, meetingResponse;
        try {
          console.log(
            "[Coaching Router] Attempting to create Microsoft Teams meeting...",
          );
          const { createTeamsMeeting, createMockTeamsMeeting } = await import(
            "../utils/teams"
          );

          // Prepare meeting attendees
          const meetingAttendees = [
            { email: learner.email },
            { email: coach.email },
            { email: "nirmalya@smartgenlearn.com" }, // Always include admin
          ];

          // Calculate meeting start and end times
          const startTime = new Date(newSession[0].scheduledAt);
          const endTime = new Date(
            new Date(newSession[0].scheduledAt).getTime() +
              newSession[0].duration * 60000,
          );

          try {
            // Try to create a real Teams meeting
            meetingResponse = await createTeamsMeeting(
              newSession[0].topic || "Coaching Session",
              newSession[0].notes || "",
              startTime,
              endTime,
              meetingAttendees,
            );

            // Extract meeting details from response
            meetingUrl = meetingResponse.meetingJoinUrl;
            meetingId = meetingResponse.meetingId;

            console.log(
              "[Coaching Router] Successfully created real Teams meeting:",
              {
                meetingUrl,
                meetingId,
                conferenceId: meetingResponse.conferenceId,
              },
            );
          } catch (teamsError) {
            console.error(
              "[Coaching Router] Failed to create real Teams meeting:",
              teamsError,
            );
            console.log(
              "[Coaching Router] Falling back to mock Teams meeting...",
            );

            // Fall back to mock meeting
            meetingResponse = await createMockTeamsMeeting(
              newSession[0].topic || "Coaching Session",
              newSession[0].notes || "",
              startTime,
              endTime,
              meetingAttendees,
            );

            // Extract meeting details from mock response
            meetingUrl = meetingResponse.meetingJoinUrl;
            meetingId = meetingResponse.meetingId;

            console.log("[Coaching Router] Created mock Teams meeting:", {
              meetingUrl,
              meetingId,
            });
          }
        } catch (error) {
          console.error(
            "[Coaching Router] Error in Teams meeting creation:",
            error,
          );
          // Fallback to simple URL if all else fails
          meetingUrl = `https://meeting.a3cend.com/coaching-session-${newSession[0].id}`;
          meetingId = `session-${newSession[0].id}`;
        }

        // Update the session with the meeting URL
        await db
          .update(coachingSessions)
          .set({
            meetingUrl,
            meetingId,
          })
          .where(eq(coachingSessions.id, newSession[0].id));

        // Import the calendar invite function directly
        const { sendCalendarInvite } = await import("../utils/calendar");

        // Create the calendar event object
        const calendarEvent = {
          title:
            "A1 - Leading at the Frontline: " +
            (newSession[0].topic || "Coaching Session"),
          description: newSession[0].notes || "",
          startTime: new Date(newSession[0].scheduledAt),
          endTime: new Date(
            new Date(newSession[0].scheduledAt).getTime() +
              newSession[0].duration * 60000,
          ),
          location: meetingUrl,
          url: meetingUrl,
          organizer: {
            name: "A1 - Leading at the Frontline",
            email: process.env.EMAIL_FROM || "noreply@a3cend.com",
          },
          attendees: [
            // The learner
            {
              name: learner.displayName || "Learner",
              email: learner.email,
            },
            // The coach
            {
              name: coach.displayName || coach.name || "Coach",
              email: coach.email,
            },
            // Admin recipients
            {
              name: "Nirmalya",
              email: "nirmalya@smartgenlearn.com",
            },
            {
              name: "Nirmalya Sengupta",
              email: "nirmalya.sengupta@a3cend.com",
            },
            {
              name: "Riya Singh",
              email: "riya.singh@a3cend.com",
            },
          ],
        };

        // Send the calendar invite directly
        console.log(
          `[Coaching Router] Sending calendar invite directly to ${calendarEvent.attendees.length} attendees...`,
        );
        calendarResult = await sendCalendarInvite(calendarEvent);

        // If the calendar invite was sent successfully, update the database
        if (calendarResult.success) {
          await db
            .update(coachingSessions)
            .set({
              calendarInviteSent: true,
              meetingNeedsUpdate: false,
              calendarEventId: `coaching-${newSession[0].id}`,
            })
            .where(eq(coachingSessions.id, newSession[0].id));
        }

        console.log(
          `[Coaching Router] Direct calendar invite generation result:`,
          calendarResult,
        );
      } catch (calendarError) {
        console.error(
          "[Coaching Router] Error generating calendar invite:",
          calendarError,
        );
        calendarResult = {
          success: false,
          message: `Session created but failed to generate calendar invite: ${calendarError instanceof Error ? calendarError.message : "Unknown error"}`,
        };
      }
    }

    // Update the coach's availability slot to mark it as booked
    try {
      // Extract date and time from the scheduled session
      const scheduledDate = new Date(scheduledAt);
      const sessionDate = scheduledDate.toISOString().split("T")[0]; // YYYY-MM-DD format

      // Format the start time from the session (assuming the time is in 24-hour format)
      const hours = scheduledDate.getHours().toString().padStart(2, "0");
      const minutes = scheduledDate.getMinutes().toString().padStart(2, "0");
      const sessionStartTime = `${hours}:${minutes}`;

      // We need to get the slot details that were used to book this session
      // If the client provided them directly in the request, use those
      const slotDate = date || sessionDate;
      const slotStartTime = startTime || sessionStartTime;

      console.log(
        `[Coaching Router] Attempting to update availability slot: date=${slotDate}, time=${slotStartTime}`,
      );

      // Get the coach to update availability
      const coach = await getCoachById(parseInt(coachId));
      // await db
      // .select()
      // .from(coaches)
      // .where(eq(coaches.id, parseInt(coachId)))
      // .limit(1);

      if (coach) {
        // Parse the availability data
        let availability = {
          availabilitySlots: [],
          recurringAvailability: [],
          generalAvailability: "",
          timezone: "UTC",
        };

        try {
          if (coach.availability) {
            if (typeof coach.availability === "object") {
              availability = coach.availability;
            } else if (typeof coach.availability === "string") {
              availability = JSON.parse(coach.availability);
            }
          }

          // Find the matching slot in the availability
          if (
            availability.availabilitySlots &&
            Array.isArray(availability.availabilitySlots)
          ) {
            let foundSlot = false;

            // Find and update the matching slot
            const updatedSlots = availability.availabilitySlots.map((slot) => {
              if (
                slot.date === slotDate &&
                slot.startTime === slotStartTime &&
                slot.status === "available"
              ) {
                foundSlot = true;
                // Update the slot to booked status and link it to the session
                return {
                  ...slot,
                  status: "booked",
                  sessionId: newSession[0].id,
                };
              }
              return slot;
            });

            if (foundSlot) {
              // Update the availability with the modified slots
              availability.availabilitySlots = updatedSlots;

              // Update the coach's availability in the database
              await db
                .update(coaches)
                .set({
                  availability: availability,
                })
                .where(eq(coaches.id, parseInt(coachId)));

              console.log(
                `[Coaching Router] Successfully updated availability slot for coach ${coachId}`,
              );
            } else {
              console.log(
                `[Coaching Router] No matching availability slot found for date=${slotDate}, time=${slotStartTime}`,
              );
            }
          }
        } catch (e) {
          console.error(
            `[Coaching Router] Error updating coach availability:`,
            e,
          );
        }
      }
    } catch (availabilityError) {
      console.error(
        "[Coaching Router] Error updating availability slot:",
        availabilityError,
      );
      // Don't fail the request if updating the availability slot fails
    }

    return res.json({
      success: true,
      data: newSession[0],
      calendar: calendarResult,
    });
  } catch (error) {
    console.error("[Coaching] Error creating coaching session:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create coaching session",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Update an existing coaching session
coachingRouter.patch(
  "/:id",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const sessionId = parseInt(req.params.id);
      const {
        status,
        notes,
        scheduledAt,
        duration,
        topic,
        meetingType,
        embeddedView,
      } = req.body;

      if (isNaN(sessionId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid session ID",
        });
      }

      // Get the session to verify ownership using direct select instead of query builder
      const sessionResults = await db
        .select()
        .from(coachingSessions)
        .where(eq(coachingSessions.id, sessionId))
        .limit(1);

      if (!sessionResults || sessionResults.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Coaching session not found",
        });
      }

      const session = sessionResults[0];
      //initially fetch coach before update
      const coach = await getCoachUserById(session.coachId);

      // Only allow users to update their own sessions or admins to update any session
      const isAdmin = req.user?.isAdmin || false;
      if (session.userId !== userId && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to update this session",
        });
      }

      // Check if time or date was changed
      const timeChanged =
        scheduledAt &&
        new Date(scheduledAt).getTime() !==
          new Date(session.scheduledAt).getTime();
      const durationChanged = duration && duration !== session.duration;
      const detailsChanged =
        (topic && topic !== session.topic) ||
        (meetingType && meetingType !== session.meetingType);

      // Only reset the calendar invite flag if time or other important details changed
      const shouldResetCalendarInvite =
        timeChanged || durationChanged || detailsChanged;

      // Flag to track if we need to regenerate calendar invites
      const needsCalendarUpdate =
        shouldResetCalendarInvite && session.calendarInviteSent;

      // Check if this is a cancellation (status being set to "cancelled")
      const isCancellation = status === "cancelled";
      if (
        status === "scheduled" &&
        scheduledAt &&
        new Date(scheduledAt).getTime() < new Date().getTime()
      ) {
        return res.status(400).json({
          success: false,
          message: "Scheduled time cannot be in the past",
        });
      }
      // Flag to track calendar update success
      let calendarCancellationResult = {
        success: false,
        message: "Calendar cancellation not attempted",
      };
      const freeCoachesBookedSlotOnCancel = async () => {
        try {
          console.log(
            `[Coaching Router] Freeing up availability slot for cancelled session ${sessionId} isCancellation`,
          );

          console.log(
            "[Coaching Router] Coach availability before update:",
            coach,
          );
          if (coach) {
            type Availability = typeof coach.availability;
            // Parse the availability data
            let availability: Availability = {
              availabilitySlots: [],
              recurringAvailability: [],
              generalAvailability: "",
              timezone: "UTC",
            };
            type AvailabilitySlot = (typeof availability.availabilitySlots)[0];

            try {
              if (coach.availability) {
                if (typeof coach.availability === "object") {
                  availability = coach.availability;
                } else if (typeof coach.availability === "string") {
                  availability = JSON.parse(coach.availability);
                }
              }
              console.log(
                "[Coaching Router] Coach availability before update:",
                coach.availability,
                availability,
              );
              // Find the slot that was booked for this session

              if (
                availability?.availabilitySlots &&
                Array.isArray(availability?.availabilitySlots)
              ) {
                let foundSlot = false;

                // Look for slots with this session ID
                const updatedSlots: AvailabilitySlot[] =
                  availability.availabilitySlots.map(
                    (slot: AvailabilitySlot) => {
                      if (slot.sessionId === sessionId) {
                        foundSlot = true;
                        // Free up the slot by marking it as available again and removing session reference
                        return {
                          ...slot,
                          status: "available",
                          sessionId: undefined, // Remove the session reference
                        };
                      }
                      return slot;
                    },
                  );

                if (foundSlot) {
                  // Update the availability with the modified slots
                  if (availability?.availabilitySlots) {
                    availability.availabilitySlots = updatedSlots;
                  }
                  // Update the coach's availability in the database
                  await db
                    .update(coaches)
                    .set({
                      availability: availability,
                    })
                    .where(eq(coaches.id, session.coachId));

                  console.log(
                    `[Coaching Router] Successfully freed up availability slot for coach ${session.coachId}`,
                  );
                } else {
                  console.log(
                    `[Coaching Router] No matching booked slot found for session ${sessionId}`,
                  );
                }
              }
            } catch (e) {
              console.error(
                `[Coaching Router] Error updating coach availability for cancellation:`,
                e,
              );
              return null;
            }
          }
        } catch (availabilityError) {
          console.error(
            "[Coaching Router] Error freeing up availability slot:",
            availabilityError,
          );
          return null;
          // Don't fail the request if updating the availability slot fails
        }
      };
      // If this is a cancellation and calendar invites were sent, cancel them first
      if (isCancellation && session.calendarInviteSent && session.meetingUrl) {
        try {
          console.log(
            `[Coaching] Cancelling calendar invite for session ${sessionId}`,
          );

          // DIRECT CALENDAR CANCELLATION: Instead of calling the endpoint,
          // import and use the calendar cancellation function directly
          // This bypasses authentication issues with the API endpoint

          // Get all necessary data for the cancellation
          // Use raw SQL query to avoid type handling issues with arrays
          const { pool } = await import("../db");

          // First, get the coach details
          //   const coachQuery = `
          //   SELECT
          //     c.id as coach_id,
          //     c.name as coach_name,
          //     u.email as coach_email,
          //     u.display_name as coach_display_name
          //   FROM coaches c
          //   JOIN users u ON c.user_id = u.id
          //   WHERE c.id = $1
          // `;

          // const coachResult = await pool.query(coachQuery, [session.coachId]);

          // if (!coachResult.rows.length) {
          //   throw new Error(`Coach not found for session ${sessionId}`);
          // }

          // const coach = {
          //   id: coachResult.rows[0].coach_id,
          //   name: coachResult.rows[0].coach_name,
          //   email: coachResult.rows[0].coach_email,
          //   displayName: coachResult.rows[0].coach_display_name,
          // };

          // Get learner information using raw SQL
          const learnerQuery = `
          SELECT 
            id, 
            email, 
            display_name as display_name
          FROM users
          WHERE id = $1
        `;

          const learnerResult = await pool.query(learnerQuery, [
            session.userId,
          ]);

          if (!learnerResult.rows.length) {
            throw new Error(`Learner not found for session ${sessionId}`);
          }

          const learner = {
            id: learnerResult.rows[0].id,
            email: learnerResult.rows[0].email,
            displayName: learnerResult.rows[0].display_name,
          };

          // Import the calendar cancel function directly
          // This avoids authentication issues with internal API calls
          const { sendCalendarCancellation } = await import(
            "../utils/calendar"
          );

          // Create the calendar event object for cancellation
          const calendarEvent = {
            title:
              "A1 - Leading at the Frontline: " +
              (session.topic || "Coaching Session"),
            description: session.notes || "",
            startTime: new Date(session.scheduledAt),
            endTime: new Date(
              new Date(session.scheduledAt).getTime() +
                session.duration * 60000,
            ),
            location: session.meetingUrl,
            url: session.meetingUrl,
            organizer: {
              name: "A1 - Leading at the Frontline",
              email: process.env.EMAIL_FROM || "noreply@a3cend.com",
            },
            attendees: [
              // The learner
              {
                name: learner.displayName || "Learner",
                email: learner.email,
              },
              // The coach
              {
                name: coach?.displayName || coach?.name || "Coach",
                email: coach?.email,
              },
              // Admin recipients
              {
                name: "Nirmalya",
                email: "nirmalya@smartgenlearn.com",
              },
              {
                name: "Nirmalya Sengupta",
                email: "nirmalya.sengupta@a3cend.com",
              },
              {
                name: "Riya Singh",
                email: "riya.singh@a3cend.com",
              },
            ],
          };

          // Check if we need to handle the cancellation confirmation (from the request query)
          const sendCancellation = req.query.sendCancellation === "true";
          const confirmCancellation =
            req.query.confirmCancellation === "true" ||
            req.body.confirmCancellation === true;

          // If we're not in confirm mode and not explicitly sending cancellation,
          // return a response asking for confirmation
          if (!confirmCancellation && !sendCancellation) {
            return res.json({
              success: true,
              requiresConfirmation: true,
              message: "Calendar cancellation requires confirmation",
              confirmationUrl: `/api/coaching-sessions/${sessionId}?confirmCancellation=true`,
              session: {
                id: sessionId,
                topic: session.topic,
                scheduledAt: session.scheduledAt,
                coachName: coach.name || coach.displayName,
                learnerName: learner.displayName,
              },
            });
          }

          // Send the cancellation directly
          console.log(
            `[Coaching] Sending cancellation directly to ${calendarEvent.attendees.length} attendees...`,
          );

          // Fix the error with attendees list by ensuring it's an array
          if (!Array.isArray(calendarEvent.attendees)) {
            console.log("[Coaching] Attendees is not an array, fixing...");
            calendarEvent.attendees = [
              // The learner
              {
                name: learner.displayName || "Learner",
                email: learner.email,
              },
              // The coach
              {
                name: coach.displayName || coach.name || "Coach",
                email: coach.email,
              },
              // Admin recipients
              {
                name: "Nirmalya",
                email: "nirmalya@smartgenlearn.com",
              },
              {
                name: "Nirmalya Sengupta",
                email: "nirmalya.sengupta@a3cend.com",
              },
              {
                name: "Riya Singh",
                email: "riya.singh@a3cend.com",
              },
            ];
          }

          const cancelResult = await sendCalendarCancellation(
            calendarEvent,
            "The coaching session has been cancelled",
            {
              method: "CANCEL",
              sequenceNumber: 3, // Use a high sequence number to ensure it overrides previous invites
            },
          );

          console.log(
            `[Coaching] Direct calendar cancellation result:`,
            cancelResult,
          );
          calendarCancellationResult = {
            success: cancelResult.success || false,
            message: cancelResult.success
              ? "Calendar cancellation sent to all participants"
              : "Failed to send calendar cancellation",
          };

          // If this is the confirmation step, completely delete the session from the database
          if (confirmCancellation) {
            console.log(
              `[Coaching] Confirmation received - Deleting session ${sessionId} from database`,
            );

            // Delete the session completely
            const deleteResult = await db
              .delete(coachingSessions)
              .where(eq(coachingSessions.id, sessionId))
              .returning();
            //free up the coach's booked slot
            await freeCoachesBookedSlotOnCancel();
            console.log(`[Coaching] Session deletion result:`, deleteResult);

            return res.json({
              success: true,
              deleted: true,
              message:
                "Coaching session has been cancelled and removed from the system",
              calendarCancellationResult,
            });
          }
        } catch (cancelError) {
          console.error(
            "[Coaching] Error with direct calendar cancellation:",
            cancelError,
          );
          calendarCancellationResult = {
            success: false,
            message: `Error sending calendar cancellation: ${cancelError instanceof Error ? cancelError.message : "Unknown error"}`,
          };
          // Continue with the update even if calendar cancellation fails
        }
      }

      // Update the session
      const updatedSession = await db
        .update(coachingSessions)
        .set({
          status: status || session.status,
          notes: notes !== undefined ? notes : session.notes,
          scheduledAt: scheduledAt
            ? new Date(scheduledAt)
            : session.scheduledAt,
          duration: duration || session.duration,
          topic: topic || session.topic,
          meetingType: meetingType || session.meetingType,
          // Only update embeddedView if it's provided in the request
          ...(embeddedView !== undefined ? { embeddedView } : {}),
          // Reset calendar invite flag if scheduling changed or cancelled
          ...((shouldResetCalendarInvite || isCancellation) && {
            calendarInviteSent: false,
          }),
          ...(shouldResetCalendarInvite &&
            !isCancellation && { meetingNeedsUpdate: true }),
          // Clear meeting details if cancelled
          ...(isCancellation && {
            meetingUrl: null,
            meetingId: null,
            calendarEventId: null,
            meetingNeedsUpdate: false,
          }),
        })
        .where(eq(coachingSessions.id, sessionId))
        .returning();

      // If cancelled, free up the coach's availability slot, then return with cancellation info
      if (isCancellation) {
        // Update the coach's availability slot to mark it as available again
        //         try {
        //           console.log(
        //             `[Coaching Router] Freeing up availability slot for cancelled session ${sessionId} isCancellation`,
        //           );

        //           // Get the coach information
        //           // await db
        //           // .select()
        //           // .from(coaches)
        //           // .where(eq(coaches.id, session.coachId))
        //           // .limit(1);
        //           console.log(
        //             "[Coaching Router] Coach availability before update:",
        //             coach,
        //           );
        //           if (coach) {
        //             type Availability = typeof coach.availability;
        // // Parse the availability data
        //             let availability:Availability = {
        //               availabilitySlots: [],
        //               recurringAvailability: [],
        //               generalAvailability: "",
        //               timezone: "UTC",
        //             };
        //             type AvailabilitySlot = (typeof availability.availabilitySlots)[0];

        //             try {
        //               if (coach.availability) {
        //                 if (typeof coach.availability === "object") {
        //                   availability = coach.availability;
        //                 } else if (typeof coach.availability === "string") {
        //                   availability = JSON.parse(coach.availability);
        //                 }
        //               }
        //               console.log(
        //                 "[Coaching Router] Coach availability before update:",
        //                 coach.availability,
        //                 availability,
        //               );
        //               // Find the slot that was booked for this session

        //               if (
        //                 availability?.availabilitySlots &&
        //                 Array.isArray(availability?.availabilitySlots)
        //               ) {
        //                 let foundSlot = false;

        //                 // Look for slots with this session ID
        //                 const updatedSlots:AvailabilitySlot[] = availability.availabilitySlots.map(
        //                   (slot:AvailabilitySlot) => {
        //                     if (slot.sessionId === sessionId) {
        //                       foundSlot = true;
        //                       // Free up the slot by marking it as available again and removing session reference
        //                       return {
        //                         ...slot,
        //                         status: "available",
        //                         sessionId: undefined, // Remove the session reference
        //                       };
        //                     }
        //                     return slot;
        //                   },
        //                 );

        //                 if (foundSlot) {
        //                   // Update the availability with the modified slots
        //                   if (availability?.availabilitySlots) {
        //                     availability.availabilitySlots = updatedSlots;
        //                   }
        //                   // Update the coach's availability in the database
        //                   await db
        //                     .update(coaches)
        //                     .set({
        //                       availability: availability,
        //                     })
        //                     .where(eq(coaches.id, session.coachId));

        //                   console.log(
        //                     `[Coaching Router] Successfully freed up availability slot for coach ${session.coachId}`,
        //                   );
        //                 } else {
        //                   console.log(
        //                     `[Coaching Router] No matching booked slot found for session ${sessionId}`,
        //                   );
        //                 }
        //               }
        //             } catch (e) {
        //               console.error(
        //                 `[Coaching Router] Error updating coach availability for cancellation:`,
        //                 e,
        //               );
        //             }
        //           }
        //         } catch (availabilityError) {
        //           console.error(
        //             "[Coaching Router] Error freeing up availability slot:",
        //             availabilityError,
        //           );
        //           // Don't fail the request if updating the availability slot fails
        //         }
        await freeCoachesBookedSlotOnCancel();

        return res.json({
          success: true,
          data: updatedSession[0],
          calendarUpdate: {
            success: true,
            cancelled: true,
            message:
              "Coaching session has been cancelled and calendar invites have been removed",
            calendarCancellationResult,
          },
        });
      }

      interface CoachesResult extends Coach {
        coach_id: number;
        coach_name: string;
        coach_email: string;
        coach_display_name: string;
      }
      const updateCoachesAvailability = async () => {
        try {
          //   await db
          // .select()
          // .from(coaches)
          // .where(eq(coaches.id, session.coachId))
          // .limit(1);
          console.log(
            `[Coaching Router][updateCoachesAvailability] Handling availability slots for rescheduled session `,
            JSON.stringify(coach, null, 2),
          );

          if (coach) {
            type Availability = typeof coach.availability;
            // Parse the availability data
            let availability: Availability = {
              availabilitySlots: [],
              recurringAvailability: [],
              generalAvailability: "",
              timezone: "UTC",
            };

            type AvailabilitySlot = (typeof availability.availabilitySlots)[0];
            try {
              if (coach.availability) {
                if (typeof coach.availability === "object") {
                  availability = coach.availability;
                } else if (typeof coach.availability === "string") {
                  availability = JSON.parse(coach.availability);
                }
              }

              if (
                availability?.availabilitySlots &&
                Array.isArray(availability?.availabilitySlots)
              ) {
                let originalSlotFreed = false;
                let newSlotBooked = false;
                const formatDate = (slot: AvailabilitySlot) => {
                  const dateStr = slot.date;
                  const startTime = slot.startTime;
                  return `${dateStr}T${startTime}`;
                };
                // STEP 1: Free up the original time slot
                const updatedSlots: AvailabilitySlot[] =
                  availability?.availabilitySlots?.map((slot) => {
                    // If this slot was booked for this session, free it up
                    if (slot?.sessionId === sessionId) {
                      originalSlotFreed = true;
                      console.log(
                        `[Coaching Router][updateCoachesAvailability] Freeing up original slot for session ${sessionId}`,
                        JSON.stringify(slot, null, 2),
                        "freed slot",
                        JSON.stringify(
                          {
                            ...slot,
                            status: "available",
                            sessionId: undefined, // Remove the session reference
                          },
                          null,
                          2,
                        ),
                      );
                      return {
                        ...slot,
                        status: "available",
                        sessionId: undefined, // Remove the session reference
                      };
                    }

                    // STEP 2: Book the new time slot
                    // Find a slot that matches the new scheduled time
                    const slotStartTime = new Date(formatDate(slot)).getTime();
                    const newSessionTime = new Date(scheduledAt).getTime();
                    console.log({
                      slotStartTime,
                      formatDate: formatDate(slot),
                      newSessionTime,
                      scheduledAt,
                    });
                    // Check if this is the new slot we want to book (available and time matches)
                    if (
                      slot.status === "available" &&
                      slotStartTime === newSessionTime
                    ) {
                      newSlotBooked = true;
                      console.log(
                        `[Coaching Router] Booking new slot for session ${sessionId}`,
                      );
                      return {
                        ...slot,
                        status: "booked",
                        sessionId: sessionId,
                      };
                    }

                    return slot;
                  });
                console.log(
                  `[Coaching Router] Updated slots:`,
                  JSON.stringify(updatedSlots, null, 2),
                );
                // Update the availability with the modified slots
                if (availability?.availabilitySlots) {
                  availability.availabilitySlots = updatedSlots;
                }

                // Update the coach's availability in the database
                await db
                  .update(coaches)
                  .set({
                    availability: availability,
                  })
                  .where(eq(coaches.id, session.coachId));

                console.log(
                  `[Coaching Router] Availability slots updated. Original freed: ${originalSlotFreed}, New booked: ${newSlotBooked}`,
                );

                // Handle potential error conditions
                if (!originalSlotFreed) {
                  console.warn(
                    `[Coaching Router] Could not find original booked slot for session ${sessionId}`,
                  );
                }

                if (!newSlotBooked) {
                  console.warn(
                    `[Coaching Router] Could not find an available slot for the new time ${scheduledAt}`,
                  );
                }
              }
            } catch (e) {
              console.error(
                `[Coaching Router] Error updating coach availability for rescheduling:`,
                e,
              );
            }
          }
        } catch (availabilityError) {
          console.error(
            "[Coaching Router] Error handling availability slots for rescheduling:",
            availabilityError,
          );
          // Don't fail the request if updating the availability slots fails
        }
      };
      // For meeting updates (when not cancelled), automatically trigger a calendar update if invites were previously sent
      console.log(
        JSON.stringify(
          {
            shouldResetCalendarInvite,
            needsCalendarUpdate,
            isCancellation,
            session,
          },
          null,
          2,
        ),
      );
      if (timeChanged && !isCancellation) {
        console.log(
          "[Coaching Router] Time changed, updating coaches availability",
        );
        await updateCoachesAvailability();
      }
      if (needsCalendarUpdate && session.meetingUrl && !isCancellation) {
        try {
          console.log(
            `[Coaching] Updating calendar invite for session ${sessionId} directly`,
          );

          // DIRECT CALENDAR UPDATE: Instead of calling the endpoint,
          // import and use the calendar invite function directly
          // This bypasses authentication issues with the API endpoint

          // Get all necessary data for the update using raw SQL
          const { pool } = await import("../db");

          // First, get the coach details
          const coachQuery = `
          SELECT c.*,
            c.id as coach_id, 
            c.name as coach_name, 
            u.email as coach_email, 
            u.display_name as coach_display_name
          FROM coaches c
          JOIN users u ON c.user_id = u.id
          WHERE c.id = $1
        `;

          const coachResult = await pool.query(coachQuery, [
            updatedSession[0].coachId,
          ]);

          if (!coachResult.rows.length) {
            throw new Error(`Coach not found for session ${sessionId}`);
          }

          const coach = {
            id: coachResult.rows[0].coach_id,
            name: coachResult.rows[0].coach_name,
            email: coachResult.rows[0].coach_email,
            displayName: coachResult.rows[0].coach_display_name,
          };

          // Get learner information using raw SQL
          const learnerQuery = `
          SELECT 
            id, 
            email, 
            display_name as display_name
          FROM users
          WHERE id = $1
        `;

          const learnerResult = await pool.query(learnerQuery, [
            updatedSession[0].userId,
          ]);

          if (!learnerResult.rows.length) {
            throw new Error(`Learner not found for session ${sessionId}`);
          }

          const learner = {
            id: learnerResult.rows[0].id,
            email: learnerResult.rows[0].email,
            displayName: learnerResult.rows[0].display_name,
          };

          // Import the calendar invite function directly
          const { sendCalendarInvite } = await import("../utils/calendar");

          // Create the calendar event object for the update
          const calendarEvent = {
            title:
              "A1 - Leading at the Frontline: " +
              (updatedSession[0].topic || "Coaching Session"),
            description: updatedSession[0].notes || "",
            startTime: new Date(updatedSession[0].scheduledAt),
            endTime: new Date(
              new Date(updatedSession[0].scheduledAt).getTime() +
                updatedSession[0].duration * 60000,
            ),
            location: updatedSession[0].meetingUrl,
            url: updatedSession[0].meetingUrl,
            organizer: {
              name: "A1 - Leading at the Frontline",
              email: process.env.EMAIL_FROM || "noreply@a3cend.com",
            },
            attendees: [
              // The learner
              {
                name: learner.displayName || "Learner",
                email: learner.email,
              },
              // The coach
              {
                name: coach.displayName || coach.name || "Coach",
                email: coach.email,
              },
              // Admin recipients
              {
                name: "Nirmalya",
                email: "nirmalya@smartgenlearn.com",
              },
              {
                name: "Nirmalya Sengupta",
                email: "nirmalya.sengupta@a3cend.com",
              },
              {
                name: "Riya Singh",
                email: "riya.singh@a3cend.com",
              },
            ],
          };

          // Send the calendar invite directly with an incremented sequence number
          console.log(
            `[Coaching] Sending updated calendar invite directly to ${calendarEvent.attendees.length} attendees...`,
          );
          const updateResult = await sendCalendarInvite(calendarEvent, {
            sequenceNumber: 2, // Higher sequence number indicates an update
          });

          console.log(
            `[Coaching] Direct calendar update result:`,
            updateResult,
          );

          // If calendar update was successful, update the database and include the details in the response
          if (updateResult.success) {
            // Mark that the calendar invite has been sent
            await db
              .update(coachingSessions)
              .set({
                calendarInviteSent: true,
                meetingNeedsUpdate: false,
              })
              .where(eq(coachingSessions.id, sessionId));

            return res.json({
              success: true,
              data: {
                ...updatedSession[0],
                calendarInviteSent: true,
                meetingNeedsUpdate: false,
              },
              calendarUpdate: {
                success: true,
                message:
                  "Calendar invite has been updated and sent to participants",
              },
            });
          }
        } catch (calendarError) {
          console.error(
            "[Coaching] Error regenerating calendar invite:",
            calendarError,
          );
          // We continue even if calendar update fails - the main update was successful
        }
      }

      return res.json({
        success: true,
        data: updatedSession[0],
        ...(needsCalendarUpdate && !session.meetingUrl
          ? {
              message:
                "Session updated. Calendar invite needs to be generated.",
            }
          : {}),
      });
    } catch (error) {
      console.error("[Coaching] Error updating coaching session:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update coaching session",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  },
);
