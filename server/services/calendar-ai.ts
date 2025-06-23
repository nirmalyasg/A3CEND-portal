/**
 * Calendar AI API Routes
 * Handles calendar invitation processing and AI-generated preparation nudges
 */
import express, { Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { CalendarAIAgent } from './calendar-ai-agent';
// import { CalendarReader } from './calendar-reader';
import { EmailCalendarProcessor } from '../services/email-calendar-processor';
import { GoogleCalendarIntegration } from './google-calendar-integration';
import { MicrosoftCalendarIntegration } from './microsoft-calendar-integration';
import { db } from '../db';
import { calendarCredentials } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import multer from 'multer';
import { getBaseUrl } from '../utils/url-helper'
const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Get service instances
const calendarAI = CalendarAIAgent.getInstance();
// const calendarReader = CalendarReader.getInstance();
const emailProcessor = EmailCalendarProcessor.getInstance();
const googleCalendar = GoogleCalendarIntegration.getInstance();
const microsoftCalendar = MicrosoftCalendarIntegration.getInstance();

/**
 * Upload and process calendar invitation file
 */
router.post('/upload-invitation', requireAuth, upload.single('calendar'), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (!req.file) {
      return res.status(400).json({ error: 'No calendar file uploaded' });
    }

    console.log(`[Calendar AI API] Processing uploaded calendar file for user ${user.id}`);

    // Parse the calendar file
    const icalData = req.file.buffer.toString();
    // const externalEvents = await calendarReader.parseICalendarData(icalData);

    console.log(`[Calendar AI API] Found ${externalEvents.length} events in uploaded file`);

    const processedEvents = [];
    let nudgesScheduled = 0;

    // for (const externalEvent of externalEvents) {
    //   try {
    //     // Convert to internal format
    //     // const internalEvent = await calendarReader.convertToInternalEvent(externalEvent, user.id);

    //     // Only process future events
    //     if (internalEvent.startTime <= new Date()) {
    //       console.log(`[Calendar AI API] Skipping past event: ${internalEvent.title}`);
    //       continue;
    //     }

    //     // Generate AI-powered preparation suggestions
    //     const suggestions = await calendarAI.analyzeCalendarEvent(internalEvent);

    //     // Generate and schedule preparation nudge
    //     await calendarAI.generateSessionPreparationNudge(
    //       {
    //         id: internalEvent.id,
    //         title: internalEvent.title,
    //         description: internalEvent.description,
    //         scheduledAt: internalEvent.startTime,
    //         duration: Math.round((internalEvent.endTime.getTime() - internalEvent.startTime.getTime()) / (1000 * 60)),
    //         meetingUrl: internalEvent.location || '',
    //         coachName: internalEvent.organizer.name,
    //         coachEmail: internalEvent.organizer.email,
    //         objectives: internalEvent.description || `Prepare for: ${internalEvent.title}`,
    //         status: 'scheduled'
    //       },
    //       user
    //     );

    //     processedEvents.push({
    //       eventId: internalEvent.id,
    //       title: internalEvent.title,
    //       startTime: internalEvent.startTime,
    //       suggestions: suggestions,
    //       status: 'processed'
    //     });

    //     nudgesScheduled++;

    //   } catch (eventError) {
    //     console.error(`[Calendar AI API] Error processing event:`, eventError);
    //     processedEvents.push({
    //       eventId: externalEvent.uid,
    //       title: externalEvent.summary,
    //       startTime: externalEvent.start,
    //       status: 'failed',
    //       error: (eventError as Error).message
    //     });
    //   }
    // }

    res.json({
      success: true,
      message: `Processed ${processedEvents.length} calendar events`,
      data: {
        totalEvents: externalEvents.length,
        processedEvents: processedEvents.length,
        nudgesScheduled,
        events: processedEvents
      }
    });

  } catch (error) {
    console.error('[Calendar AI API] Error uploading calendar invitation:', error);
    res.status(500).json({
      error: 'Failed to process calendar invitation',
      message: (error as Error).message
    });
  }
});

/**
 * Process email content for calendar invitations
 */
router.post('/process-email', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { emailContent, emailSubject, fromEmail } = req.body;

    if (!emailContent || !emailSubject) {
      return res.status(400).json({ error: 'Email content and subject are required' });
    }

    console.log(`[Calendar AI API] Processing email for calendar invitations: ${emailSubject}`);

    // Create email message object
    const emailMessage = {
      id: `manual-${Date.now()}`,
      from: fromEmail || 'unknown@example.com',
      to: user.email,
      subject: emailSubject,
      body: emailContent,
      html: emailContent,
      receivedAt: new Date()
    };

    // Process the email
    const results = await emailProcessor.processEmailForCalendarInvites(emailMessage);

    res.json({
      success: true,
      message: `Processed email and found ${results.length} calendar events`,
      data: {
        eventsFound: results.length,
        results
      }
    });

  } catch (error) {
    console.error('[Calendar AI API] Error processing email:', error);
    res.status(500).json({
      error: 'Failed to process email for calendar invitations',
      message: (error as Error).message
    });
  }
});

/**
 * Analyze a calendar event and get AI preparation suggestions
 */
router.post('/analyze-event', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { eventData } = req.body;

    if (!eventData || !eventData.title || !eventData.startTime) {
      return res.status(400).json({ error: 'Event data with title and startTime is required' });
    }

    console.log(`[Calendar AI API] Analyzing event: ${eventData.title}`);

    // Convert to internal event format
    const calendarEvent = {
      id: eventData.id || `manual-${Date.now()}`,
      title: eventData.title,
      description: eventData.description || '',
      startTime: new Date(eventData.startTime),
      endTime: new Date(eventData.endTime || new Date(eventData.startTime).getTime() + 60 * 60 * 1000),
      location: eventData.location || '',
      attendees: eventData.attendees || [],
      organizer: eventData.organizer || { name: 'Unknown', email: 'unknown@example.com' },
      meetingType: eventData.meetingType || 'other'
    };

    // Get AI analysis
    const suggestions = await calendarAI.analyzeCalendarEvent(calendarEvent);
    const insights = await calendarAI.extractMeetingInsights(calendarEvent);

    res.json({
      success: true,
      data: {
        event: calendarEvent,
        suggestions,
        insights,
        analysisTimestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('[Calendar AI API] Error analyzing event:', error);
    res.status(500).json({
      error: 'Failed to analyze calendar event',
      message: (error as Error).message
    });
  }
});

/**
 * Trigger processing of upcoming events for the current user
 */
router.post('/process-upcoming', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { hoursAhead = 24 } = req.body;

    console.log(`[Calendar AI API] Processing upcoming events for user ${user.id} (${hoursAhead} hours ahead)`);

    await calendarAI.processUpcomingEvents(user.id, hoursAhead);

    res.json({
      success: true,
      message: `Successfully processed upcoming events for the next ${hoursAhead} hours`
    });

  } catch (error) {
    console.error('[Calendar AI API] Error processing upcoming events:', error);
    res.status(500).json({
      error: 'Failed to process upcoming events',
      message: (error as Error).message
    });
  }
});

/**
 * Get calendar AI processing statistics
 */
router.get('/stats', requireAuth, async (req: Request, res: Response) => {
  try {
    const stats = await emailProcessor.getProcessingStats();

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('[Calendar AI API] Error getting stats:', error);
    res.status(500).json({
      error: 'Failed to get processing statistics',
      message: (error as Error).message
    });
  }
});

/**
 * Admin endpoint: Process upcoming events for all users
 */
router.post('/admin/process-all-upcoming', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    // Check if user is admin
    if (user.userType !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { hoursAhead = 48 } = req.body;

    console.log(`[Calendar AI API] Admin triggered: Processing upcoming events for all users (${hoursAhead} hours ahead)`);

    await emailProcessor.processUpcomingEventsForAllUsers(hoursAhead);

    res.json({
      success: true,
      message: `Successfully triggered processing of upcoming events for all users (${hoursAhead} hours ahead)`
    });

  } catch (error) {
    console.error('[Calendar AI API] Error in admin process all upcoming:', error);
    res.status(500).json({
      error: 'Failed to process upcoming events for all users',
      message: (error as Error).message
    });
  }
});

/**
 * Google Calendar Integration Routes
 */

// Show redirect URI configuration info
router.get('/google/config', async (req: Request, res: Response) => {
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${getBaseUrl()}/api/calendar-ai/google/callback`;

  res.json({
    success: true,
    message: 'Google Calendar OAuth configuration',
    data: {
      redirectUri: redirectUri,
      instructions: [
        '1. Go to Google Cloud Console: https://console.cloud.google.com/',
        '2. Navigate to APIs & Services → Credentials',
        '3. Find your OAuth 2.0 Client ID',
        '4. Click Edit',
        '5. Replace redirect URI with: ' + redirectUri,
        '6. Save changes'
      ]
    }
  });
});

// Initiate Google Calendar OAuth
router.get('/google/auth', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    // Extract base URL from current request - force HTTPS for OAuth
    const host = req.get('host');
    const baseUrl = `https://${host}`;

    console.log('[Google Calendar] Using base URL for OAuth:', baseUrl);

    const authUrl = googleCalendar.getAuthorizationUrl(user.id, baseUrl);

    res.json({
      success: true,
      authUrl,
      message: 'Google Calendar authorization URL generated',
      redirectUri: `${baseUrl}/api/calendar-ai/google/callback`
    });
  } catch (error) {
    console.error('[Calendar AI API] Error generating Google auth URL:', error);
    res.status(500).json({
      error: 'Failed to generate Google Calendar authorization URL',
      message: (error as Error).message
    });
  }
});

// Handle Google Calendar OAuth callback
router.get('/google/callback', async (req: Request, res: Response) => {
  console.log('[Google Calendar] Callback received:', { code: !!req.query.code, state: req.query.state });

  try {
    const { code, state } = req.query;

    if (!code || !state) {
      console.log('[Google Calendar] Missing code or state:', { code: !!code, state });
      return res.redirect('/calendar-ai?error=google&message=' + encodeURIComponent('Missing authorization code or state'));
    }

    const userId = parseInt(state as string);
    console.log('[Google Calendar] Processing callback for user:', userId);

    // Exchange code for tokens
    console.log('[Google Calendar] Exchanging code for tokens...');
    console.log('[Google Calendar] Authorization code length:', (code as string).length);
    console.log('[Google Calendar] Authorization code preview:', (code as string).substring(0, 20) + '...');

    // Extract base URL from current request for consistent redirect URI - force HTTPS
    const host = req.get('host');
    const baseUrl = `https://${host}`;
    console.log('[Google Calendar] Using base URL for token exchange:', baseUrl);

    const credentials = await googleCalendar.exchangeCodeForTokens(code as string, baseUrl);
    console.log('[Google Calendar] Tokens received successfully');

    // Store credentials in database
    console.log('[Google Calendar] Storing credentials in database...');
    await db.insert(calendarCredentials).values({
      userId,
      provider: 'google',
      accessToken: credentials.accessToken,
      refreshToken: credentials.refreshToken,
      scope: 'https://www.googleapis.com/auth/calendar.readonly',
      email: credentials.email,
      displayName: credentials.displayName,
      isActive: true
    }).onConflictDoUpdate({
      target: [calendarCredentials.userId, calendarCredentials.provider],
      set: {
        accessToken: credentials.accessToken,
        refreshToken: credentials.refreshToken,
        email: credentials.email,
        displayName: credentials.displayName,
        isActive: true,
        updatedAt: new Date()
      }
    });
    console.log('[Google Calendar] Credentials stored successfully');

    // Process upcoming events
    console.log('[Google Calendar] Processing upcoming events...');
    const result = await googleCalendar.processUpcomingEventsForUser(userId, credentials);
    console.log('[Google Calendar] Events processed:', result);

    // Send HTML that closes the popup and communicates with parent window
    console.log('[Google Calendar] Sending success response to close popup');
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Authorization Successful</title>
        </head>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({
                type: 'GOOGLE_CALENDAR_SUCCESS',
                data: {
                  eventsProcessed: ${result.eventsProcessed},
                  nudgesScheduled: ${result.nudgesScheduled}
                }
              }, '*');
              window.close();
            } else {
              window.location.href = '/calendar-ai?connected=google&events=${result.eventsProcessed}&nudges=${result.nudgesScheduled}';
            }
          </script>
          <div style="text-align: center; padding: 50px; font-family: Arial, sans-serif;">
            <h2>✅ Gmail Calendar Connected Successfully!</h2>
            <p>Processed ${result.eventsProcessed} events and scheduled ${result.nudgesScheduled} preparation nudges.</p>
            <p>This window should close automatically...</p>
          </div>
        </body>
      </html>
    `);

  } catch (error) {
    console.error('[Calendar AI API] Error in Google Calendar callback:', error);
    res.redirect('/calendar-ai?error=google&message=' + encodeURIComponent((error as Error).message));
  }
});

// Sync Google Calendar events
router.post('/google/sync', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    // Get stored credentials
    const storedCredentials = await db
      .select()
      .from(calendarCredentials)
      .where(and(
        eq(calendarCredentials.userId, user.id),
        eq(calendarCredentials.provider, 'google'),
        eq(calendarCredentials.isActive, true)
      ))
      .limit(1);

    if (storedCredentials.length === 0) {
      return res.status(400).json({ 
        error: 'Google Calendar not connected. Please authorize first.' 
      });
    }

    const credentials = {
      accessToken: storedCredentials[0].accessToken,
      refreshToken: storedCredentials[0].refreshToken,
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      email: storedCredentials[0].email || '',
      displayName: storedCredentials[0].displayName || ''
    };

    // Process upcoming events
    const result = await googleCalendar.processUpcomingEventsForUser(user.id, credentials);

    // Update last sync time
    await db
      .update(calendarCredentials)
      .set({ lastSyncAt: new Date() })
      .where(eq(calendarCredentials.id, storedCredentials[0].id));

    res.json({
      success: true,
      message: 'Google Calendar sync completed',
      data: result
    });

  } catch (error) {
    console.error('[Calendar AI API] Error syncing Google Calendar:', error);
    res.status(500).json({
      error: 'Failed to sync Google Calendar',
      message: (error as Error).message
    });
  }
});

/**
 * Disconnect Google Calendar
 */
router.post('/google/disconnect', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    console.log(`[Calendar AI API] Disconnecting Google Calendar for user ${user.id}`);

    // Delete stored credentials
    const result = await db
      .delete(calendarCredentials)
      .where(and(
        eq(calendarCredentials.userId, user.id),
        eq(calendarCredentials.provider, 'google')
      ));

    res.json({
      success: true,
      message: 'Google Calendar disconnected successfully'
    });

  } catch (error) {
    console.error('[Calendar AI API] Error disconnecting Google Calendar:', error);
    res.status(500).json({
      error: 'Failed to disconnect Google Calendar',
      message: (error as Error).message
    });
  }
});

/**
 * Microsoft Calendar Integration Routes
 */

// Initiate Microsoft Calendar OAuth
router.get('/microsoft/auth', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const authUrl = microsoftCalendar.getAuthorizationUrl(user.id);

    res.json({
      success: true,
      authUrl,
      message: 'Microsoft Calendar authorization URL generated'
    });
  } catch (error) {
    console.error('[Calendar AI API] Error generating Microsoft auth URL:', error);
    res.status(500).json({
      error: 'Failed to generate Microsoft Calendar authorization URL',
      message: (error as Error).message
    });
  }
});

// Handle Microsoft Calendar OAuth callback
router.get('/microsoft/callback', async (req: Request, res: Response) => {
  try {
    const { code, state } = req.query;

    if (!code || !state) {
      return res.status(400).json({ error: 'Missing authorization code or state' });
    }

    const userId = parseInt(state as string);

    // Exchange code for tokens
    const credentials = await microsoftCalendar.exchangeCodeForTokens(code as string);

    // Get user info
    const userInfo = await microsoftCalendar.getUserCalendarInfo(credentials);

    // Store credentials in database
    await db.insert(calendarCredentials).values({
      userId,
      provider: 'microsoft',
      accessToken: credentials.accessToken,
      refreshToken: credentials.refreshToken,
      scope: 'https://graph.microsoft.com/calendars.read',
      email: userInfo.email,
      displayName: userInfo.displayName,
      isActive: true
    }).onConflictDoUpdate({
      target: [calendarCredentials.userId, calendarCredentials.provider],
      set: {
        accessToken: credentials.accessToken,
        refreshToken: credentials.refreshToken,
        email: userInfo.email,
        displayName: userInfo.displayName,
        isActive: true,
        updatedAt: new Date()
      }
    });

    // Process upcoming events
    const result = await microsoftCalendar.processUpcomingEventsForUser(userId, credentials);

    res.json({
      success: true,
      message: 'Microsoft Calendar connected successfully',
      data: result
    });

  } catch (error) {
    console.error('[Calendar AI API] Error in Microsoft Calendar callback:', error);
    res.status(500).json({
      error: 'Failed to connect Microsoft Calendar',
      message: (error as Error).message
    });
  }
});

// Sync Microsoft Calendar events
router.post('/microsoft/sync', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    // Get stored credentials
    const storedCredentials = await db
      .select()
      .from(calendarCredentials)
      .where(and(
        eq(calendarCredentials.userId, user.id),
        eq(calendarCredentials.provider, 'microsoft'),
        eq(calendarCredentials.isActive, true)
      ))
      .limit(1);

    if (storedCredentials.length === 0) {
      return res.status(400).json({ 
        error: 'Microsoft Calendar not connected. Please authorize first.' 
      });
    }

    const credentials = {
      accessToken: storedCredentials[0].accessToken,
      refreshToken: storedCredentials[0].refreshToken,
      clientId: process.env.MICROSOFT_CLIENT_ID!,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET!
    };

    // Process upcoming events
    const result = await microsoftCalendar.processUpcomingEventsForUser(user.id, credentials);

    // Update last sync time
    await db
      .update(calendarCredentials)
      .set({ lastSyncAt: new Date() })
      .where(eq(calendarCredentials.id, storedCredentials[0].id));

    res.json({
      success: true,
      message: 'Microsoft Calendar sync completed',
      data: result
    });

  } catch (error) {
    console.error('[Calendar AI API] Error syncing Microsoft Calendar:', error);
    res.status(500).json({
      error: 'Failed to sync Microsoft Calendar',
      message: (error as Error).message
    });
  }
});

// Create test Microsoft Calendar event
router.post('/microsoft/create-test-event', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    // Get stored credentials
    const storedCredentials = await db
      .select()
      .from(calendarCredentials)
      .where(and(
        eq(calendarCredentials.userId, user.id),
        eq(calendarCredentials.provider, 'microsoft'),
        eq(calendarCredentials.isActive, true)
      ))
      .limit(1);

    if (storedCredentials.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Microsoft Calendar not connected'
      });
    }

    const credentials = {
      accessToken: storedCredentials[0].accessToken,
      refreshToken: storedCredentials[0].refreshToken,
      clientId: process.env.MICROSOFT_CLIENT_ID!,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET!
    };

    // Create test event
    const testEvent = await microsoftCalendar.createTestEvent(credentials);

    // Now sync to process the created event
    const result = await microsoftCalendar.processUpcomingEventsForUser(user.id, credentials);

    res.json({
      success: true,
      message: 'Test event created and synced successfully',
      data: {
        eventId: testEvent.id,
        syncResult: result
      }
    });

  } catch (error) {
    console.error('[Calendar AI API] Error creating test event:', error);
    res.status(500).json({
      error: 'Failed to create test event',
      message: (error as Error).message
    });
  }
});

// Get calendar integration status
router.get('/integrations/status', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    const integrations = await db
      .select()
      .from(calendarCredentials)
      .where(and(
        eq(calendarCredentials.userId, user.id),
        eq(calendarCredentials.isActive, true)
      ));

    const status = {
      google: integrations.find(i => i.provider === 'google') || null,
      microsoft: integrations.find(i => i.provider === 'microsoft') || null
    };

    res.json({
      success: true,
      data: {
        integrations: status,
        hasActiveIntegrations: integrations.length > 0
      }
    });

  } catch (error) {
    console.error('[Calendar AI API] Error getting integration status:', error);
    res.status(500).json({
      error: 'Failed to get calendar integration status',
      message: (error as Error).message
    });
  }
});

/**
 * Get scheduled nudges for the authenticated user
 */
router.get('/nudges', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    console.log(`[Calendar AI API] Fetching nudges for user ${user.id}`);

    // Import nudges schema
    const { nudges } = await import('@shared/schema');
    const { eq, desc } = await import('drizzle-orm');

    // Fetch user's nudges
    const userNudges = await db
      .select()
      .from(nudges)
      .where(eq(nudges.userId, user.id))
      .orderBy(desc(nudges.createdAt))
      .limit(50);

    console.log(`[Calendar AI API] Found ${userNudges.length} nudges for user ${user.id}`);

    res.json({
      success: true,
      data: userNudges
    });

  } catch (error) {
    console.error('[Calendar AI API] Error fetching nudges:', error);
    res.status(500).json({
      error: 'Failed to fetch nudges',
      message: (error as Error).message
    });
  }
});

/**
 * Test endpoint for AI event analysis
 */
router.post('/test-analysis', requireAuth, async (req: Request, res: Response) => {
  try {
    console.log('[Calendar AI API] Running test analysis');

    // Create a test event
    const testEvent = {
      id: 'test-event-123',
      title: 'Leadership Development Coaching Session',
      description: 'One-on-one coaching session focused on leadership skills development, communication improvement, and team management strategies.',
      startTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
      endTime: new Date(Date.now() + 3 * 60 * 60 * 1000), // 3 hours from now
      location: 'Online Meeting Room',
      attendees: [
        { name: 'John Doe', email: 'john@example.com', role: 'learner' }
      ],
      organizer: { name: 'Coach Sarah', email: 'sarah@coach.com' },
      meetingType: 'coaching' as const
    };

    // Analyze the test event
    const suggestions = await calendarAI.analyzeCalendarEvent(testEvent);
    const insights = await calendarAI.extractMeetingInsights(testEvent);

    res.json({
      success: true,
      message: 'Test analysis completed successfully',
      data: {
        testEvent,
        suggestions,
        insights,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('[Calendar AI API] Error in test analysis:', error);
    res.status(500).json({
      error: 'Test analysis failed',
      message: (error as Error).message
    });
  }
});

export default router;