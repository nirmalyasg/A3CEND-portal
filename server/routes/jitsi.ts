import { Router, Request, Response } from 'express';
import { generateJitsiToken, analyzeExistingJwtToken } from '../utils/jitsiToken';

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

    // Get the Jitsi App ID and JWT secret from environment variables
    const appId = process.env.VITE_JAAS_APP_ID;
    const jwtSecret = process.env.VITE_JAAS_JWT;
    
    if (!appId || !jwtSecret) {
      return res.status(500).json({ 
        success: false, 
        error: 'Jitsi configuration missing. Please set VITE_JAAS_APP_ID and VITE_JAAS_JWT environment variables.' 
      });
    }

    // Generate the JWT token
    const token = generateJitsiToken(
      appId,
      jwtSecret,
      roomName,
      displayName,
      email,
      isHost
    );

    return res.json({ 
      success: true, 
      token,
      appId
    });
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

    const analysis = analyzeExistingJwtToken(token);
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

export default router;