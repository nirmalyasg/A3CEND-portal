import { Router } from "express";
import { google } from "googleapis";
import { Client } from "@microsoft/microsoft-graph-client";
import { AuthenticationProvider } from "@microsoft/microsoft-graph-client";
import { db } from "../db";
import { calendarCredentials } from "../../shared/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { getBaseUrl } from "../utils/url-helper";
import {
  coachCalendarService,
  defaultWorkingHours,
} from "../services/coach-calendar-service";
import { storage } from "../storage";
import { GoogleCalendarIntegration } from "../services/google-calendar-integration";
import {
  MSAuthScopes,
  MicrosoftCalendarIntegration,
} from "../services/microsoft-calendar-integration";
const googleMSCalendarRouter = Router();

// Google Calendar OAuth setup
const getGoogleOAuth2Client = () => {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${getBaseUrl()}/api/calendar-auth/google/callback`,
  );
};

const googleCalendar = GoogleCalendarIntegration.getInstance();
const microsoftCalendar = MicrosoftCalendarIntegration.getInstance();

// Microsoft Graph OAuth setup
class MSGraphAuthProvider implements AuthenticationProvider {
  constructor(private accessToken: string) {}

  async getAccessToken(): Promise<string> {
    return this.accessToken;
  }
}

// Google Calendar Authentication Routes
googleMSCalendarRouter.get("/google/connect", requireAuth, async (req, res) => {
  try {
    const oauth2Client = getGoogleOAuth2Client();

    const scopes = [
      "https://www.googleapis.com/auth/calendar.readonly",
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/userinfo.profile",
    ];

    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: scopes,
      prompt: "consent",
      state: JSON.stringify({ userId: req.user!.id }),
    });

    res.json({
      success: true,
      data: { authUrl: url },
    });
  } catch (error) {
    console.error("[Calendar Auth] Error generating Google auth URL:", error);
    res.status(500).json({
      success: false,
      message:  error?.message|| "Failed to generate authorization URL",
      error

    });
  }
});
googleMSCalendarRouter.get("/google/callback", async (req, res) => {
  try {
    const { code, state, error } = req.query;

    // Handle OAuth errors (like access_denied)
    if (error) {
      console.error("Google OAuth error:", error);
      const errorMessage =
        error === "access_denied" ? "access_denied" : "auth_failed";
      return res.redirect(
        `/coach-dashboard?tab=availability&error=${errorMessage}`,
      );
    }

    if (!code || !state) {
      console.error("Missing code or state in Google callback");
      return res.redirect(
        "/coach-dashboard?tab=availability&error=missing_params",
      );
    }

    const { userId } = JSON.parse(state as string);
    const oauth2Client = getGoogleOAuth2Client();

    // Exchange code for tokens
    const { tokens } = await oauth2Client.getToken(code as string);
    console.log("Google tokens:", JSON.stringify(tokens, null, 2));
    oauth2Client.setCredentials(tokens);

    // Get user info from Google
    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();
    console.log("Google user info:", JSON.stringify(userInfo, null, 2));
    // Store credentials in database
    await db
      .insert(calendarCredentials)
      .values({
        userId: userId,
        provider: "google",
        accessToken: tokens.access_token!,
        refreshToken: tokens.refresh_token || "",
        refreshTokenExpiresAt: tokens?.refresh_token_expires_in
          ? new Date(Date.now() + tokens.refresh_token_expires_in * 1000)
          : null,
        tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
        scope:
          tokens.scope ||
          "https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events",
        email: userInfo.data.email!,
        displayName: userInfo.data.name || userInfo.data.email!,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: [calendarCredentials.userId, calendarCredentials.provider],
        set: {
          accessToken: tokens.access_token!,
          refreshToken: tokens.refresh_token || "",
          refreshTokenExpiresAt: tokens?.refresh_token_expires_in
            ? new Date(Date.now() + tokens.refresh_token_expires_in * 1000)
            : null,
          tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
          scope:
            tokens.scope ||
            "https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events",
          email: userInfo.data.email!,
          displayName: userInfo.data.name || userInfo.data.email!,
          isActive: true,
          updatedAt: new Date(),
        },
      });
    try {
      const coach = await storage.getCoachByUserId(userId);
      if (coach) {
        coachCalendarService.upsertCoachCalendarSettings(coach.id, {
          coachId: coach.id,
          workingHours: defaultWorkingHours,
        });
      }
    } catch (e) {
      console.error("Error upserting coach calendar settings", e);
    }

    // Redirect to coach dashboard with success message
    res.redirect("/coach-dashboard?tab=availability&calendar=connected");
  } catch (error) {
    console.error("[Calendar Auth] Error in Google callback:", error);
    res.redirect("/coach-dashboard?tab=availability&calendar=error");
  }
});

// Microsoft Calendar Authentication Routes
googleMSCalendarRouter.get(
  "/microsoft/connect",
  requireAuth,
  async (req, res) => {
    try {
      const clientId = process.env.MICROSOFT_CLIENT_ID;
      const redirectUri = `${getBaseUrl()}/api/calendar-auth/microsoft/callback`;

      const authUrl =
        `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
        `client_id=${clientId}&` +
        `response_type=code&` +
        `prompt=consent&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(MSAuthScopes.join(" "))}&` +
        `state=${JSON.stringify({ userId: req.user!.id })}`;

      res.json({
        success: true,
        data: { authUrl },
      });
    } catch (error) {
      console.error(
        "[Calendar Auth] Error generating Microsoft auth URL:",
        error,
      );
      res.status(500).json({
        success: false,
        message:  error?.message|| "Failed to generate authorization URL",
        error

      });
    }
  },
);

googleMSCalendarRouter.get("/microsoft/callback", async (req, res) => {
  try {
    const { code, state } = req.query;

    if (!code || !state) {
      return res.status(400).json({
        success: false,
        error: "Missing authorization code or state",
      });
    }

    const { userId } = JSON.parse(state as string);

    // Exchange code for access token
    const tokenResponse = await fetch(
      "https://login.microsoftonline.com/common/oauth2/v2.0/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: process.env.MICROSOFT_CLIENT_ID!,
          client_secret: process.env.MICROSOFT_CLIENT_SECRET!,
          code: code as string,
          prompt: "consent",
          grant_type: "authorization_code",
          redirect_uri: `${getBaseUrl()}/api/calendar-auth/microsoft/callback`,
          scope: MSAuthScopes.join(" "),
        }),
      },
    );

    const tokens = await tokenResponse.json();
    console.log("Microsoft auth tokens:", JSON.stringify(tokens, null, 2));

    if (!tokens.access_token) {
      throw new Error("Failed to get access token from Microsoft");
    }

    // Get user info from Microsoft Graph
    const graphClient = Client.initWithMiddleware({
      authProvider: new MSGraphAuthProvider(tokens.access_token),
    });

    const userInfo = await graphClient.api("/me").get();

    console.log("Microsoft user info:", JSON.stringify(userInfo, null, 2));

    // Store credentials in database
    await db
      .insert(calendarCredentials)
      .values({
        userId: userId,
        provider: "microsoft",
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || null,
        tokenExpiry: tokens.expires_in
          ? new Date(Date.now() + tokens.expires_in * 1000)
          : null,
        providerUserId: userInfo.id,
        email: userInfo.mail || userInfo.userPrincipalName,
        displayName: userInfo.displayName || userInfo.givenName,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: [calendarCredentials.userId, calendarCredentials.provider],
        set: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token || null,
          tokenExpiry: tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000)
            : null,
          email: userInfo.mail || userInfo.userPrincipalName,
          displayName: userInfo.displayName || userInfo.givenName,
          isActive: true,
          updatedAt: new Date(),
        },
      });

    // Redirect to coach dashboard with success message
    res.redirect("/coach-dashboard?tab=availability&calendar=connected");
  } catch (error) {
    console.error("[Calendar Auth] Error in Microsoft callback:", error);
    res.redirect("/coach-dashboard?tab=availability&calendar=error");
  }
});

// Get connected calendar accounts
googleMSCalendarRouter.get("/connected", requireAuth, async (req, res) => {
  try {
    const credentials = await db
      .select()
      .from(calendarCredentials)
      .where(
        and(
          eq(calendarCredentials.userId, req.user!.id),
          eq(calendarCredentials.isActive, true),
        ),
      );

    const connectedAccounts = credentials.map((cred) => ({
      provider: cred.provider,
      email: cred.email,
      connectedAt: cred.createdAt,
      isExpired: cred.tokenExpiry ? new Date() > cred.tokenExpiry : false,
    }));

    res.json({
      success: true,
      data: connectedAccounts,
    });
  } catch (error) {
    console.error("[Calendar Auth] Error getting connected accounts:", error);
    res.status(500).json({
      success: false,
      message:  error?.message|| "Failed to get connected accounts",
      error

    });
  }
});

// Disconnect calendar account
googleMSCalendarRouter.delete(
  "/:provider/disconnect",
  requireAuth,
  async (req, res) => {
    try {
      const { provider } = req.params;

      await db
        .update(calendarCredentials)
        .set({ isActive: false, updatedAt: new Date() })
        .where(
          and(
            eq(calendarCredentials.userId, req.user!.id),
            eq(
              calendarCredentials.provider,
              provider as "google" | "microsoft",
            ),
          ),
        );

      res.json({
        success: true,
        message: `${provider} calendar disconnected successfully`,
      });
    } catch (error) {
      console.error("[Calendar Auth] Error disconnecting calendar:", error);
      res.status(500).json({
        success: false,
        message:  error?.message|| "Failed to disconnect calendar",
        error
      });
    }
  },
);
// refresh google calendar account
googleMSCalendarRouter.post(
  "/:provider/refresh",
  requireAuth,
  async (req, res) => {
    try {
      const userId = req.user!.id;
      const { provider } = req.params;

      let creds;
      if (provider === "google") {
        creds =
          await googleCalendar.refreshAccessTokenAndUpdateCredentials(userId);
      } else if (provider === "microsoft") {
        creds =
          await microsoftCalendar.refreshAccessTokenAndUpdateCredentials(
            userId,
          );
      }
      res.json({
        success: true,
        data: creds,
      });
    } catch (error) {
      console.error("[Calendar Auth] Error refreshing calendar:", error);
      res.status(500).json({
        success: false,
        message: error?.message|| "Failed to refresh google calendar",
        error: error,
      });
    }
  },
);

export default googleMSCalendarRouter;
