/**
 * Microsoft Calendar Integration Service
 * Provides real-time access to Microsoft Outlook/Office 365 Calendar events for AI analysis
 */
import { CalendarAIAgent, CalendarEvent } from "./calendar-ai-agent";
import { db } from "../db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { getBaseUrl } from "../utils/url-helper";
import { coachCalendarService } from "./coach-calendar-service";

export interface MicrosoftCalendarCredentials {
  accessToken: string;
  refreshToken: string;
  clientId?: string;
  clientSecret?: string;
  tenantId?: string;
  userId?: number;
}
export interface MicrosoftTokenCredentials {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
  refresh_token: string;
  id_token: string;
}
export interface MicrosoftCalendarEvent {
  id: string;
  subject: string;
  body: {
    content: string;
    contentType: string;
  };
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
  location?: {
    displayName: string;
    address?: any;
  };
  attendees?: Array<{
    emailAddress: {
      address: string;
      name: string;
    };
    status: {
      response: string;
      time: string;
    };
  }>;
  organizer?: {
    emailAddress: {
      address: string;
      name: string;
    };
  };
  importance: string;
  sensitivity: string;
  showAs: string;
  createdDateTime: string;
  lastModifiedDateTime: string;
}
const clientId = process.env.MICROSOFT_CLIENT_ID!;
const clientSecret = process.env.MICROSOFT_CLIENT_SECRET!;
export const MSAuthScopes = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "https://graph.microsoft.com/Calendars.Read",
  "https://graph.microsoft.com/Calendars.ReadWrite",
];
export class MicrosoftCalendarIntegration {
  private static instance: MicrosoftCalendarIntegration;
  private calendarAI: CalendarAIAgent;
  private baseUrl = "https://graph.microsoft.com/v1.0";

  public static getInstance(): MicrosoftCalendarIntegration {
    if (!MicrosoftCalendarIntegration.instance) {
      MicrosoftCalendarIntegration.instance =
        new MicrosoftCalendarIntegration();
    }
    return MicrosoftCalendarIntegration.instance;
  }

  private constructor() {
    this.calendarAI = CalendarAIAgent.getInstance();
  }

  /**
   * Get OAuth2 authorization URL for Microsoft Calendar access
   */
  getAuthorizationUrl(userId: number): string {
    try {
      const redirectUri =
        process.env.MICROSOFT_REDIRECT_URI ||
        `${getBaseUrl()}/api/calendar-ai/microsoft/callback`;

      if (!clientId || !clientSecret) {
        throw new Error("Microsoft Calendar credentials not configured");
      }

      const scope =
        "https://graph.microsoft.com/calendars.read https://graph.microsoft.com/calendars.read.shared https://graph.microsoft.com/user.read offline_access";

      const authUrl = new URL(
        "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
      );
      authUrl.searchParams.set("client_id", clientId);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("redirect_uri", redirectUri);
      authUrl.searchParams.set("scope", scope);
      authUrl.searchParams.set("state", userId.toString());
      authUrl.searchParams.set("response_mode", "query");

      const finalAuthUrl = authUrl.toString();
      console.log(
        "[Microsoft Calendar] Generated auth URL:",
        finalAuthUrl.substring(0, 100) + "...",
      );
      return finalAuthUrl;
    } catch (error) {
      console.error("[Microsoft Calendar] Error generating auth URL:", error);
      throw new Error(
        `Failed to generate Microsoft Calendar authorization URL: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Exchange authorization code for access tokens
   */
  async exchangeCodeForTokens(
    code: string,
  ): Promise<MicrosoftCalendarCredentials> {
    const tokenUrl =
      "https://login.microsoftonline.com/common/oauth2/v2.0/token";

    const params = new URLSearchParams();
    params.set("client_id", process.env.MICROSOFT_CLIENT_ID!);
    params.set("client_secret", process.env.MICROSOFT_CLIENT_SECRET!);
    params.set("code", code);
    params.set("grant_type", "authorization_code");
    params.set(
      "redirect_uri",
      process.env.MICROSOFT_REDIRECT_URI ||
        `${getBaseUrl()}/api/calendar-ai/microsoft/callback`,
    );

    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });

    if (!response.ok) {
      throw new Error(
        `Failed to exchange code for tokens: ${response.statusText}`,
      );
    }

    const tokens = await response.json();

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      clientId: process.env.MICROSOFT_CLIENT_ID!,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET!,
      tenantId: tokens.tenant_id,
    };
  }

  /**
   * Get upcoming events from Microsoft Calendar
   */
  async getUpcomingEvents(
    credentials: MicrosoftCalendarCredentials,
    timeMin: Date = new Date(Date.now() - 2 * 60 * 60 * 1000), // Start 2 hours ago to catch current events
    timeMax: Date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days ahead
    maxResults: number = 50,
  ): Promise<MicrosoftCalendarEvent[]> {
    try {
      const url = new URL(`${this.baseUrl}/me/events`);
      // Use a broader time range and let the application filter appropriately
      url.searchParams.set(
        "$filter",
        `start/dateTime ge '${timeMin.toISOString()}'`,
      );
      url.searchParams.set("$orderby", "start/dateTime");
      url.searchParams.set("$top", maxResults.toString());
      url.searchParams.set(
        "$select",
        "id,subject,body,start,end,location,attendees,organizer,importance,sensitivity,showAs,createdDateTime,lastModifiedDateTime",
      );

      console.log(
        "[Microsoft Calendar] Fetching events with URL:",
        url.toString(),
      );
      console.log("[Microsoft Calendar] Time range:", {
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
      });
      console.log(
        "[Microsoft Calendar] Access token exists:",
        !!credentials.accessToken,
      );
      console.log(
        "[Microsoft Calendar] Access token length:",
        credentials.accessToken?.length || 0,
      );

      const response = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${credentials.accessToken}`,
          "Content-Type": "application/json",
        },
      });

      console.log("[Microsoft Calendar] Response status:", response.status);
      console.log(
        "[Microsoft Calendar] Response headers:",
        Object.fromEntries(response.headers),
      );

      if (!response.ok) {
        const refreshedCredential = this.checkErrorAndRefreshAccessToken(
          credential.userId,
          response,
        );
        if (refreshedCredential?.accessToken) {
          return this.getUpcomingEvents(
            refreshedCredential,
            timeMin,
            timeMax,
            maxResults,
          );
        }

        throw new Error(
          `Failed to fetch calendar events: ${response.status} ${response.statusText} - ${errorText}`,
        );
      }

      const data = await response.json();
      console.log(
        "[Microsoft Calendar] Raw API response:",
        JSON.stringify(data, null, 2),
      );
      console.log(
        "[Microsoft Calendar] Number of events returned:",
        data.value?.length || 0,
      );

      if (data.value && data.value.length > 0) {
        console.log(
          "[Microsoft Calendar] First event sample:",
          JSON.stringify(data.value[0], null, 2),
        );
      }

      return data.value || [];
    } catch (error) {
      console.error("[Microsoft Calendar] Error fetching events:", error);
      throw new Error(
        "Failed to fetch calendar events from Microsoft Calendar",
      );
    }
  }

  /**
   * Get calendar events from Microsoft Calendar
   */
  async getCalendarEvents(
    credentials: MicrosoftCalendarCredentials,
    timeMin: Date,
    timeMax: Date,
  ) {
    const events = await this.getUpcomingEvents(credentials, timeMin, timeMax);

    const mappedEvents = events.map((event) => {
      const showAs = event.showAs?.toLowerCase();
      const isCancelled = event.isCancelled === true;

      let status: "booked" | "available";

      if (isCancelled) {
        status = "available";
      } else if (showAs === "free" || showAs === "unknown") {
        status = "available";
      } else {
        status = "booked";
      }

      return {
        id: event.id,
        summary: event.subject || "No title",
        description: event.body?.content || "",
        start: {
          dateTime: event.start?.dateTime || "",
          timeZone: event.start?.timeZone || "UTC",
        },
        end: {
          dateTime: event.end?.dateTime || "",
          timeZone: event.end?.timeZone || "UTC",
        },
        location: event.location?.displayName || "",
        attendees:
          event.attendees?.map((attendee) => ({
            email: attendee.emailAddress?.address || "",
            displayName: attendee.emailAddress?.name || "",
            responseStatus: attendee.status?.response || "",
          })) || [],
        organizer: {
          email: event.organizer?.emailAddress?.address || "",
          displayName: event.organizer?.emailAddress?.name || "",
        },
        status,
        created: event.createdDateTime || "",
        updated: event.lastModifiedDateTime || "",
      };
    });
    
    console.log(
      "[microsoft Calendar] Fetched events:",
      "start date",
      timeMin,
      "end date",
      timeMax,

      JSON.stringify(mappedEvents, null, 2),
    );
    return mappedEvents;
  }
  /**
   * Convert Microsoft Calendar event to internal format
   */
  convertToInternalEvent(
    microsoftEvent: MicrosoftCalendarEvent,
    userId: number,
  ): CalendarEvent {
    return {
      id: `microsoft_${microsoftEvent.id}`,
      title: microsoftEvent.subject,
      description: microsoftEvent.body?.content || "",
      startTime: new Date(microsoftEvent.start.dateTime),
      endTime: new Date(microsoftEvent.end.dateTime),
      location: microsoftEvent.location?.displayName || "",
      attendees:
        microsoftEvent.attendees?.map((attendee) => ({
          name: attendee.emailAddress.name || attendee.emailAddress.address,
          email: attendee.emailAddress.address,
          role: "attendee",
        })) || [],
      organizer: {
        name:
          microsoftEvent.organizer?.emailAddress.name ||
          microsoftEvent.organizer?.emailAddress.address ||
          "Unknown",
        email: microsoftEvent.organizer?.emailAddress.address || "",
      },
      meetingType: this.detectMeetingType(microsoftEvent),
    };
  }

  async checkErrorAndRefreshAccessToken(
    userId: number,
    response: any,
  ): Promise<any> {
    try {
      const errorBody = await response.json();
      const errorCode = errorBody?.error?.code;
      const errorMessage = errorBody?.error?.message;
      const error = errorBody?.error;
      const errorDescription = errorBody?.error_description || "";

      console.error(
        "[Microsoft Calendar] Error response body:",
        errorMessage || errorDescription,
      );

      //  Access token expired
      if (
        response.status === 401 &&
        errorCode === "InvalidAuthenticationToken"
      ) {
        console.warn(
          "[Microsoft Calendar] Access token expired. Attempting refresh...",
        );
        return await this.refreshAccessTokenAndUpdateCredentials(userId);
      }

      const isRefreshExpired =
        error === "invalid_grant" && errorDescription.includes("AADSTS700082"); // or AADSTS700081 for inactivity

      if (isRefreshExpired) {
        throw new Error("Refresh token expired — user must reauthenticate");
      }

      throw new Error(
        `Unhandled token error: ${errorDescription || response.statusText}`,
      );
    } catch (err) {
      if (err?.message?.includes("Refresh token expired")) {
        throw new Error("Refresh token expired — user must reauthenticate");
      }
      throw err;
    }
  }

  /**
   * Process upcoming Microsoft Calendar events for a user
   */
  async processUpcomingEventsForUser(
    userId: number,
    credentials: MicrosoftCalendarCredentials,
    hoursAhead: number = 24,
  ): Promise<{
    eventsProcessed: number;
    nudgesScheduled: number;
    errors: string[];
  }> {
    try {
      console.log(
        `[Microsoft Calendar] Processing upcoming events for user ${userId}`,
      );

      const timeMax = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
      const microsoftEvents = await this.getUpcomingEvents(
        credentials,
        new Date(),
        timeMax,
      );

      console.log(
        `[Microsoft Calendar] Found ${microsoftEvents.length} upcoming events`,
      );

      let nudgesScheduled = 0;
      const errors: string[] = [];

      // Get user details
      const user = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      const userInfo = user[0];
      if (!userInfo) {
        throw new Error("User not found");
      }

      for (const microsoftEvent of microsoftEvents) {
        try {
          // Skip past events
          if (new Date(microsoftEvent.start.dateTime) <= new Date()) {
            continue;
          }

          // Convert to internal format
          const internalEvent = this.convertToInternalEvent(
            microsoftEvent,
            userId,
          );

          // Generate preparation nudge using AI
          await this.calendarAI.generateSessionPreparationNudge(
            {
              id: internalEvent.id,
              title: internalEvent.title,
              description: internalEvent.description,
              scheduledAt: internalEvent.startTime,
              duration: Math.round(
                (internalEvent.endTime.getTime() -
                  internalEvent.startTime.getTime()) /
                  (1000 * 60),
              ),
              meetingUrl: internalEvent.location || "",
              coachName: internalEvent.organizer.name,
              coachEmail: internalEvent.organizer.email,
              objectives:
                internalEvent.description ||
                `Prepare for: ${internalEvent.title}`,
              status: "scheduled",
            },
            userInfo,
          );

          nudgesScheduled++;
          console.log(
            `[Microsoft Calendar] Scheduled preparation nudge for: ${internalEvent.title}`,
          );
        } catch (eventError) {
          console.error(
            `[Microsoft Calendar] Error processing event ${microsoftEvent.id}:`,
            eventError,
          );
          errors.push(
            `Event "${microsoftEvent.subject}": ${(eventError as Error).message}`,
          );
        }
      }

      return {
        eventsProcessed: microsoftEvents.length,
        nudgesScheduled,
        errors,
      };
    } catch (error) {
      console.error(
        "[Microsoft Calendar] Error processing upcoming events:",
        error,
      );
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(
    credentials: MicrosoftCalendarCredentials,
  ): Promise<MicrosoftTokenCredentials> {
    try {
      console.log('[Microsoft Calendar] Refreshing access token', JSON.stringify(credentials,null,2))
      const tokenUrl =
        "https://login.microsoftonline.com/common/oauth2/v2.0/token";

      const params = new URLSearchParams();
      params.set("client_id", clientId);
      params.set("client_secret", clientSecret);
      params.set("refresh_token", credentials.refreshToken);
      params.set("grant_type", "refresh_token");
      params.set("scope", MSAuthScopes.join(" "));

      const response = await fetch(tokenUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params,
      });

      const responseBody = await response.json();
      if (!response.ok) {
        const errorDescription = responseBody?.error_description || "";
        const isRefreshExpired =
          responseBody?.error === "invalid_grant" &&
          errorDescription?.includes("AADSTS700082");

        if (isRefreshExpired) {
          throw new Error(
            "Refresh token expired — user must reauthenticate",
          );
        }

        throw new Error(
          `Failed to refresh access token: ${responseBody?.error_description || response?.statusText}`,
        );
      }
      return responseBody;
    } catch (error) {
      console.error(
        "[Microsoft Calendar] Error refreshing access token:",
        error,
      );
      throw new Error(error);
    }
  }

  /**
   * Refresh access token and update in db
   */
  async refreshAccessTokenAndUpdateCredentials(userId: number) {
    try {
      const credentials = await coachCalendarService.getCalendarCredentials(
        userId,
        "microsoft",
      );

      if (!credentials || !credentials?.length) {
        throw new Error("No credentials found");
      }
      const credential = credentials[0];
      if (!credential?.refreshToken || !credential?.accessToken) {
        throw new Error("No refresh or access token found in the credential");
      }
      const refreshedCredentials = await this.refreshAccessToken(
        credential as GoogleCalendarCredentials,
      );
      console.log(
        "[Microsoft Calendar] refreshed access token",
        JSON.stringify(refreshedCredentials, null, 2),
      );
      return await coachCalendarService.updateCalendarCredentials(
        "microsoft",
        {
          accessToken: refreshedCredentials?.access_token || "",
          tokenExpiry: refreshedCredentials?.expires_in
            ? new Date(Date.now()+refreshedCredentials.expires_in*1000)
            : null,
          refreshToken:
            refreshedCredentials?.refresh_token ||
            credential?.refreshToken ||
            "",
        },
        userId,
      );
    } catch (error) {
      console.error(
        "[Microsoft Calendar] Error refreshing token and updating credentials:",
        error,
      );
      throw error;
    }
  }

  /**
   * Create a test calendar event in Microsoft Calendar
   */
  async createTestEvent(
    credentials: MicrosoftCalendarCredentials,
  ): Promise<MicrosoftCalendarEvent> {
    try {
      const now = new Date();
      const startTime = new Date(now.getTime() + 30 * 60 * 1000); // 30 minutes from now
      const endTime = new Date(startTime.getTime() + 60 * 60 * 1000); // 1 hour duration

      const eventData = {
        subject: "Coaching Platform - Test Session",
        body: {
          contentType: "HTML",
          content:
            "This is a test coaching session created to verify Microsoft Calendar integration. Focus areas: Leadership development, Communication skills.",
        },
        start: {
          dateTime: startTime.toISOString(),
          timeZone: "UTC",
        },
        end: {
          dateTime: endTime.toISOString(),
          timeZone: "UTC",
        },
        location: {
          displayName: "Microsoft Teams Meeting",
        },
        importance: "normal",
      };

      console.log(
        "[Microsoft Calendar] Creating test event:",
        JSON.stringify(eventData, null, 2),
      );

      const response = await fetch(`${this.baseUrl}/me/events`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${credentials.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          "[Microsoft Calendar] Error creating test event:",
          errorText,
        );
        throw new Error(
          `Failed to create test event: ${response.status} ${response.statusText}`,
        );
      }

      const createdEvent = await response.json();
      console.log(
        "[Microsoft Calendar] Test event created successfully:",
        createdEvent.id,
      );

      return createdEvent;
    } catch (error) {
      console.error("[Microsoft Calendar] Error creating test event:", error);
      throw new Error("Failed to create test calendar event");
    }
  }

  /**
   * Detect meeting type from Microsoft Calendar event
   */
  private detectMeetingType(
    event: MicrosoftCalendarEvent,
  ): CalendarEvent["meetingType"] {
    const title = event.subject.toLowerCase();
    const description = (event.body?.content || "").toLowerCase();

    if (
      title.includes("coaching") ||
      title.includes("1:1") ||
      title.includes("one-on-one")
    ) {
      return "coaching";
    }

    if (
      title.includes("training") ||
      title.includes("workshop") ||
      title.includes("learning")
    ) {
      return "training";
    }

    if (
      title.includes("assessment") ||
      title.includes("review") ||
      title.includes("evaluation")
    ) {
      return "assessment";
    }

    if (
      title.includes("team") ||
      (event.attendees && event.attendees.length > 3)
    ) {
      return "team";
    }

    if (event.attendees && event.attendees.length === 2) {
      return "one-on-one";
    }

    return "other";
  }

  /**
   * Validate Microsoft Calendar credentials
   */
  async validateCredentials(
    credentials: MicrosoftCalendarCredentials,
  ): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/me`, {
        headers: {
          Authorization: `Bearer ${credentials.accessToken}`,
          "Content-Type": "application/json",
        },
      });

      return response.ok;
    } catch (error) {
      console.error(
        "[Microsoft Calendar] Credential validation failed:",
        error,
      );
      return false;
    }
  }

  /**
   * Get user's calendar information
   */
  async getUserCalendarInfo(
    credentials: MicrosoftCalendarCredentials,
  ): Promise<{
    displayName: string;
    email: string;
    timeZone: string;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/me`, {
        headers: {
          Authorization: `Bearer ${credentials.accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get user info: ${response.statusText}`);
      }

      const userInfo = await response.json();

      return {
        displayName: userInfo.displayName || "Unknown User",
        email:
          userInfo.mail || userInfo.userPrincipalName || "unknown@example.com",
        timeZone: userInfo.mailboxSettings?.timeZone || "UTC",
      };
    } catch (error) {
      console.error("[Microsoft Calendar] Error getting user info:", error);
      throw new Error("Failed to get user calendar information");
    }
  }
}

export default MicrosoftCalendarIntegration;
