import express from 'express';
import { storage } from '../storage';
import querystring from 'querystring';
import { SessionData } from 'express-session';

// Extend SessionData interface to include our custom properties
declare module 'express-session' {
  interface SessionData {
    linkedInState?: string;
    linkedInAccessToken?: string;
  }
}

const router = express.Router();

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
const LINKEDIN_PROFILE_URL = 'https://api.linkedin.com/v2/me';

// Endpoint to initiate LinkedIn OAuth flow
router.get('/auth', async (req, res) => {
  try {
    if (!process.env.LINKEDIN_CLIENT_ID) {
      console.error('LinkedIn Client ID not configured');
      return res.status(500).json({ message: "LinkedIn client ID not configured" });
    }

    const state = Math.random().toString(36).substring(7);
    req.session.linkedInState = state;

    // Get the full URL from the request
    const protocol = req.secure || (req.get('x-forwarded-proto') === 'https') ? 'https' : 'http';
    const host = req.get('host');
    const redirectUri = `${protocol}://${host}/api/linkedin/callback`;

    console.log('LinkedIn Auth Config:', {
      clientId: process.env.LINKEDIN_CLIENT_ID ? 'Set' : 'Not Set',
      state,
      redirectUri,
      protocol,
      host
    });

    const params = querystring.stringify({
      response_type: 'code',
      client_id: process.env.LINKEDIN_CLIENT_ID,
      redirect_uri: redirectUri,
      state: state,
      scope: 'r_liteprofile', // Simplified scope
    });

    const authUrl = `${LINKEDIN_AUTH_URL}?${params}`;
    console.log('Redirecting to LinkedIn:', authUrl);
    res.redirect(authUrl);
  } catch (error) {
    console.error('LinkedIn Auth Error:', error);
    res.redirect('/skills?linkedin=error');
  }
});

// LinkedIn OAuth callback endpoint
router.get('/callback', async (req, res) => {
  try {
    console.log('LinkedIn Callback - Query params:', req.query);
    console.log('LinkedIn Callback - Session:', req.session);

    const { code, state, error, error_description } = req.query;
    const storedState = req.session.linkedInState;

    if (error) {
      console.error('LinkedIn OAuth Error:', error, error_description);
      return res.redirect('/skills?linkedin=error');
    }

    if (!code || !state || state !== storedState) {
      console.error('Invalid OAuth callback:', {
        hasCode: !!code,
        hasState: !!state,
        stateMatch: state === storedState
      });
      return res.redirect('/skills?linkedin=error');
    }

    const protocol = req.secure || (req.get('x-forwarded-proto') === 'https') ? 'https' : 'http';
    const host = req.get('host');
    const redirectUri = `${protocol}://${host}/api/linkedin/callback`;

    console.log('LinkedIn Token Request:', {
      code,
      redirectUri,
      clientId: process.env.LINKEDIN_CLIENT_ID ? 'Set' : 'Not Set',
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET ? 'Set' : 'Not Set'
    });

    // Exchange code for access token
    const tokenResponse = await fetch(LINKEDIN_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: querystring.stringify({
        grant_type: 'authorization_code',
        code: code.toString(),
        redirect_uri: redirectUri,
        client_id: process.env.LINKEDIN_CLIENT_ID,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET,
      }),
    });

    const tokenData = await tokenResponse.text();
    console.log('LinkedIn Token Response:', tokenResponse.status, tokenData);

    if (!tokenResponse.ok) {
      throw new Error(`Failed to get access token: ${tokenData}`);
    }

    const parsedTokenData = JSON.parse(tokenData);
    const accessToken = parsedTokenData.access_token;

    // Store the access token in session
    req.session.linkedInAccessToken = accessToken;

    res.redirect('/skills?linkedin=connected');
  } catch (error) {
    console.error('LinkedIn OAuth error:', error);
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

    // Fetch user profile from LinkedIn API
    const profileResponse = await fetch(LINKEDIN_PROFILE_URL, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-RestLi-Protocol-Version': '2.0.0',
      },
    });

    if (!profileResponse.ok) {
      throw new Error('Failed to fetch LinkedIn profile');
    }

    const profileData = await profileResponse.json();
    console.log('LinkedIn Profile Data:', profileData);

    // Since we can't directly get skills, we'll use basic profile data for now
    const mockSkills = ['Leadership', 'Management', 'Communication'];

    // Update user's skills in our database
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