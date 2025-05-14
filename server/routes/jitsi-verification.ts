/**
 * Jitsi Token Verification API
 * 
 * This API provides tools to verify Jitsi tokens without starting a full meeting.
 * It can be used to test and validate token generation in isolation.
 */

import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { generateJitsiToken, analyzeJwtToken } from '../utils/jitsiToken';
import dotenv from "dotenv";

dotenv.config();
const router = Router();

/**
 * Generate a test token and provide detailed validation information
 */
router.post('/api/jitsi/verify-token', async (req, res) => {
  try {
    const {
      roomName = `test-room-${Date.now()}`,  // Generate a unique room name if not provided
      displayName = 'Test User',             // Default user name
      isHost = false,                        // Default to non-host user
      useOriginalFormat = true               // Boolean to test original vs modified format
    } = req.body;

    // Get the Jitsi credentials from environment variables
    const appId = process.env.VITE_JAAS_APP_ID;
    const jwtKey = process.env.JAAS_PRIVATE_KEY;
    
    if (!appId || !jwtKey) {
      return res.status(500).json({
        success: false,
        error: 'Missing Jitsi credentials in environment variables'
      });
    }
    
    // Generate a token
    const token = generateJitsiToken(
      appId,
      jwtKey,
      roomName,
      displayName,
      `${displayName.toLowerCase().replace(/\s+/g, '.')}@example.com`, // Generate a consistent email
      isHost
    );
    
    // Analyze the token
    const analysis = analyzeJwtToken(token);
    
    // Decode token for inspection (this is safe since we just generated it)
    const decoded = jwt.decode(token, { complete: true }) as any;
    
    // Check if kid matches sub exactly (critical for Jitsi)
    const headerKid = decoded?.header?.kid;
    const payloadSub = decoded?.payload?.sub;
    const kidMatchesSub = headerKid === payloadSub;
    
    // Format the response with relevant debugging information
    return res.json({
      success: true,
      token,
      appId,
      tokenLength: token.length,
      tokenPrefix: token.substring(0, 30) + '...',
      isValid: analysis.validity?.isFullyValid,
      criticalChecks: {
        ...(analysis.analysis?.criticalChecks || {}),
        headerKidMatchesSub: kidMatchesSub
      },
      header: decoded?.header,
      payload: {
        ...(decoded?.payload || {}),
        // Add specific validation for payload fields
        aud_correct: decoded?.payload?.aud === 'jitsi',
        iss_correct: decoded?.payload?.iss === 'chat',
        room_matches: decoded?.payload?.room === roomName
      },
      // Summary information for quick validation
      summary: {
        isValidToken: analysis.validity?.isFullyValid,
        kidMatchesSub,
        correctAudience: decoded?.payload?.aud === 'jitsi',
        correctIssuer: decoded?.payload?.iss === 'chat',
        hasCorrectContext: !!decoded?.payload?.context?.user && !!decoded?.payload?.context?.features,
        moderatorIsString: typeof decoded?.payload?.context?.user?.moderator === 'string',
        featuresAreStrings: Object.values(decoded?.payload?.context?.features || {}).every(
          v => v === 'true' || v === 'false'
        )
      }
    });
  } catch (error) {
    console.error('Error verifying Jitsi token:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

/**
 * Decode and analyze an existing JWT token
 */
router.post('/api/jitsi/analyze-token', (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Token is required'
      });
    }
    
    // Use the analyzeJwtToken utility
    const analysis = analyzeJwtToken(token);
    
    return res.json({
      success: true,
      analysis
    });
  } catch (error) {
    console.error('Error analyzing token:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;