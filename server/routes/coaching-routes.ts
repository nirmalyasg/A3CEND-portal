import express, { Router, Request, Response } from 'express';
import { db } from '../db';
import { coachingSessions, coaches, users } from '@shared/schema';
import { eq, desc, and, sql } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';

export const coachingRouter = Router();

// Get all coaching sessions for the current user
coachingRouter.get('/', requireAuth, async (req: Request, res: Response) => {
  try {
    // Debug log to see if endpoint is being called
    console.log("[Coaching Router] GET / called by user:", req.user?.id);
    
    // Ensure we have a valid userId
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    // Admin users can see all sessions
    const isAdmin = req.user?.isAdmin || false;
    
    // Use a direct SQL query to fetch sessions and join with coaches
    // This avoids any ORM-related complexities that might be causing issues
    let query;
    if (isAdmin) {
      console.log("[Coaching Router] Admin user fetching all coaching sessions");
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
      console.log(`[Coaching Router] User ${userId} fetching their coaching sessions`);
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
        WHERE cs.user_id = ${userId}
        ORDER BY cs.scheduled_at DESC
      `;
    }
    
    const result = await db.execute(query);

    // If no sessions found, return an empty array
    if (!result.rows || result.rows.length === 0) {
      return res.json({
        success: true,
        data: []
      });
    }
    
    // Format the sessions with proper structure
    const formattedSessions = result.rows.map(row => {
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
            displayName: row.coach_name || "Coach"
          }
        },
        // Add creator information if available, explicitly setting userType
        creator: row.creator_id ? {
          id: row.creator_id,
          displayName: row.creator_name || "Unknown",
          userType: row.creator_type === 'admin' ? 'admin' : 'learner', // Ensure this is explicitly set
          email: row.creator_email,
          isAdmin: row.creator_type === 'admin'
        } : null
      };
      
      // Always include learner information for all users - this is critical for displaying session details
      // Create a properly typed session object
      const sessionWithUser = {
        ...session,
        user: {
          id: row.user_id,
          displayName: row.user_display_name || "Learner",
          email: row.user_email
        }
      };
      
      return sessionWithUser;
    });
    
    return res.json({
      success: true,
      data: formattedSessions
    });
  } catch (error) {
    console.error('[Coaching] Error fetching coaching sessions:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch coaching sessions',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get a specific coaching session
coachingRouter.get('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    if (isNaN(sessionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid session ID'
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
        message: 'Coaching session not found' 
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
          email: row.coach_email
        }
      },
      user: {
        id: row.user_id,
        displayName: row.user_display_name || "User",
        email: row.user_email,
        profileImage: row.user_profile_image
      },
      creator: row.creator_id ? {
        id: row.creator_id,
        displayName: row.creator_name || "Unknown",
        userType: row.creator_type === 'admin' ? 'admin' : 'learner',  // Explicitly set userType
        email: row.creator_email,
        profileImage: row.creator_profile_image,
        isAdmin: row.creator_type === 'admin'
      } : null
    };

    // Check permissions - only admin or the session participants can view it
    const userId = req.user?.id;
    const coachUserId = row.coach_user_id;
    
    if (!req.user?.isAdmin && row.user_id !== userId && coachUserId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You don\'t have permission to view this coaching session'
      });
    }

    res.json({
      success: true,
      data: formattedSession
    });
  } catch (error) {
    console.error('Error fetching coaching session:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch coaching session',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create a new coaching session
coachingRouter.post('/', requireAuth, async (req: Request, res: Response) => {
  try {
    // Ensure we have a valid user
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    // Use userId from the request body if provided (for admin scheduling),
    // otherwise use the authenticated user's ID
    let sessionUserId = req.user.id;
    const { coachId, scheduledAt, duration, topic, meetingType, userId } = req.body;
    
    // Check if user is admin and a userId was provided
    const isAdmin = req.user.isAdmin || req.user.userType === 'admin';
    if (isAdmin && userId) {
      sessionUserId = parseInt(userId);
      console.log(`[Coaching Router] Admin ${req.user.id} scheduling on behalf of user ${userId}`);
    }

    if (!coachId || !scheduledAt || !duration || !topic || !meetingType) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Create a new coaching session
    const newSession = await db.insert(coachingSessions).values({
      coachId: parseInt(coachId), 
      userId: sessionUserId, 
      scheduledAt: new Date(scheduledAt),
      duration: parseInt(duration),
      status: 'scheduled',
      topic,
      meetingType,
      // Set createdBy to the authenticated user (admin or learner)
      createdBy: req.user.id,
      createdAt: new Date()
    }).returning();

    // If created successfully, automatically trigger calendar invite generation
    let calendarResult = { success: false, message: "Calendar invite not created" };
    
    // Try to generate calendar invite by calling the calendar endpoint
    if (newSession && newSession.length > 0) {
      try {
        // First, get the coach email directly from database to ensure we have it
        const coachData = await db.select({
          id: coaches.id, 
          name: coaches.name,
          userId: coaches.userId,
          email: users.email,
        })
        .from(coaches)
        .where(eq(coaches.id, parseInt(coachId)))
        .innerJoin(users, eq(coaches.userId, users.id))
        .limit(1);
        
        // Get learner email directly from database
        const learnerData = await db.select({
          id: users.id,
          email: users.email,
          displayName: users.displayName
        })
        .from(users)
        .where(eq(users.id, sessionUserId))
        .limit(1);
        
        console.log(`[Coaching Router] Creating calendar invite with coach email: ${coachData[0]?.email}, learner email: ${learnerData[0]?.email}`);
        
        // Call the calendar invite endpoint to generate the invite
        const calendarResponse = await fetch(`${req.protocol}://${req.get('host')}/api/calendar/coaching-session/${newSession[0].id}/calendar-invite`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Cookie': req.headers.cookie || ''
          },
          // Send this data explicitly to ensure our additional checks in calendar endpoint can use it
          body: JSON.stringify({
            coachEmail: coachData[0]?.email,
            learnerEmail: learnerData[0]?.email,
            forceAppUrl: true // Ensure we're using in-app URLs
          })
        });
        
        calendarResult = await calendarResponse.json();
        
        console.log(`[Coaching Router] Calendar invite generation result:`, calendarResult);
      } catch (calendarError) {
        console.error('[Coaching Router] Error generating calendar invite:', calendarError);
        // Create a custom error result that includes the error details
        calendarResult = { 
          success: false, 
          message: "Session created but failed to generate calendar invite: " + 
                  (calendarError instanceof Error ? calendarError.message : "Unknown error")
        };
      }
    }

    return res.json({
      success: true,
      data: newSession[0],
      calendar: calendarResult
    });
  } catch (error) {
    console.error('[Coaching] Error creating coaching session:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create coaching session',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update an existing coaching session
coachingRouter.patch('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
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
      embeddedView
    } = req.body;

    if (isNaN(sessionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid session ID'
      });
    }

    // Get the session to verify ownership using direct select instead of query builder
    const sessionResults = await db.select()
      .from(coachingSessions)
      .where(eq(coachingSessions.id, sessionId))
      .limit(1);

    if (!sessionResults || sessionResults.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coaching session not found'
      });
    }

    const session = sessionResults[0];

    // Only allow users to update their own sessions or admins to update any session
    const isAdmin = req.user?.isAdmin || false;
    if (session.userId !== userId && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this session'
      });
    }

    // Check if time or date was changed
    const timeChanged = scheduledAt && new Date(scheduledAt).getTime() !== new Date(session.scheduledAt).getTime();
    const durationChanged = duration && duration !== session.duration;
    const detailsChanged = 
      (topic && topic !== session.topic) || 
      (meetingType && meetingType !== session.meetingType);
    
    // Only reset the calendar invite flag if time or other important details changed
    const shouldResetCalendarInvite = timeChanged || durationChanged || detailsChanged;
    
    // Flag to track if we need to regenerate calendar invites
    const needsCalendarUpdate = shouldResetCalendarInvite && session.calendarInviteSent;

    // Update the session
    const updatedSession = await db.update(coachingSessions)
      .set({ 
        status: status || session.status,
        notes: notes !== undefined ? notes : session.notes,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : session.scheduledAt,
        duration: duration || session.duration,
        topic: topic || session.topic,
        meetingType: meetingType || session.meetingType,
        // Only update embeddedView if it's provided in the request
        ...(embeddedView !== undefined ? { embeddedView } : {}),
        // Reset calendar invite flag if scheduling changed
        ...(shouldResetCalendarInvite && { calendarInviteSent: false }),
        ...(shouldResetCalendarInvite && { meetingNeedsUpdate: true })
      })
      .where(eq(coachingSessions.id, sessionId))
      .returning();

    // For meeting updates, automatically trigger a calendar update if invites were previously sent
    if (needsCalendarUpdate && session.meetingUrl) {
      try {
        // First, get the coach email directly from the database to ensure we have it
        const coachData = await db.select({
          id: coaches.id, 
          name: coaches.name,
          userId: coaches.userId,
          email: users.email,
        })
        .from(coaches)
        .where(eq(coaches.id, session.coachId))
        .innerJoin(users, eq(coaches.userId, users.id))
        .limit(1);
        
        // Get learner email directly from the database
        const learnerData = await db.select({
          id: users.id,
          email: users.email,
          displayName: users.displayName
        })
        .from(users)
        .where(eq(users.id, session.userId))
        .limit(1);
        
        console.log(`[Coaching Router] Updating calendar invite with coach email: ${coachData[0]?.email}, learner email: ${learnerData[0]?.email}`);
        
        // Call the calendar invite endpoint to regenerate the invite
        const updateResponse = await fetch(`${req.protocol}://${req.get('host')}/api/calendar/coaching-session/${sessionId}/calendar-invite`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Cookie': req.headers.cookie || ''
          },
          // Send this data explicitly to ensure our additional checks in calendar endpoint can use it
          body: JSON.stringify({
            coachEmail: coachData[0]?.email,
            learnerEmail: learnerData[0]?.email,
            forceAppUrl: true // Ensure we're using in-app URLs
          })
        });
        
        const updateResult = await updateResponse.json();
        
        // If calendar update was successful, include the details in the response
        if (updateResult.success) {
          return res.json({
            success: true,
            data: updatedSession[0],
            calendarUpdate: {
              success: true,
              message: 'Calendar invite has been updated and sent to participants',
              details: updateResult.meeting
            }
          });
        }
      } catch (calendarError) {
        console.error('[Coaching] Error regenerating calendar invite:', calendarError);
        // We continue even if calendar update fails - the main update was successful
      }
    }

    return res.json({
      success: true,
      data: updatedSession[0],
      ...(needsCalendarUpdate && !session.meetingUrl ? {
        message: 'Session updated. Calendar invite needs to be generated.'
      } : {})
    });
  } catch (error) {
    console.error('[Coaching] Error updating coaching session:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update coaching session',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});