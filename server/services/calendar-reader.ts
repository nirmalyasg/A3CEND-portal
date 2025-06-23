/**
 * Calendar Reader Service
 * Reads and parses calendar invitations from various sources
 */
import * as ical from 'node-ical';
import { CalendarEvent } from './calendar-ai-agent';
import { db } from '../db';
import { users } from '@shared/schema';
import { eq } from 'drizzle-orm';

export interface ExternalCalendarEvent {
  uid: string;
  summary: string;
  description?: string;
  start: Date;
  end: Date;
  location?: string;
  organizer?: {
    name?: string;
    email?: string;
  };
  attendees?: Array<{
    name?: string;
    email?: string;
    role?: string;
  }>;
  rrule?: string; // Recurrence rule
  status?: string;
  method?: string; // REQUEST, CANCEL, etc.
}

export class CalendarReader {
  private static instance: CalendarReader;

  public static getInstance(): CalendarReader {
    if (!CalendarReader.instance) {
      CalendarReader.instance = new CalendarReader();
    }
    return CalendarReader.instance;
  }

  /**
   * Parse iCalendar data from email attachments or direct input
   */
  async parseICalendarData(icalData: string): Promise<ExternalCalendarEvent[]> {
    try {
      console.log('[Calendar Reader] Parsing iCalendar data');
      
      const parsed = ical.parseICS(icalData);
      const events: ExternalCalendarEvent[] = [];

      for (const key in parsed) {
        const component = parsed[key];
        
        if (component.type === 'VEVENT') {
          const event: ExternalCalendarEvent = {
            uid: component.uid || key,
            summary: component.summary || 'Untitled Event',
            description: component.description || '',
            start: this.parseDate(component.start),
            end: this.parseDate(component.end),
            location: component.location || '',
            organizer: this.parseOrganizer(component.organizer),
            attendees: this.parseAttendees(component.attendee),
            rrule: component.rrule?.toString(),
            status: component.status,
            method: component.method
          };

          events.push(event);
        }
      }

      console.log(`[Calendar Reader] Parsed ${events.length} events`);
      return events;

    } catch (error) {
      console.error('[Calendar Reader] Error parsing iCalendar data:', error);
      throw new Error('Failed to parse calendar data');
    }
  }

  /**
   * Parse Outlook calendar invitation from email
   */
  async parseOutlookInvitation(emailContent: string): Promise<ExternalCalendarEvent[]> {
    try {
      console.log('[Calendar Reader] Parsing Outlook invitation');
      
      // Extract iCalendar data from email content
      const icalMatch = emailContent.match(/BEGIN:VCALENDAR[\s\S]*?END:VCALENDAR/);
      
      if (icalMatch) {
        return await this.parseICalendarData(icalMatch[0]);
      }

      // Fallback: extract basic info from email text
      return this.parseEmailText(emailContent);

    } catch (error) {
      console.error('[Calendar Reader] Error parsing Outlook invitation:', error);
      throw new Error('Failed to parse Outlook invitation');
    }
  }

  /**
   * Parse Google Calendar invitation
   */
  async parseGoogleCalendarInvitation(emailContent: string): Promise<ExternalCalendarEvent[]> {
    try {
      console.log('[Calendar Reader] Parsing Google Calendar invitation');
      
      // Similar to Outlook, look for iCalendar data
      const icalMatch = emailContent.match(/BEGIN:VCALENDAR[\s\S]*?END:VCALENDAR/);
      
      if (icalMatch) {
        return await this.parseICalendarData(icalMatch[0]);
      }

      // Parse Google's specific format
      return this.parseGoogleEmailFormat(emailContent);

    } catch (error) {
      console.error('[Calendar Reader] Error parsing Google Calendar invitation:', error);
      throw new Error('Failed to parse Google Calendar invitation');
    }
  }

  /**
   * Convert external calendar event to our internal format
   */
  async convertToInternalEvent(externalEvent: ExternalCalendarEvent, userId: number): Promise<CalendarEvent> {
    try {
      // Get user details
      const user = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      const userInfo = user[0];

      const event: CalendarEvent = {
        id: externalEvent.uid,
        title: externalEvent.summary,
        description: externalEvent.description || '',
        startTime: externalEvent.start,
        endTime: externalEvent.end,
        location: externalEvent.location || '',
        attendees: externalEvent.attendees?.map(att => ({
          name: att.name || att.email || 'Unknown',
          email: att.email || '',
          role: att.role || 'attendee'
        })) || [],
        organizer: {
          name: externalEvent.organizer?.name || externalEvent.organizer?.email || 'Unknown',
          email: externalEvent.organizer?.email || ''
        },
        meetingType: this.detectMeetingType(externalEvent)
      };

      // Add the user as an attendee if not already included
      const userIsAttendee = event.attendees.some(att => 
        att.email === userInfo?.email
      );

      if (!userIsAttendee && userInfo) {
        event.attendees.push({
          name: userInfo.displayName || userInfo.username,
          email: userInfo.email,
          role: 'attendee'
        });
      }

      return event;

    } catch (error) {
      console.error('[Calendar Reader] Error converting to internal event:', error);
      throw new Error('Failed to convert calendar event');
    }
  }

  /**
   * Extract calendar events from email content using AI
   */
  async extractEventsFromEmail(emailContent: string, emailSubject: string): Promise<ExternalCalendarEvent[]> {
    try {
      console.log('[Calendar Reader] Extracting events from email using AI');

      // First try to find iCalendar attachments
      const icalMatch = emailContent.match(/BEGIN:VCALENDAR[\s\S]*?END:VCALENDAR/);
      if (icalMatch) {
        return await this.parseICalendarData(icalMatch[0]);
      }

      // If no iCalendar data, parse the email text
      return this.parseEmailText(`Subject: ${emailSubject}\n\n${emailContent}`);

    } catch (error) {
      console.error('[Calendar Reader] Error extracting events from email:', error);
      return [];
    }
  }

  /**
   * Detect meeting type from calendar event
   */
  private detectMeetingType(event: ExternalCalendarEvent): CalendarEvent['meetingType'] {
    const title = event.summary.toLowerCase();
    const description = (event.description || '').toLowerCase();
    
    if (title.includes('coaching') || title.includes('1:1') || title.includes('one-on-one')) {
      return 'coaching';
    }
    
    if (title.includes('training') || title.includes('workshop') || title.includes('learning')) {
      return 'training';
    }
    
    if (title.includes('assessment') || title.includes('review') || title.includes('evaluation')) {
      return 'assessment';
    }
    
    if (title.includes('team') || (event.attendees && event.attendees.length > 3)) {
      return 'team';
    }
    
    if (event.attendees && event.attendees.length === 2) {
      return 'one-on-one';
    }
    
    return 'other';
  }

  /**
   * Parse date from various formats
   */
  private parseDate(dateValue: any): Date {
    if (dateValue instanceof Date) {
      return dateValue;
    }
    
    if (typeof dateValue === 'string') {
      return new Date(dateValue);
    }
    
    if (dateValue && typeof dateValue === 'object') {
      // Handle ical-generator date objects
      return new Date(dateValue.toISOString());
    }
    
    return new Date();
  }

  /**
   * Parse organizer information
   */
  private parseOrganizer(organizer: any): { name?: string; email?: string } | undefined {
    if (!organizer) return undefined;
    
    if (typeof organizer === 'string') {
      // Extract email from "Name <email>" format
      const match = organizer.match(/(.+?)\s*<(.+?)>/);
      if (match) {
        return { name: match[1].trim(), email: match[2].trim() };
      }
      // Just email
      return { email: organizer.trim() };
    }
    
    return {
      name: organizer.params?.CN || organizer.name,
      email: organizer.val || organizer.email
    };
  }

  /**
   * Parse attendees list
   */
  private parseAttendees(attendees: any): Array<{ name?: string; email?: string; role?: string }> {
    if (!attendees) return [];
    
    const attendeeList = Array.isArray(attendees) ? attendees : [attendees];
    
    return attendeeList.map(attendee => {
      if (typeof attendee === 'string') {
        const match = attendee.match(/(.+?)\s*<(.+?)>/);
        if (match) {
          return { name: match[1].trim(), email: match[2].trim() };
        }
        return { email: attendee.trim() };
      }
      
      return {
        name: attendee.params?.CN || attendee.name,
        email: attendee.val || attendee.email,
        role: attendee.params?.ROLE || 'attendee'
      };
    });
  }

  /**
   * Parse basic event info from email text
   */
  private parseEmailText(emailContent: string): ExternalCalendarEvent[] {
    try {
      // Extract basic information using regex patterns
      const titleMatch = emailContent.match(/(?:Subject|Title):\s*(.+)/i);
      const dateMatch = emailContent.match(/(?:Date|When):\s*(.+)/i);
      const timeMatch = emailContent.match(/(?:Time):\s*(.+)/i);
      const locationMatch = emailContent.match(/(?:Location|Where):\s*(.+)/i);

      if (titleMatch && dateMatch) {
        const event: ExternalCalendarEvent = {
          uid: `extracted-${Date.now()}`,
          summary: titleMatch[1].trim(),
          description: emailContent,
          start: new Date(dateMatch[1].trim()),
          end: new Date(new Date(dateMatch[1].trim()).getTime() + 60 * 60 * 1000), // 1 hour default
          location: locationMatch ? locationMatch[1].trim() : '',
          status: 'CONFIRMED'
        };

        return [event];
      }

      return [];

    } catch (error) {
      console.error('[Calendar Reader] Error parsing email text:', error);
      return [];
    }
  }

  /**
   * Parse Google Calendar specific email format
   */
  private parseGoogleEmailFormat(emailContent: string): ExternalCalendarEvent[] {
    try {
      // Google Calendar invitations have specific patterns
      const eventDetails = this.parseEmailText(emailContent);
      
      // Additional Google-specific parsing can be added here
      return eventDetails;

    } catch (error) {
      console.error('[Calendar Reader] Error parsing Google format:', error);
      return [];
    }
  }
}

export default CalendarReader;