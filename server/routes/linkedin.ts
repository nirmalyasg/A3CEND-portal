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
const LINKEDIN_SKILLS_URL = 'https://api.linkedin.com/v2/skills'; //Corrected URL

// Endpoint to initiate LinkedIn OAuth flow
router.get('/auth', async (req, res) => {
  if (!process.env.LINKEDIN_CLIENT_ID) {
    return res.status(500).json({ message: "LinkedIn client ID not configured" });
  }

  const state = Math.random().toString(36).substring(7);
  req.session.linkedInState = state;

  const params = querystring.stringify({
    response_type: 'code',
    client_id: process.env.LINKEDIN_CLIENT_ID,
    redirect_uri: `${req.protocol}://${req.get('host')}/api/linkedin/callback`,
    state: state,
    scope: 'r_liteprofile r_emailaddress r_basicprofile',
  });

  res.redirect(`${LINKEDIN_AUTH_URL}?${params}`);
});

// LinkedIn OAuth callback endpoint
router.get('/callback', async (req, res) => {
  const { code, state } = req.query;
  const storedState = req.session.linkedInState;

  if (!code || !state || state !== storedState) {
    return res.status(400).json({ message: "Invalid OAuth callback" });
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch(LINKEDIN_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: querystring.stringify({
        grant_type: 'authorization_code',
        code: code.toString(), //Corrected line
        redirect_uri: `${req.protocol}://${req.get('host')}/api/linkedin/callback`,
        client_id: process.env.LINKEDIN_CLIENT_ID,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET,
      }),
    });

    if (!tokenResponse.ok) {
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
    const profileResponse = await fetch(`${LINKEDIN_PROFILE_URL}~:(id,firstName,lastName,skills)?format=json`, {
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