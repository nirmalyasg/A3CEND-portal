/**
 * Google Calendar Integration Service
 * Provides real-time access to Google Calendar events for AI analysis
 */
import { google } from "googleapis";
// import { CalendarAIAgent, CalendarEvent } from './calendar-ai-agent';
import { db } from "../db";
import { users, CalendarCredentials } from "@shared/schema";
import { eq } from "drizzle-orm";
import { coachCalendarService } from "./coach-calendar-service";
import { getBaseUrl } from "../utils/url-helper";
export interface GoogleCalendarCredentials {
  accessToken: string;
  refreshToken: string; 
  clientId?: string;
  clientSecret?: string;
  email?: string;
  displayName?: string;
  userId?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: {
    dateTime: string;
    timeZone?: string;
  };
  end: {
    dateTime: string;
    timeZone?: string;
  };
  location?: string;
  attendees?: Array<{
    email: string;
    displayName?: string;
    responseStatus?: string;
  }>;
  organizer?: {
    email: string;
    displayName?: string;
  };
  status: string;
  created: string;
  updated: string;
}
const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

export class GoogleCalendarIntegration {
  private static instance: GoogleCalendarIntegration;
  // private calendarAI: CalendarAIAgent;

  public static getInstance(): GoogleCalendarIntegration {
    if (!GoogleCalendarIntegration.instance) {
      GoogleCalendarIntegration.instance = new GoogleCalendarIntegration();
    }
    return GoogleCalendarIntegration.instance;
  }

  private constructor() {
    // this.calendarAI = CalendarAIAgent.getInstance();
  }

  /**
   * Get OAuth2 authorization URL for Google Calendar access
   */
  getAuthorizationUrl(userId: number, baseUrl?: string): string {
    try {
      // Dynamic redirect URI based on current request or environment
      let redirectUri = process.env.GOOGLE_REDIRECT_URI;
      if (!redirectUri) {
        if (baseUrl) {
          redirectUri = `${baseUrl}/api/calendar-ai/google/callback`;
        } else {
          redirectUri = `${getBaseUrl()}/api/calendar-ai/google/callback`;
        }
      }

      if (!clientId || !clientSecret) {
        throw new Error("Google Calendar credentials not configured");
      }

      const oauth2Client = new google.auth.OAuth2(
        clientId,
        clientSecret,
        redirectUri,
      );

      const scopes = [
        "https://www.googleapis.com/auth/calendar.readonly",
        "https://www.googleapis.com/auth/calendar.events.readonly",
        "https://www.googleapis.com/auth/userinfo.email",
        "https://www.googleapis.com/auth/userinfo.profile",
      ];

      const authUrl = oauth2Client.generateAuthUrl({
        access_type: "offline",
        scope: scopes,
        state: userId.toString(),
        prompt: "consent",
      });

      return authUrl;
    } catch (error) {
      console.error("[Google Calendar] Error generating auth URL:", error);
      throw error;
    }
  }

  /**
   * Exchange authorization code for access tokens
   */
  async exchangeCodeForTokens(
    code: string,
    userId: number,
  ): Promise<GoogleCalendarCredentials> {
    try {
      const redirectUri =
        process.env.GOOGLE_REDIRECT_URI ||
        `${getBaseUrl()}/api/calendar-ai/google/callback`;

      const oauth2Client = new google.auth.OAuth2(
        clientId,
        clientSecret,
        redirectUri,
      );

      const { tokens } = await oauth2Client.getToken(code);

      if (!tokens.access_token) {
        throw new Error("No access token received");
      }

      // Get user info
      oauth2Client.setCredentials(tokens);
      const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
      const userInfo = await oauth2.userinfo.get();

      return {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || "",
        clientId: clientId!,
        clientSecret: clientSecret!,
        email: userInfo.data.email || "",
        displayName: userInfo.data.name || "",
      };
    } catch (error) {
      console.error(
        "[Google Calendar] Error exchanging code for tokens:",
        error,
      );
      throw error;
    }
  }

  /**
   * Get calendar events for a specific time range
   */
  async getCalendarEvents(
    credentials: CalendarCredentials,
    startDate: Date,
    endDate: Date,
    calendarId: string = "primary",
  ): Promise<GoogleCalendarEvent[]> {
    try {
      console.log(
        "[Google Calendar] Fetching events for calendar:",
        credentials,
      );
      const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);

      oauth2Client.setCredentials({
        access_token: credentials.accessToken,
        refresh_token: credentials.refreshToken,
      });

      const calendar = google.calendar({ version: "v3", auth: oauth2Client });

      const response = await calendar.events.list({
        calendarId,
        timeMin: startDate.toISOString(),
        timeMax: endDate.toISOString(),
        singleEvents: true,
        orderBy: "startTime",
        maxResults: 1000,
      });

      const events = response.data.items || [];
      console.log(
        "[Google Calendar] Fetched events:",events?.length,
        "start date",
        startDate.toISOString(),
        "end date",
        endDate.toISOString()
      );
      return events.map((event) => ({
        id: event.id!,
        summary: event.summary || "No title",
        description: event.description || "",
        start: {
          dateTime: event.start?.dateTime || event.start?.date || "",
          timeZone: event.start?.timeZone,
        },
        end: {
          dateTime: event.end?.dateTime || event.end?.date || "",
          timeZone: event.end?.timeZone,
        },
        location: event.location || "",
        attendees:
          event.attendees?.map((attendee) => ({
            email: attendee.email!,
            displayName: attendee?.displayName || "",
            responseStatus: attendee.responseStatus || "",
          })) || [],
        organizer: {
          email: event.organizer?.email || "",
          displayName: event.organizer?.displayName || "",
        },
        status: event.status || "",
        created: event.created || "",
        updated: event.updated || "",
      }));
    } catch (error) {
      const status = error?.response?.status;
      const message = error?.response?.data?.error?.message;
      console.error(
        "[Google Calendar] Error fetching events:",
        JSON.stringify({ status, message, res: error?.response }),
      );

      if (
        status === 401 &&
        message === "Request had invalid authentication credentials." &&
        credentials?.refreshToken
      ) {
        try {
          const refreshedCredentials = await this.refreshAccessToken(
            credentials as GoogleCalendarCredentials,
          );
          console.log(
            "[Google Calendar] Access token expired, refreshing...",
            JSON.stringify(refreshedCredentials, null, 2),
          );
          await coachCalendarService.updateCalendarCredentials(
            "google",
            {
              accessToken: refreshedCredentials?.access_token || "",
              tokenExpiry: refreshedCredentials?.expiry_date
                ? new Date(refreshedCredentials?.expiry_date)
                : null,
              refreshToken:
                refreshedCredentials?.refresh_token ||
                credentials?.refreshToken ||
                "",
            },
            credentials.userId,
            credentials.email!,
          );
          return await this.getCalendarEvents(
            {
              ...credentials,
              accessToken: refreshedCredentials?.access_token,
            },
            startDate,
            endDate,
            calendarId,
          );
        } catch (refreshError) {
          console.error(
            "[Google Calendar] Failed to refresh access token:",
            refreshError,
          );
          throw refreshError;
        }
      }
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(credentials: GoogleCalendarCredentials): Promise<{
    access_token: string;
    expiry_date: number;
    token_type: "Bearer";
    scope?: string;
    id_token?: string;
    refresh_token?: string;
  }> {
    try {
      const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);

      oauth2Client.setCredentials({
        refresh_token: credentials.refreshToken,
      });

      const { credentials: newCredentials } =
        await oauth2Client.refreshAccessToken();

      if (!newCredentials.access_token) {
        throw new Error("Failed to refresh access token");
      }

      return newCredentials;
    } catch (error) {
      console.error("[Google Calendar] Error refreshing token:", error);
      const status = error?.response?.status;
      const errorCode = error?.response?.data?.error;
      const errorDescription = error?.response?.data?.error_description;

      const isRefreshExpired =
        status === 400 &&
        (errorCode === "invalid_grant" || errorCode === "invalid_request") &&
        errorDescription
          ?.toLowerCase()
          .includes("token has been expired" || "token has been revoked");

      if (isRefreshExpired) {
        throw new Error(
          "Refresh token expired or revoked — user must reauthenticate",
        );
      }
      throw error;
    }
  }

  async refreshAccessTokenAndUpdateCredentials(userId: number) {
    try {
      const credentials = await coachCalendarService.getCalendarCredentials(
        userId,
        "google",
      );

      if (!credentials || !credentials?.length) {
        throw new Error("No credentials found");
      }
      const credential = credentials[0];
      if (!credential?.refreshToken || !credential?.accessToken) {
        throw new Error("No refresh or acces token found in the credential");
      }
      const refreshedCredentials = await this.refreshAccessToken(
        credential as GoogleCalendarCredentials,
      );
      console.log(
        "[Google Calendar] refreshing access token",
        JSON.stringify(refreshedCredentials, null, 2),
      );
      return await coachCalendarService.updateCalendarCredentials(
        "google",
        {
          accessToken: refreshedCredentials?.access_token || "",
          tokenExpiry: refreshedCredentials?.expiry_date
            ? new Date(refreshedCredentials?.expiry_date)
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
        "[Google Calendar] Error refreshing token and updating credentials:",
        error,
      );
      throw error;
    }
  }

  /**
   * Check if credentials are valid
   */
  async validateCredentials(
    credentials: GoogleCalendarCredentials,
  ): Promise<boolean> {
    try {
      const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);

      oauth2Client.setCredentials({
        access_token: credentials.accessToken,
        refresh_token: credentials.refreshToken,
      });

      const calendar = google.calendar({ version: "v3", auth: oauth2Client });
      await calendar.calendarList.list({ maxResults: 1 });

      return true;
    } catch (error) {
      console.error("[Google Calendar] Credentials validation failed:", error);
      return false;
    }
  }
}
