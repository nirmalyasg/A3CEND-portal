import { Router, Request, Response } from 'express';
import { generateJitsiToken, analyzeJwtToken } from '../utils/jitsiToken';

const router = Router();

// Generate a JWT token for Jitsi meetings
router.post('/generate-token', (req: Request, res: Response) => {
  try {
    const { roomName, displayName, isHost = false, email } = req.body;
    
    if (!roomName || !displayName) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required parameters: roomName and displayName are required' 
      });
    }

    // Get the Jitsi App ID and JWT private key from environment variables
    const appId = process.env.VITE_JAAS_APP_ID;
    const privateKey = process.env.VITE_JAAS_JWT;
    
    if (!appId || !privateKey) {
      console.error('Jitsi configuration missing. Environment variables not set properly.');
      return res.status(500).json({ 
        success: false, 
        error: 'Jitsi configuration missing. Please set VITE_JAAS_APP_ID and VITE_JAAS_JWT environment variables.' 
      });
    }

    try {
      // Generate the JWT token
      const token = generateJitsiToken(
        appId,
        privateKey,
        roomName,
        displayName,
        email,
        isHost
      );

      console.log(`Successfully generated Jitsi token for room: ${roomName}, user: ${displayName}`);
      
      return res.json({ 
        success: true, 
        token,
        appId
      });
    } catch (tokenError) {
      console.error('Error in token generation function:', tokenError);
      return res.status(500).json({ 
        success: false, 
        error: tokenError instanceof Error ? tokenError.message : 'Failed to generate secure token'
      });
    }
  } catch (error) {
    console.error('Error generating Jitsi token:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error generating token'
    });
  }
});

// Debug endpoint to analyze an existing token
router.post('/analyze-token', (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing token parameter' 
      });
    }

    const analysis = analyzeJwtToken(token);
    return res.json({ 
      success: true, 
      analysis
    });
  } catch (error) {
    console.error('Error analyzing Jitsi token:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error analyzing token'
    });
  }
});

// JaaS connection test endpoint
router.get('/test-config', (req: Request, res: Response) => {
  try {
    const appId = process.env.VITE_JAAS_APP_ID;
    const privateKey = process.env.VITE_JAAS_JWT;
    
    // Check if configuration exists
    const hasAppId = !!appId;
    const hasPrivateKey = !!privateKey;
    
    // Check format of private key (should start with -----BEGIN RSA PRIVATE KEY-----)
    const isValidPrivateKeyFormat = hasPrivateKey && 
      (privateKey?.includes('BEGIN RSA PRIVATE KEY') || 
       privateKey?.includes('BEGIN PRIVATE KEY'));
    
    return res.json({
      success: true,
      config: {
        hasAppId,
        hasPrivateKey,
        isValidPrivateKeyFormat,
        appIdPreview: hasAppId ? `${appId?.substring(0, 15)}...` : null
      }
    });
  } catch (error) {
    console.error('Error checking Jitsi configuration:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error checking Jitsi configuration'
    });
  }
});

export default router;