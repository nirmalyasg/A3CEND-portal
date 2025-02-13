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
const LINKEDIN_SKILLS_URL = 'https://api.linkedin.com/v2/skills';

// Endpoint to initiate LinkedIn OAuth flow
router.get('/auth', async (req, res) => {
  if (!process.env.LINKEDIN_CLIENT_ID) {
    return res.status(500).json({ message: "LinkedIn client ID not configured" });
  }

  const state = Math.random().toString(36).substring(7);
  req.session.linkedInState = state;

  // Get the full URL from the request
  const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
  const host = req.get('host');
  const redirectUri = `${protocol}://${host}/api/linkedin/callback`;

  console.log('LinkedIn Auth - Redirect URI:', redirectUri); // Debug log

  const params = querystring.stringify({
    response_type: 'code',
    client_id: process.env.LINKEDIN_CLIENT_ID,
    redirect_uri: redirectUri,
    state: state,
    scope: 'r_liteprofile r_emailaddress',
  });

  res.redirect(`${LINKEDIN_AUTH_URL}?${params}`);
});

// LinkedIn OAuth callback endpoint
router.get('/callback', async (req, res) => {
  const { code, state } = req.query;
  const storedState = req.session.linkedInState;

  console.log('LinkedIn Callback - Received state:', state); // Debug log
  console.log('LinkedIn Callback - Stored state:', storedState); // Debug log

  if (!code || !state || state !== storedState) {
    return res.redirect('/skills?linkedin=error');
  }

  try {
    const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
    const host = req.get('host');
    const redirectUri = `${protocol}://${host}/api/linkedin/callback`;

    console.log('LinkedIn Callback - Using redirect URI:', redirectUri); // Debug log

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

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error('LinkedIn Token Error:', errorData); // Debug log
      throw new Error('Failed to get access token');
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Store the access token in session
    req.session.linkedInAccessToken = accessToken;

    // Redirect to the skills page with success message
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

    // Fetch user profile and skills from LinkedIn API
    const profileResponse = await fetch(`${LINKEDIN_PROFILE_URL}~:(id,firstName,lastName,positions,skills)?format=json`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-RestLi-Protocol-Version': '2.0.0',
      },
    });

    if (!profileResponse.ok) {
      throw new Error('Failed to fetch LinkedIn profile');
    }

    const profileData = await profileResponse.json();

    // Extract skills from profile data
    const skills = profileData.skills?.values?.map((skill: any) => skill.skill.name) || [];

    // Update user's skills in our database
    await storage.updateUserSkills(req.user.id, skills);

    res.json({ 
      message: "Successfully imported LinkedIn skills",
      success: true,
      skills 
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