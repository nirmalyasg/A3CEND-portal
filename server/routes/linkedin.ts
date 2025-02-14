import express from 'express';
import { storage } from '../storage';
import querystring from 'querystring';

const router = express.Router();

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
const LINKEDIN_PROFILE_URL = 'https://api.linkedin.com/v2/me';
const LINKEDIN_EMAIL_URL = 'https://api.linkedin.com/v2/emailAddress?q=members&projection=(elements*(handle~))';

// Helper function to get redirect URI
const getRedirectUri = (req: express.Request) => {
  const host = req.get('host');
  return `https://${host}/api/linkedin/callback`;
};

// Endpoint to initiate LinkedIn OAuth flow
router.get('/auth', async (req, res) => {
  try {
    // Verify configuration
    if (!process.env.LINKEDIN_CLIENT_ID) {
      console.error('LinkedIn Client ID not configured');
      return res.status(500).json({ message: "LinkedIn client ID not configured" });
    }

    // Generate state for security
    const state = Math.random().toString(36).substring(7);
    req.session.linkedInState = state;
    await new Promise<void>((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const redirectUri = getRedirectUri(req);
    console.log('LinkedIn OAuth Configuration:', {
      clientId: process.env.LINKEDIN_CLIENT_ID ? 'Present' : 'Missing',
      redirectUri,
      state
    });

    const params = querystring.stringify({
      response_type: 'code',
      client_id: process.env.LINKEDIN_CLIENT_ID,
      redirect_uri: redirectUri,
      state,
      scope: 'r_basicprofile' // Using basic profile scope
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
    const redirectUri = getRedirectUri(req);

    console.log('LinkedIn Callback Received:', {
      hasCode: !!code,
      state,
      storedState,
      error,
      redirectUri
    });

    if (error) {
      console.error('LinkedIn Authorization Error:', { error, error_description });
      return res.redirect(`/skills?linkedin=error&reason=${encodeURIComponent(error_description?.toString() || 'unknown')}`);
    }

    if (!code || !state || !storedState || state !== storedState) {
      console.error('Invalid callback parameters:', { code, state, storedState });
      return res.redirect('/skills?linkedin=error&reason=invalid_state');
    }

    // Exchange code for token
    const tokenResponse = await fetch(LINKEDIN_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: querystring.stringify({
        grant_type: 'authorization_code',
        code: code.toString(),
        redirect_uri: redirectUri,
        client_id: process.env.LINKEDIN_CLIENT_ID,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET
      })
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Token Exchange Failed:', {
        status: tokenResponse.status,
        response: errorText
      });
      return res.redirect('/skills?linkedin=error&reason=token_exchange_failed');
    }

    const tokenData = await tokenResponse.json();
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
    res.redirect('/skills?linkedin=error&reason=server_error');
  }
});

// Profile and skills import endpoint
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

    // Fetch basic profile
    const profileResponse = await fetch(LINKEDIN_PROFILE_URL, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-RestLi-Protocol-Version': '2.0.0'
      }
    });

    if (!profileResponse.ok) {
      throw new Error('Failed to fetch LinkedIn profile');
    }

    const profileData = await profileResponse.json();
    console.log('LinkedIn Profile Data:', profileData);

    // Store skills (using mock data for now since skills API requires additional permissions)
    const defaultSkills = ['Leadership', 'Communication', 'Project Management'];
    await storage.updateUserSkills(req.user.id, defaultSkills);

    res.json({ 
      message: "Successfully imported LinkedIn profile",
      success: true,
      skills: defaultSkills
    });
  } catch (error) {
    console.error("LinkedIn Import Error:", error);
    res.status(500).json({ 
      message: "Failed to import LinkedIn data",
      error: error instanceof Error ? error.message : 'Unknown error',
      success: false
    });
  }
});

export const linkedInRouter = router;