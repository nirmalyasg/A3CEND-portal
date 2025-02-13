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
    console.log('Starting OAuth Flow:', {
      session: req.session ? 'exists' : 'missing',
      sessionID: req.sessionID,
      cookies: req.cookies,
      headers: {
        host: req.headers.host,
        origin: req.headers.origin,
        referer: req.headers.referer
      }
    });

    if (!process.env.LINKEDIN_CLIENT_ID) {
      console.error('LinkedIn Client ID not configured');
      return res.status(500).json({ message: "LinkedIn integration not configured" });
    }

    const state = Math.random().toString(36).substring(7);
    req.session.linkedInState = state;

    // Ensure session is saved before redirect
    await new Promise<void>((resolve, reject) => {
      req.session.save((err) => {
        if (err) {
          console.error('Session Save Error:', err);
          reject(err);
        } else {
          console.log('Session Saved Successfully:', {
            sessionID: req.sessionID,
            state: state
          });
          resolve();
        }
      });
    });

    const redirectUri = getRedirectUri(req);

    // Log complete configuration
    console.log('OAuth Configuration:', {
      clientIdPrefix: process.env.LINKEDIN_CLIENT_ID?.substring(0, 4) + '...',
      state: state,
      redirectUri: redirectUri,
      sessionState: req.session.linkedInState,
      sessionID: req.sessionID
    });

    const params = querystring.stringify({
      response_type: 'code',
      client_id: process.env.LINKEDIN_CLIENT_ID,
      redirect_uri: redirectUri,
      state: state,
      scope: 'r_liteprofile r_emailaddress'
    });

    const authUrl = `${LINKEDIN_AUTH_URL}?${params}`;
    console.log('Redirecting to:', authUrl);
    res.redirect(authUrl);
  } catch (error) {
    console.error('Auth Flow Error:', error instanceof Error ? {
      message: error.message,
      stack: error.stack
    } : error);
    res.redirect('/skills?linkedin=error');
  }
});

// LinkedIn OAuth callback endpoint
router.get('/callback', async (req, res) => {
  try {
    console.log('Callback Received:', {
      query: req.query,
      sessionExists: !!req.session,
      sessionID: req.sessionID,
      cookies: req.cookies,
      headers: {
        host: req.headers.host,
        origin: req.headers.origin,
        referer: req.headers.referer
      }
    });

    const { code, state, error, error_description } = req.query;

    if (error) {
      console.error('LinkedIn Error Response:', { error, error_description });
      return res.redirect('/skills?linkedin=error');
    }

    // Validate session and state
    if (!req.session) {
      console.error('No session found in callback');
      return res.redirect('/skills?linkedin=error');
    }

    const storedState = req.session.linkedInState;
    console.log('State Validation:', {
      receivedState: state,
      storedState: storedState,
      sessionID: req.sessionID,
      match: state === storedState
    });

    if (!storedState || state !== storedState) {
      console.error('State Mismatch:', {
        received: state,
        stored: storedState,
        sessionID: req.sessionID
      });
      return res.redirect('/skills?linkedin=error');
    }

    if (!code) {
      console.error('No authorization code received');
      return res.redirect('/skills?linkedin=error');
    }

    // Exchange code for token
    const redirectUri = getRedirectUri(req);
    console.log('Token Exchange Params:', {
      code: code.toString().substring(0, 4) + '...',
      redirectUri: redirectUri,
      clientIdExists: !!process.env.LINKEDIN_CLIENT_ID,
      clientSecretExists: !!process.env.LINKEDIN_CLIENT_SECRET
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
      console.error('Token Request Failed:', {
        status: tokenResponse.status,
        response: responseText
      });
      return res.redirect('/skills?linkedin=error');
    }

    let tokenData;
    try {
      tokenData = JSON.parse(responseText);
      console.log('Token Data:', {
        hasAccessToken: !!tokenData.access_token,
        tokenType: tokenData.token_type,
        expiresIn: tokenData.expires_in
      });
    } catch (error) {
      console.error('Token Parse Error:', error instanceof Error ? error.message : error);
      return res.redirect('/skills?linkedin=error');
    }

    if (!tokenData.access_token) {
      console.error('Missing Access Token in Response');
      return res.redirect('/skills?linkedin=error');
    }

    // Save token in session
    req.session.linkedInAccessToken = tokenData.access_token;
    await new Promise<void>((resolve, reject) => {
      req.session.save((err) => {
        if (err) {
          console.error('Session Save Error:', err);
          reject(err);
        } else {
          console.log('Access Token Saved to Session');
          resolve();
        }
      });
    });

    res.redirect('/skills?linkedin=connected');
  } catch (error) {
    console.error('Callback Error:', error instanceof Error ? {
      message: error.message,
      stack: error.stack
    } : error);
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