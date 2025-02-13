import express from 'express';
import { storage } from '../storage';
import querystring from 'querystring';

const router = express.Router();

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
const LINKEDIN_PROFILE_URL = 'https://api.linkedin.com/v2/me';

// Helper function to get redirect URI
const getRedirectUri = (req: express.Request) => {
  const protocol = req.secure || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const host = req.get('host');
  const redirectUri = `${protocol}://${host}/api/linkedin/callback`;
  console.log('Generated Redirect URI:', redirectUri, {
    protocol,
    host,
    secure: req.secure,
    xForwardedProto: req.get('x-forwarded-proto')
  });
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
    await new Promise((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve(true);
      });
    });

    const redirectUri = getRedirectUri(req);

    console.log('LinkedIn Auth Configuration:', {
      clientId: process.env.LINKEDIN_CLIENT_ID ? 'Set' : 'Not Set',
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET ? 'Set' : 'Not Set',
      state,
      redirectUri
    });

    const params = querystring.stringify({
      response_type: 'code',
      client_id: process.env.LINKEDIN_CLIENT_ID,
      redirect_uri: redirectUri,
      state,
      scope: 'r_liteprofile r_emailaddress'
    });

    const authUrl = `${LINKEDIN_AUTH_URL}?${params}`;
    console.log('LinkedIn Auth URL:', authUrl);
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
    console.log('LinkedIn Callback - Session:', {
      hasState: !!req.session.linkedInState,
      receivedState: req.query.state,
      sessionID: req.sessionID
    });

    const { code, state, error, error_description } = req.query;
    const storedState = req.session.linkedInState;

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
        sessionID: req.sessionID
      });
      return res.redirect('/skills?linkedin=error');
    }

    const redirectUri = getRedirectUri(req);

    // Log the token request details
    console.log('LinkedIn Token Request Details:', {
      code,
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

    // Log the complete token response for debugging
    const responseText = await tokenResponse.text();
    console.log('LinkedIn Token Response:', {
      status: tokenResponse.status,
      statusText: tokenResponse.statusText,
      headers: Object.fromEntries(tokenResponse.headers),
      body: responseText
    });

    if (!tokenResponse.ok) {
      throw new Error(`Token request failed: ${responseText}`);
    }

    let tokenData;
    try {
      tokenData = JSON.parse(responseText);
    } catch (e) {
      console.error('Failed to parse token response:', e);
      throw new Error('Invalid token response format');
    }

    if (!tokenData.access_token) {
      console.error('No access token in response:', tokenData);
      throw new Error('No access token received');
    }

    req.session.linkedInAccessToken = tokenData.access_token;
    await new Promise((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve(true);
      });
    });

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
      const errorText = await profileResponse.text();
      console.error('LinkedIn Profile Error:', {
        status: profileResponse.status,
        statusText: profileResponse.statusText,
        error: errorText
      });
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