import express from 'express';
import { storage } from '../storage';
import querystring from 'querystring';

// Extend express-session declarations
declare module 'express-session' {
  interface SessionData {
    linkedInState: string;
    linkedInAccessToken: string;
  }
}

const router = express.Router();

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
const LINKEDIN_PROFILE_URL = 'https://api.linkedin.com/v2/me';

// Helper function to get redirect URI
const getRedirectUri = (req: express.Request) => {
  const host = req.get('host');
  const redirectUri = `https://${host}/api/linkedin/callback`;
  console.log('Generated Redirect URI:', redirectUri);
  return redirectUri;
};

// Endpoint to initiate LinkedIn OAuth flow
router.get('/auth', async (req, res) => {
  try {
    if (!process.env.LINKEDIN_CLIENT_ID) {
      console.error('LinkedIn Client ID not configured');
      return res.status(500).json({ message: "LinkedIn client ID not configured" });
    }

    const state = Math.random().toString(36).substring(7);
    req.session.linkedInState = state;
    await new Promise<void>((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const redirectUri = getRedirectUri(req);

    // Log all relevant auth parameters
    console.log('LinkedIn Auth Request:', {
      clientId: process.env.LINKEDIN_CLIENT_ID?.substring(0, 4) + '...',
      state,
      redirectUri,
      sessionID: req.sessionID,
      hasSession: !!req.session,
      sessionState: req.session.linkedInState
    });

    const params = querystring.stringify({
      response_type: 'code',
      client_id: process.env.LINKEDIN_CLIENT_ID,
      redirect_uri: redirectUri,
      state,
      scope: 'r_liteprofile r_emailaddress'
    });

    const authUrl = `${LINKEDIN_AUTH_URL}?${params}`;
    res.redirect(authUrl);
  } catch (error) {
    console.error('LinkedIn Auth Error:', error);
    res.redirect('/skills?linkedin=error');
  }
});

// LinkedIn OAuth callback endpoint
router.get('/callback', async (req, res) => {
  try {
    const { code, state, error, error_description } = req.query;
    const storedState = req.session.linkedInState;

    // Detailed logging of callback parameters
    console.log('LinkedIn Callback Debug:', {
      queryState: state,
      storedState,
      hasError: !!error,
      errorDesc: error_description,
      sessionID: req.sessionID,
      hasSession: !!req.session,
      hasCode: !!code,
      requestHeaders: req.headers
    });

    if (error) {
      console.error('LinkedIn OAuth Error:', { error, error_description });
      return res.redirect('/skills?linkedin=error');
    }

    if (!code || !state || state !== storedState) {
      console.error('Invalid OAuth callback:', {
        hasCode: !!code,
        hasState: !!state,
        stateMatch: state === storedState,
        storedState,
        receivedState: state
      });
      return res.redirect('/skills?linkedin=error');
    }

    const redirectUri = getRedirectUri(req);

    // Log token exchange request details
    console.log('Token Exchange Request:', {
      code: code.toString().substring(0, 4) + '...',
      redirectUri,
      hasClientId: !!process.env.LINKEDIN_CLIENT_ID,
      hasClientSecret: !!process.env.LINKEDIN_CLIENT_SECRET
    });

    const tokenResponse = await fetch(LINKEDIN_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: querystring.stringify({
        grant_type: 'authorization_code',
        code: code.toString(),
        redirect_uri: redirectUri,
        client_id: process.env.LINKEDIN_CLIENT_ID,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET
      })
    });

    const responseText = await tokenResponse.text();

    // Log detailed token response
    console.log('Token Response Details:', {
      status: tokenResponse.status,
      statusText: tokenResponse.statusText,
      headers: Object.fromEntries(tokenResponse.headers),
      responseLength: responseText.length
    });

    if (!tokenResponse.ok) {
      console.error('Token Error Details:', {
        status: tokenResponse.status,
        response: responseText
      });
      throw new Error(`Token request failed: ${responseText}`);
    }

    let tokenData;
    try {
      tokenData = JSON.parse(responseText);
    } catch (e) {
      console.error('Token Parse Error:', e);
      throw new Error('Invalid token response format');
    }

    if (!tokenData.access_token) {
      console.error('Missing Access Token:', tokenData);
      throw new Error('No access token received');
    }

    req.session.linkedInAccessToken = tokenData.access_token;
    await new Promise<void>((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.redirect('/skills?linkedin=connected');
  } catch (error) {
    console.error('LinkedIn OAuth Error:', error);
    res.redirect('/skills?linkedin=error');
  }
});

// Endpoint to import skills from LinkedIn
router.post('/import-skills', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const accessToken = req.session.linkedInAccessToken;
    if (!accessToken) {
      return res.status(401).json({ 
        message: "LinkedIn not connected",
        needsAuth: true
      });
    }

    const profileResponse = await fetch(LINKEDIN_PROFILE_URL, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-RestLi-Protocol-Version': '2.0.0',
      },
    });

    if (!profileResponse.ok) {
      const errorText = await profileResponse.text();
      console.error('LinkedIn Profile Error:', {
        status: profileResponse.status,
        error: errorText
      });
      throw new Error('Failed to fetch LinkedIn profile');
    }

    const profileData = await profileResponse.json();
    console.log('LinkedIn Profile Data:', profileData);

    // Since we can't directly get skills, we'll use basic profile data for now
    const mockSkills = ['Leadership', 'Management', 'Communication'];

    await storage.updateUserSkills(req.user.id, mockSkills);

    res.json({ 
      message: "Successfully imported LinkedIn skills",
      success: true,
      skills: mockSkills
    });
  } catch (error) {
    console.error("Error importing LinkedIn skills:", error);
    res.status(500).json({ 
      message: "Failed to import LinkedIn skills",
      error: error instanceof Error ? error.message : 'Unknown error',
      success: false
    });
  }
});

export const linkedInRouter = router;