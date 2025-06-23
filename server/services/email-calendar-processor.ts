/**
 * Email Calendar Processor
 * Processes incoming emails for calendar invitations and triggers AI-generated preparation nudges
 */
import { CalendarAIAgent } from './calendar-ai-agent';
import { CalendarReader } from './calendar-reader';
import { db } from '../db';
import { users, nudges } from '@shared/schema';
import { eq, and } from 'drizzle-orm';

export interface EmailMessage {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    contentType: string;
    content: Buffer | string;
  }>;
  receivedAt: Date;
}

export interface ProcessedCalendarEvent {
  eventId: string;
  userId: number;
  eventTitle: string;
  eventDate: Date;
  nudgesScheduled: number;
  processingStatus: 'success' | 'failed' | 'no_calendar_data';
}

export class EmailCalendarProcessor {
  private static instance: EmailCalendarProcessor;
  private calendarAI: CalendarAIAgent;
  private calendarReader: CalendarReader;

  public static getInstance(): EmailCalendarProcessor {
    if (!EmailCalendarProcessor.instance) {
      EmailCalendarProcessor.instance = new EmailCalendarProcessor();
    }
    return EmailCalendarProcessor.instance;
  }

  private constructor() {
    this.calendarAI = CalendarAIAgent.getInstance();
    this.calendarReader = CalendarReader.getInstance();
  }

  /**
   * Process an incoming email for calendar invitations
   */
  async processEmailForCalendarInvites(email: EmailMessage): Promise<ProcessedCalendarEvent[]> {
    try {
      console.log(`[Email Calendar] Processing email from ${email.from}: ${email.subject}`);

      // Find the user based on email recipient
      const user = await this.findUserByEmail(email.to);
      if (!user) {
        console.log(`[Email Calendar] No user found for email ${email.to}`);
        return [];
      }

      const results: ProcessedCalendarEvent[] = [];

      // Check if this is a calendar invitation
      if (this.isCalendarInvitation(email)) {
        console.log(`[Email Calendar] Calendar invitation detected for user ${user.id}`);

        // Extract calendar events from email
        const calendarEvents = await this.extractCalendarEvents(email);

        for (const externalEvent of calendarEvents) {
          try {
            // Convert to internal calendar event format
            const internalEvent = await this.calendarReader.convertToInternalEvent(externalEvent, user.id);

            // Only process future events
            if (internalEvent.startTime <= new Date()) {
              console.log(`[Email Calendar] Skipping past event: ${internalEvent.title}`);
              continue;
            }

            // Check if we've already processed this event
            const existingNudge = await this.checkExistingNudge(user.id, internalEvent.id);
            if (existingNudge) {
              console.log(`[Email Calendar] Event ${internalEvent.id} already processed`);
              continue;
            }

            // Generate preparation nudge using AI
            await this.calendarAI.generateSessionPreparationNudge(
              this.convertToSessionFormat(internalEvent),
              user
            );

            results.push({
              eventId: internalEvent.id,
              userId: user.id,
              eventTitle: internalEvent.title,
              eventDate: internalEvent.startTime,
              nudgesScheduled: 1,
              processingStatus: 'success'
            });

            console.log(`[Email Calendar] Successfully processed event: ${internalEvent.title}`);

          } catch (eventError) {
            console.error(`[Email Calendar] Error processing event:`, eventError);
            results.push({
              eventId: externalEvent.uid,
              userId: user.id,
              eventTitle: externalEvent.summary,
              eventDate: externalEvent.start,
              nudgesScheduled: 0,
              processingStatus: 'failed'
            });
          }
        }
      } else {
        console.log(`[Email Calendar] No calendar invitation detected in email`);
      }

      return results;

    } catch (error) {
      console.error('[Email Calendar] Error processing email for calendar invites:', error);
      return [];
    }
  }

  /**
   * Process multiple emails in batch
   */
  async processBatchEmails(emails: EmailMessage[]): Promise<ProcessedCalendarEvent[]> {
    console.log(`[Email Calendar] Processing batch of ${emails.length} emails`);

    const allResults: ProcessedCalendarEvent[] = [];

    for (const email of emails) {
      try {
        const results = await this.processEmailForCalendarInvites(email);
        allResults.push(...results);
      } catch (error) {
        console.error(`[Email Calendar] Error processing email ${email.id}:`, error);
      }
    }

    console.log(`[Email Calendar] Batch processing complete. Processed ${allResults.length} calendar events`);
    return allResults;
  }

  /**
   * Manual trigger for processing upcoming events for all users
   */
  async processUpcomingEventsForAllUsers(hoursAhead: number = 48): Promise<void> {
    try {
      console.log(`[Email Calendar] Processing upcoming events for all users (${hoursAhead} hours ahead)`);

      // Get all active users
      const activeUsers = await db
        .select()
        .from(users)
        .where(eq(users.isActive, true));

      console.log(`[Email Calendar] Found ${activeUsers.length} active users`);

      for (const user of activeUsers) {
        try {
          await this.calendarAI.processUpcomingEvents(user.id, hoursAhead);
        } catch (userError) {
          console.error(`[Email Calendar] Error processing events for user ${user.id}:`, userError);
        }
      }

    } catch (error) {
      console.error('[Email Calendar] Error processing upcoming events for all users:', error);
    }
  }

  /**
   * Check if an email contains a calendar invitation
   */
  private isCalendarInvitation(email: EmailMessage): boolean {
    const subject = email.subject.toLowerCase();
    const body = email.body.toLowerCase();
    const html = (email.html || '').toLowerCase();

    // Common calendar invitation indicators
    const calendarKeywords = [
      'calendar invitation',
      'meeting invitation',
      'has invited you',
      'meeting request',
      'meeting update',
      'event invitation',
      'scheduled meeting',
      'appointment',
      'when: ',
      'where: ',
      'join meeting',
      'zoom meeting',
      'teams meeting',
      'google meet',
      'jitsi'
    ];

    // Check for iCalendar data
    if (body.includes('BEGIN:VCALENDAR') || html.includes('BEGIN:VCALENDAR')) {
      return true;
    }

    // Check for calendar attachments
    if (email.attachments) {
      const hasCalendarAttachment = email.attachments.some(att => 
        att.filename.endsWith('.ics') || 
        att.contentType.includes('calendar') ||
        att.contentType.includes('ics')
      );
      if (hasCalendarAttachment) return true;
    }

    // Check for calendar keywords
    return calendarKeywords.some(keyword => 
      subject.includes(keyword) || body.includes(keyword) || html.includes(keyword)
    );
  }

  /**
   * Extract calendar events from email
   */
  private async extractCalendarEvents(email: EmailMessage): Promise<any[]> {
    const events: any[] = [];

    try {
      // Check attachments for iCalendar files
      if (email.attachments) {
        for (const attachment of email.attachments) {
          if (attachment.filename.endsWith('.ics') || attachment.contentType.includes('calendar')) {
            console.log(`[Email Calendar] Processing iCalendar attachment: ${attachment.filename}`);

            const icalData = attachment.content.toString();
            const attachmentEvents = await this.calendarReader.parseICalendarData(icalData);
            events.push(...attachmentEvents);
          }
        }
      }

      // Extract from email body
      const bodyEvents = await this.calendarReader.extractEventsFromEmail(
        email.html || email.body,
        email.subject
      );
      events.push(...bodyEvents);

      // Try parsing as Outlook invitation
      if (email.from.includes('outlook') || email.from.includes('microsoft')) {
        const outlookEvents = await this.calendarReader.parseOutlookInvitation(
          email.html || email.body
        );
        events.push(...outlookEvents);
      }

      // Try parsing as Google Calendar invitation
      if (email.from.includes('google') || email.from.includes('calendar-notification')) {
        const googleEvents = await this.calendarReader.parseGoogleCalendarInvitation(
          email.html || email.body
        );
        events.push(...googleEvents);
      }

    } catch (error) {
      console.error('[Email Calendar] Error extracting calendar events:', error);
    }

    // Remove duplicates based on UID
    const uniqueEvents = events.filter((event, index, self) =>
      index === self.findIndex(e => e.uid === event.uid)
    );

    console.log(`[Email Calendar] Extracted ${uniqueEvents.length} unique calendar events`);
    return uniqueEvents;
  }

  /**
   * Find user by email address
   */
  private async findUserByEmail(email: string): Promise<any | null> {
    try {
      const users_result = await db
        .select()
        .from(users)
        .where(eq(users.email, email.toLowerCase()))
        .limit(1);

      return users_result[0] || null;
    } catch (error) {
      console.error('[Email Calendar] Error finding user by email:', error);
      return null;
    }
  }

  /**
   * Check if we've already processed this event
   */
  private async checkExistingNudge(userId: number, eventId: string): Promise<boolean> {
    try {
      const existingNudges = await db
        .select()
        .from(nudges)
        .where(
          and(
            eq(nudges.userId, userId),
            eq(nudges.triggerEvent, `calendar_event_${eventId}`)
          )
        )
        .limit(1);

      return existingNudges.length > 0;
    } catch (error) {
      console.error('[Email Calendar] Error checking existing nudge:', error);
      return false;
    }
  }

  /**
   * Convert calendar event to session format for AI processing
   */
  private convertToSessionFormat(event: any): any {
    return {
      id: event.id,
      title: event.title,
      description: event.description,
      scheduledAt: event.startTime,
      duration: Math.round((event.endTime.getTime() - event.startTime.getTime()) / (1000 * 60)),
      meetingUrl: event.location || '',
      coachName: event.organizer.name,
      coachEmail: event.organizer.email,
      objectives: event.description || `Prepare for: ${event.title}`,
      status: 'scheduled'
    };
  }

  /**
   * Get processing statistics
   */
  async getProcessingStats(): Promise<{
    totalEmailsProcessed: number;
    calendarEventsFound: number;
    nudgesScheduled: number;
    lastProcessedAt: Date;
  }> {
    // This would typically be stored in a processing log table
    // For now, return basic stats from nudges table
    try {
      const calendarNudges = await db
        .select()
        .from(nudges)
        .where(eq(nudges.nudgeType, 'pre_meeting'));

      return {
        totalEmailsProcessed: 0, // Would need a processing log
        calendarEventsFound: calendarNudges.length,
        nudgesScheduled: calendarNudges.length,
        lastProcessedAt: new Date()
      };
    } catch (error) {
      console.error('[Email Calendar] Error getting processing stats:', error);
      return {
        totalEmailsProcessed: 0,
        calendarEventsFound: 0,
        nudgesScheduled: 0,
        lastProcessedAt: new Date()
      };
    }
  }
}

export default EmailCalendarProcessor;