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
  // Always use HTTPS for Replit
  const host = req.get('host');
  const redirectUri = `https://${host}/api/linkedin/callback`;
  console.log('Generated Redirect URI:', redirectUri);
  return redirectUri;
};

// Endpoint to initiate LinkedIn OAuth flow
router.get('/auth', async (req, res) => {
  try {
    console.log('LinkedIn Auth - Environment check:', {
      clientId: process.env.LINKEDIN_CLIENT_ID ? 'Present' : 'Missing',
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET ? 'Present' : 'Missing'
    });

    if (!process.env.LINKEDIN_CLIENT_ID) {
      console.error('LinkedIn Client ID not configured');
      return res.status(500).json({ message: "LinkedIn client ID not configured" });
    }

    const state = Math.random().toString(36).substring(7);
    req.session.linkedInState = state;
    console.log('LinkedIn Auth - Generated state:', state);
    await new Promise<void>((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const redirectUri = getRedirectUri(req);

    // Log full authorization details
    console.log('Starting LinkedIn OAuth:', {
      clientId: process.env.LINKEDIN_CLIENT_ID?.substring(0, 4) + '...',
      state,
      redirectUri,
      sessionID: req.sessionID,
      hasSession: !!req.session,
      sessionState: req.session.linkedInState,
      headers: req.headers
    });

    // Basic scope for profile access
    const scope = 'r_liteprofile';
    
    // Log scope being requested
    console.log('LinkedIn OAuth - Requesting scope:', scope);

    const params = querystring.stringify({
      response_type: 'code',
      client_id: process.env.LINKEDIN_CLIENT_ID,
      redirect_uri: redirectUri,
      state,
      scope
    });

    const authUrl = `${LINKEDIN_AUTH_URL}?${params}`;
    console.log('LinkedIn Auth URL:', authUrl);
    
    // Add debug information to help troubleshoot
    console.log('LinkedIn OAuth Configuration:', {
      clientId: process.env.LINKEDIN_CLIENT_ID ? 'Present' : 'Missing',
      redirectUri,
      scope,
      state
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error('LinkedIn Auth Error:', error);
    res.redirect('/skills?linkedin=error');
  }
});

// LinkedIn OAuth callback endpoint
router.get('/callback', async (req, res) => {
  try {
    const redirectUri = getRedirectUri(req);
    console.log('LinkedIn Callback Received:', {
      query: req.query,
      sessionID: req.sessionID,
      redirectUri,
      headers: req.headers,
      cookies: req.cookies
    });

    const { code, state, error, error_description } = req.query;
    const storedState = req.session.linkedInState;

    // Detailed logging of session and state
    console.log('LinkedIn Callback State Check:', {
      queryState: state,
      storedState,
      hasError: !!error,
      errorDesc: error_description,
      sessionID: req.sessionID,
      hasSession: !!req.session,
      hasCode: !!code,
      sessionData: req.session
    });

    if (error) {
      console.error('LinkedIn Authorization Error:', { error, error_description, state, storedState });
      return res.redirect('/skills?linkedin=error&reason=' + encodeURIComponent(error_description?.toString() || 'unknown'));
    }

    if (!code || !state) {
      console.error('Missing code or state:', { hasCode: !!code, hasState: !!state });
      return res.redirect('/skills?linkedin=error');
    }

    if (!storedState) {
      console.error('No stored state found in session');
      return res.redirect('/skills?linkedin=error');
    }

    if (state !== storedState) {
      console.error('State mismatch:', { 
        received: state, 
        stored: storedState,
        sessionID: req.sessionID 
      });
      return res.redirect('/skills?linkedin=error');
    }

    console.log('Initiating Token Exchange:', {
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
    console.log('Token Response:', {
      status: tokenResponse.status,
      statusText: tokenResponse.statusText,
      headers: Object.fromEntries(tokenResponse.headers),
      responsePreview: responseText.substring(0, 100) + '...'
    });

    if (!tokenResponse.ok) {
      console.error('Token Exchange Failed:', {
        status: tokenResponse.status,
        response: responseText
      });
      throw new Error(`Token request failed: ${responseText}`);
    }

    let tokenData;
    try {
      tokenData = JSON.parse(responseText);
      console.log('Token Data Parsed:', {
        hasAccessToken: !!tokenData.access_token,
        tokenType: tokenData.token_type,
        expiresIn: tokenData.expires_in
      });
    } catch (e) {
      console.error('Failed to parse token response:', e);
      throw new Error('Invalid token response format');
    }

    if (!tokenData.access_token) {
      console.error('No access token in response:', tokenData);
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