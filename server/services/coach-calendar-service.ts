/**
 * Coach Calendar Service
 * Manages calendar integration for coaches, including availability detection,
 * slot publishing, and booking management
 */

import { db, pool } from "../db";
import {
  coaches,
  calendarCredentials,
  CalendarCredentials,
  coachAvailabilitySlots,
  coachCalendarSettings,
  coachingSessions,
} from "@shared/schema";
import { eq, and, gte, lte, isNull, or, inArray } from "drizzle-orm";
import { GoogleCalendarIntegration } from "./google-calendar-integration";
import { MicrosoftCalendarIntegration } from "./microsoft-calendar-integration";
export interface CalendarAvailabilitySlot {
  id?: number;
  startTime: Date;
  endTime: Date;
  status: "available" | "published" | "booked" | "blocked";
  slotType: "calendar_free" | "manual" | "recurring";
  timezone: string;
  sessionId?: number;
  metadata?: {
    calendarProvider?: "google" | "microsoft";
    originalEventId?: string;
    isRecurring?: boolean;
    bufferBefore?: number;
    bufferAfter?: number;
    coachingTopics?: number[];
  };
}

export interface CoachCalendarConfig {
  autoSyncEnabled: boolean;
  syncFrequency: number;
  bufferBefore: number;
  bufferAfter: number;
  startTime: string;
  endTime: string;
  slotDuration: number;
  maxBookingAdvance: number;
  minBookingAdvance: number;
  workingHours: {
    [key: string]: {
      enabled: boolean;
      startTime: string;
      endTime: string;
    };
  };
  blackoutDates: Array<{
    startDate: string;
    endDate: string;
    reason?: string;
  }>;
  availableTopics: number[];
}
export const defaultWorkingHours = {
  monday: { enabled: true, startTime: "09:00", endTime: "17:00" },
  tuesday: { enabled: true, startTime: "09:00", endTime: "17:00" },
  wednesday: { enabled: true, startTime: "09:00", endTime: "17:00" },
  thursday: { enabled: true, startTime: "09:00", endTime: "17:00" },
  friday: { enabled: true, startTime: "09:00", endTime: "17:00" },
  saturday: { enabled: false, startTime: "09:00", endTime: "17:00" },
  sunday: { enabled: false, startTime: "09:00", endTime: "17:00" },
};
export class CoachCalendarService {
  private static instance: CoachCalendarService;
  private googleCalendar: GoogleCalendarIntegration;
  private microsoftCalendar: MicrosoftCalendarIntegration;

  private constructor() {
    this.googleCalendar = GoogleCalendarIntegration.getInstance();
    this.microsoftCalendar = MicrosoftCalendarIntegration.getInstance();
  }

  public static getInstance(): CoachCalendarService {
    if (!CoachCalendarService.instance) {
      CoachCalendarService.instance = new CoachCalendarService();
    }
    return CoachCalendarService.instance;
  }

  /**
   * Sync coach's calendar and detect available slots
   */
  async syncCoachCalendar(
    coachId: number,
    provider?: string,
  ): Promise<{
    success: boolean;
    slotsDetected: number;
    slotsCreated: number;
    errors?: string[];
  }> {
    try {
      console.log(`[Coach Calendar] Starting sync for coach ${coachId}`);

      // Get coach and their settings
      const coach = await this.getCoachById(coachId);
      if (!coach) {
        throw new Error("Coach not found");
      }

      const settings = await this.getCoachCalendarSettings(coachId);
      if (!settings?.autoSyncEnabled) {
        throw new Error("Auto sync is disabled for this coach");
      }

      // Get calendar credentials
      const credentials = await this.getCalendarCredentials(
        coach.userId,
        provider,
      );
      if (credentials.length === 0) {
        throw new Error("No calendar credentials found");
      }

      let totalSlotsDetected = 0;
      let totalSlotsCreated = 0;
      const errors: string[] = [];

      // Sync each connected calendar
      for (const credential of credentials) {
        try {
          const result = await this.syncCalendarProvider(
            coachId,
            credential,
            settings,
          );
          totalSlotsDetected += result.slotsDetected;
          totalSlotsCreated += result.slotsCreated;
        } catch (error) {
          const errorMsg = `Error syncing ${credential.provider}: ${error instanceof Error ? error.message : "Unknown error"}`;
          errors.push(errorMsg);
          console.error(`[Coach Calendar] ${errorMsg}`);
        }
      }

      // Update last sync time
      await this.updateLastSyncTime(coachId);

      return {
        success: errors.length === 0,
        slotsDetected: totalSlotsDetected,
        slotsCreated: totalSlotsCreated,
        errors: errors.length > 0 ? errors : undefined,
      };
    } catch (error) {
      console.error(
        `[Coach Calendar] Error syncing calendar for coach ${coachId}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Sync a specific calendar provider
   */
  private async syncCalendarProvider(
    coachId: number,
    credential: CalendarCredentials,
    settings: CoachCalendarConfig,
  ): Promise<{ slotsDetected: number; slotsCreated: number }> {
    const now = new Date();
    const endDate = new Date(
      now.getTime() + settings.maxBookingAdvance * 24 * 60 * 60 * 1000,
    );
    console.log(`[Coach Calendar] syncCalendarProvider:`, JSON.stringify({ now, endDate, max:settings.maxBookingAdvance }, null, 2))

    let events: any[] = [];
    // Get events from the appropriate provider
    if (credential.provider === "google") {
      const cred = {
        accessToken: credential.accessToken,
        refreshToken: credential.refreshToken || "",
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        email: credential.email || "",
        displayName: credential.displayName || "",
      };
      events = await this.googleCalendar.getCalendarEvents(
        credential,
        now,
        endDate,
      );
    } else if (credential.provider === "microsoft") {
      const cred = {
        accessToken: credential.accessToken,
        refreshToken: credential.refreshToken,
        clientId: process.env.MICROSOFT_CLIENT_ID!,
        clientSecret: process.env.MICROSOFT_CLIENT_SECRET!,
        email: credential.email || "",
        displayName: credential.displayName || "",
      };
      events = await this.microsoftCalendar.getCalendarEvents(
        credential,
        now,
        endDate,
      );
    }
 
    // Detect free slots between events
    const freeSlots = this.detectFreeSlots(
      events,
      settings,
      now,
      endDate,
      credential.provider as "google" | "microsoft",
    );

    console.log(`[Coach Calendar] ${credential.provider} Detected ${freeSlots.length} free slots for coach ${coachId}`);
   
    // Create availability slots in database
    let slotsCreated = 0;
    const inserted = await this.replaceFutureAvailabilitySlots(coachId, freeSlots);
    slotsCreated = inserted?.length ?? 0;
    // for (const slot of freeSlots) {
    //   try {
    //     slotsCreated = slotsCreated+inserted?.length??0;
    //   } catch (error) {
    //     console.error(`[Coach Calendar] Error creating slot:`, error);
    //   }
    // }

    return {
      slotsDetected: freeSlots.length,
      slotsCreated,
    };
  }

  /**
   * Detect free slots between calendar events
   */
  private detectFreeSlots(
    events: any[],
    settings: CoachCalendarConfig,
    startDate: Date,
    endDate: Date,
    provider: "google" | "microsoft",
  ): CalendarAvailabilitySlot[] {
    const freeSlots: CalendarAvailabilitySlot[] = [];

    // Sort events by start time
    const sortedEvents = events
      .filter((event) => event.status !== "cancelled")
      .sort(
        (a, b) =>
          new Date(a.start.dateTime).getTime() -
          new Date(b.start.dateTime).getTime(),
      );

    // Generate working hours for each day
    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
  
      const dayName = currentDate
        .toLocaleDateString("en-US", { weekday: "long" })
        .toLowerCase();
      if (dayName === "sunday" || dayName === "saturday") {
        currentDate.setDate(currentDate.getDate() + 1);
        continue;
      }
      const workingHours = settings?.workingHours?.[dayName];

      // if (workingHours?.enabled) {
      const dayStart = new Date(currentDate);
      const [startHour, startMinute] = settings.startTime.split(":");
      dayStart.setHours(parseInt(startHour), parseInt(startMinute), 0, 0);

      const dayEnd = new Date(currentDate);
      const [endHour, endMinute] = settings.endTime.split(":");
      dayEnd.setHours(parseInt(endHour), parseInt(endMinute), 0, 0);

      // Find free slots for this day
      const dayEvents = sortedEvents.filter((event) => {
        const eventStart = new Date(event.start.dateTime);
        return eventStart.toDateString() === currentDate.toDateString();
      });

      const dayFreeSlots = this.findFreeSlotsInDay(
        dayStart,
        dayEnd,
        dayEvents,
        settings,
        provider,
      );

      freeSlots.push(...dayFreeSlots);
      // }

      currentDate.setDate(currentDate.getDate() + 1);
    }
  

    return freeSlots;
  }

  /**
   * Find free slots within a single day
   */
  // private findFreeSlotsInDay(
  //   dayStart: Date,
  //   dayEnd: Date,
  //   events: any[],
  //   settings: CoachCalendarConfig,
  //   provider: "google" | "microsoft",
  // ): CalendarAvailabilitySlot[] {
  //   const freeSlots: CalendarAvailabilitySlot[] = [];
  //   const minSlotDuration = settings.slotDuration; // 60 minutes minimum

  //   let currentTime = new Date(dayStart);

  //   for (const event of events) {
  //     const eventStart = new Date(event.start.dateTime);
  //     const eventEnd = new Date(event.end.dateTime);

  //     // Check if there's a gap before this event
  //     const gapDuration = eventStart.getTime() - currentTime.getTime();
  //     const gapMinutes = gapDuration / (1000 * 60);

  //     if (
  //       gapMinutes >=
  //       minSlotDuration + settings.bufferBefore + settings.bufferAfter
  //     ) {
  //       const slotStart = new Date(
  //         currentTime.getTime() + settings.bufferBefore * 60 * 1000,
  //       );
  //       const slotEnd = new Date(
  //         eventStart.getTime() - settings.bufferAfter * 60 * 1000,
  //       );
  //       console.log(
  //         `[Coach Calendar Sync] gap before findFreeSlotsInDay:`,
  //         JSON.stringify({ slotStart, slotEnd, provider }, null, 2),
  //       );
  //       freeSlots.push({
  //         startTime: slotStart,
  //         endTime: slotEnd,
  //         status: "available",
  //         slotType: "calendar_free",
  //         timezone: "UTC",
  //         metadata: {
  //           calendarProvider: provider,
  //           bufferBefore: settings.bufferBefore,
  //           bufferAfter: settings.bufferAfter,
  //         },
  //       });
  //     }

  //     currentTime = new Date(
  //       Math.max(currentTime.getTime(), eventEnd.getTime()),
  //     );
  //   }

  //   // Check for free time after the last event
  //   if (currentTime < dayEnd) {
  //     const gapDuration = dayEnd.getTime() - currentTime.getTime();
  //     const gapMinutes = gapDuration / (1000 * 60);

  //     if (gapMinutes >= minSlotDuration + settings.bufferBefore) {
  //       const slotStart = new Date(
  //         currentTime.getTime() + settings.bufferBefore * 60 * 1000,
  //       );
  //       console.log(
  //         `[Coach Calendar Sync] gap after findFreeSlotsInDay:`,
  //         JSON.stringify({ slotStart, dayEnd, provider }, null, 2),
  //       );
  //       freeSlots.push({
  //         startTime: slotStart,
  //         endTime: dayEnd,
  //         status: "available",
  //         slotType: "calendar_free",
  //         timezone: "UTC",
  //         metadata: {
  //           calendarProvider: provider,
  //           bufferBefore: settings.bufferBefore,
  //           bufferAfter: settings.bufferAfter,
  //         },
  //       });
  //     }
  //   }

  //   return freeSlots;
  // }

  private splitSlotIntoChunks(
    slotStart: Date,
    slotEnd: Date,
    slotDurationMs: number,
    provider: "google" | "microsoft",
    settings: CoachCalendarConfig,
  ): CalendarAvailabilitySlot[] {
    const chunks: CalendarAvailabilitySlot[] = [];

    const totalSlotBlock =
      (settings.bufferBefore + settings.bufferAfter) * 60 * 1000 +
      slotDurationMs;

    let current = new Date(slotStart);

    while (current.getTime() + totalSlotBlock <= slotEnd.getTime()) {
      const slotAvailableStart = new Date(
        current.getTime() + settings.bufferBefore * 60 * 1000,
      );
      const slotAvailableEnd = new Date(slotAvailableStart.getTime() + slotDurationMs);

      chunks.push({
        startTime: slotAvailableStart,
        endTime: slotAvailableEnd,
        status: "available",
        slotType: "calendar_free",
        timezone: "UTC",
        metadata: {
          calendarProvider: provider,
          bufferBefore: settings.bufferBefore,
          bufferAfter: settings.bufferAfter,
        },
      });

      // Move to the start of the next full block
      current = new Date(current.getTime() + totalSlotBlock);
    }

    return chunks;
  }

  private findFreeSlotsInDay(
    dayStart: Date,
    dayEnd: Date,
    events: any[],
    settings: CoachCalendarConfig,
    provider: "google" | "microsoft",
  ): CalendarAvailabilitySlot[] {
    const freeSlots: CalendarAvailabilitySlot[] = [];
    const slotDurationMs = settings.slotDuration * 60 * 1000; // Convert minutes to ms

    let currentTime = new Date(dayStart);

    for (const event of events) {
      const eventStart = new Date(event.start.dateTime);
      const eventEnd = new Date(event.end.dateTime);

      // Calculate gap between current time and next event start
      const slotStart = new Date(
        currentTime.getTime() + settings.bufferBefore * 60 * 1000,
      );
      const slotEnd = new Date(
        eventStart.getTime() - settings.bufferAfter * 60 * 1000,
      );

      if (slotEnd > slotStart) {
        // Split the free gap into chunks
        freeSlots.push(
          ...this.splitSlotIntoChunks(
            slotStart,
            slotEnd,
            slotDurationMs,
            provider,
            settings,
          ),
        );
      }

      // Move currentTime forward
      currentTime = new Date(Math.max(currentTime.getTime(), eventEnd.getTime()));
    }

    // Final gap after last event until dayEnd
    if (currentTime < dayEnd) {
      const slotStart = new Date(
        currentTime.getTime() + settings.bufferBefore * 60 * 1000,
      );
      const slotEnd = new Date(dayEnd);

      if (slotEnd > slotStart) {
        freeSlots.push(
          ...this.splitSlotIntoChunks(
            slotStart,
            slotEnd,
            slotDurationMs,
            provider,
            settings,
          ),
        );
      }
    }

    return freeSlots;
  }

  /**
   * Create an availability slot in the database
   */
  private async createAvailabilitySlot(
    coachId: number,
    slots: CalendarAvailabilitySlot[],
  ): Promise<Partial<CalendarAvailabilitySlot>[]> {
    if (slots.length === 0) return [];

    const values = slots.map((slot) => ({
      coachId,
      startTime: slot.startTime,
      endTime: slot.endTime,
      status: slot.status,
      slotType: slot.slotType,
      timezone: slot.timezone,
      metadata: slot.metadata,
      sessionId: slot?.sessionId || null,
    }));

    return await db
      .insert(coachAvailabilitySlots)
      .values(values)
      .onConflictDoNothing()
      .returning({ id: coachAvailabilitySlots.id });
  }
  /**
   * deletes existing future slots and inserts new ones
   */
  private async replaceFutureAvailabilitySlots(
    coachId: number,
    freeSlots: CalendarAvailabilitySlot[],
   ): Promise<{ slotsDetected: number; slotsCreated: number }> {
    if (freeSlots.length === 0) {
      console.log(`[Coach Calendar] No free slots to insert for coach ${coachId}`);
      return {
        slotsDetected: 0,
        slotsCreated: 0,
      };
    }
    const now = new Date();
    return await db.transaction(async (tx) => {
      // 1. Delete existing future slots
       const deleted = await tx.delete(coachAvailabilitySlots).where(
        and(
          eq(coachAvailabilitySlots.coachId, coachId),
          gte(coachAvailabilitySlots.startTime, now),
        ),
      ).returning();

      console.log(`[Coach Calendar] Deleted ${deleted?.length} future slots for coach ${coachId}`);
      // 2. Prepare insert values
      const values = freeSlots.map((slot) => ({
        coachId,
        startTime: slot.startTime,
        endTime: slot.endTime,
        status: slot.status,
        slotType: slot.slotType,
        timezone: slot.timezone,
        metadata: slot.metadata,
        sessionId: slot?.sessionId || null,
      }));

      // 3. Insert
      const inserted = await tx
        .insert(coachAvailabilitySlots)
        .values(values)
        .onConflictDoNothing()
        .returning({ id: coachAvailabilitySlots.id });

      return {
        slotsDetected: freeSlots.length,
        slotsCreated: inserted.length,
      };
    });
  }

  /**
   * Get coach calendar settings
   */
  async getCoachCalendarSettings(
    coachId: number,
  ): Promise<CoachCalendarConfig | null> {
    try {
      const settings = await db
        .select()
        .from(coachCalendarSettings)
        .where(eq(coachCalendarSettings.coachId, coachId))
        .limit(1);
 
      if (settings.length === 0) {
        // Return default settings
        return {
          autoSyncEnabled: true,
          syncFrequency: 60, // minutes
          bufferBefore: 0, // minutes
          bufferAfter: 0, // minutes
          maxBookingAdvance: 30, // days
          minBookingAdvance: 1, // days
          startTime: "09:00",
          endTime: "17:00",
          slotDuration: 60,
          workingHours: defaultWorkingHours,
          blackoutDates: [],
          availableTopics: [],
        };
      }

      // const s = settings?.[0];

      // return {
      //   autoSyncEnabled: s?.auto_sync_enabled,
      //   syncFrequency: s?.sync_frequency,
      //   bufferBefore: s?.buffer_before,
      //   bufferAfter: s?.buffer_after,
      //   maxBookingAdvance: s?.max_booking_advance,
      //   minBookingAdvance: s?.min_booking_advance,
      //   workingHours: s?.working_hours,
      //   blackoutDates: s?.blackout_dates,
      //   availableTopics: s?.available_topics,
      // }
      return settings?.[0] as CoachCalendarConfig;
    } catch (error) {
      console.error(`[Coach Calendar] Error getting settings:`, error);
      return null;
    }
  }

  /**
   * Get calendar credentials for a user
   */
  async getCalendarCredentials(
    userId: number,
    provider?: string,
  ): Promise<CalendarCredentials[]> {
    if (provider) {
      return await db
        .select()
        .from(calendarCredentials)
        .where(
          and(
            eq(calendarCredentials.userId, userId),
            eq(calendarCredentials.provider, provider),
            eq(calendarCredentials.isActive, true),
          ),
        );
    }
    return await db
      .select()
      .from(calendarCredentials)
      .where(
        and(
          eq(calendarCredentials.userId, userId),
          eq(calendarCredentials.isActive, true),
        ),
      );
  }

  /**
   * Updsert coach calendar settings
   */
  async upsertCoachCalendarSettings(
    coachId: number,
    settings: Partial<CoachCalendarConfig>,
  ): Promise<{ success: boolean }> {
    try {
      await db
        .insert(coachCalendarSettings)
        .values({
          ...settings,
          coachId,
        })
        .onConflictDoUpdate({
          target: [coachCalendarSettings.coachId],
          set: {
            ...settings,
          },
        });

      return { success: true };
    } catch (error) {
      console.error(`[Coach Calendar] Error upserting settings:`, error);
      throw error;
    }
  }
  /**
   * Update coach calendar settings
   */
  async updateCoachCalendarSettings(
    coachId: number,
    settings: Partial<CoachCalendarConfig>,
  ): Promise<{ success: boolean }> {
    try {
      await db
        .update(coachCalendarSettings)
        .set({
          ...settings,
        })
        .where(eq(coachCalendarSettings.coachId, coachId));

      return { success: true };
    } catch (error) {
      console.error(`[Coach Calendar] Error updating settings:`, error);
      throw error;
    }
  }
  async updateCalendarCredentials(
    provider: string,
    credentials: Partial<CalendarCredentials>,
    userId?: number,
    email?: string,
  ) {
    try {
      if (!userId && !email) {
        throw new Error("Either userId or email must be provided");
      }
      if (userId) {
        return await db
          .update(calendarCredentials)
          .set(credentials)
          .where(
            and(
              eq(calendarCredentials.userId, userId),
              eq(calendarCredentials.provider, provider),
            ),
          )
          .returning();
      }
      if (email) {
        return await db
          .update(calendarCredentials)
          .set(credentials)
          .where(
            and(
              eq(calendarCredentials.email, email),
              eq(calendarCredentials.provider, provider),
            ),
          )
          .returning();
      }
    } catch (e) {
      console.error(`[Coach Calendar] Error updating credentials:`, error);
      throw error;
    }
  }
  /**
   * Helper methods
   */
  private async getCoachById(coachId: number) {
    const result = await db
      .select()
      .from(coaches)
      .where(eq(coaches.id, coachId))
      .limit(1);

    return result[0] || null;
  }

  private async updateLastSyncTime(coachId: number) {
    await db
      .update(coachCalendarSettings)
      .set({ lastSyncAt: new Date() })
      .where(eq(coachCalendarSettings.coachId, coachId));
  }
}

export const coachCalendarService = CoachCalendarService.getInstance();
