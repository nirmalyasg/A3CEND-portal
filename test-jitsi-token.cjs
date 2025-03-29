/**
 * Simple test script to validate the JWT token generation
 * using the latest fixes for Jitsi Meet API integration
 */
const jwt = require('jsonwebtoken');

// Define the token generation logic here to avoid import issues
function generateJitsiToken(
  appId,
  privateKey,
  roomName, 
  userName,
  userEmail,
  isModerator = false,
  expiresIn = 86400 // 24 hours
) {
  if (!appId || !privateKey) {
    throw new Error('Missing Jitsi App ID or Private Key');
  }

  // Extract only the app ID part before any domain
  const appIdOnly = appId.split('/')[0];
  
  // Current time in seconds
  const now = Math.floor(Date.now() / 1000);
  
  // Create the JWT payload according to JaaS specification
  const payload = {
    // Standard JWT fields - minimum required by JaaS
    aud: 'jitsi', // Must be exactly 'jitsi'
    iss: appIdOnly, // ONLY the app ID part (no domain)
    sub: appIdOnly, // Must be the same as iss for JaaS
    room: roomName, // The room name
    exp: now + expiresIn,
    nbf: now, // Not before - token becomes valid immediately
    
    // User context - only the required fields
    context: {
      user: {
        name: userName,
        email: userEmail || undefined, // Explicitly undefined if not provided
        moderator: isModerator === true // Force boolean value
      },
      // Only include features if user is moderator
      features: isModerator ? {
        livestreaming: true,
        recording: true,
        transcription: true
      } : undefined
    }
  };

  // Sign the token using HS256 algorithm
  try {
    // The kid (Key ID) should be exactly the same as the iss and sub in the payload
    const token = jwt.sign(payload, privateKey, { 
      algorithm: 'HS256',
      header: {
        alg: 'HS256',
        typ: 'JWT',
        kid: appIdOnly // Must match iss and sub exactly
      }
    });
    
    return token;
  } catch (error) {
    console.error('Error signing JWT token:', error);
    throw new Error(`Failed to sign JWT token: ${error.message || String(error)}`);
  }
}

// Helper function to extract key info from JWT token with enhanced analysis
function analyzeJwtToken(token) {
  if (!token) return { error: 'No token provided' };
  
  try {
    // Decode the token (doesn't verify signature)
    const decoded = jwt.decode(token, { complete: true });
    if (!decoded) {
      return { error: 'Invalid token format' };
    }
    
    // Extract key parts for analysis
    const header = decoded.header || {};
    const payload = decoded.payload || {};
    
    // Check for critical fields
    const analysis = {
      header: {
        ...header,
        isValid: !!(header.alg && header.typ && header.kid)
      },
      payload: {
        ...payload,
        isValid: !!(payload.aud && payload.iss && payload.sub && payload.room)
      },
      tokenStructure: {
        length: token.length,
        parts: token.split('.').length,
        isValidFormat: token.split('.').length === 3
      },
      criticalChecks: {
        headerKidMatchesIssSub: header.kid === payload.iss && header.kid === payload.sub,
        audienceIsJitsi: payload.aud === 'jitsi',
        contextHasUser: !!payload.context?.user,
        contextHasValidFeatures: payload.context?.features ? 
          !!(typeof payload.context.features === 'object') : true // If features exists, it should be an object
      }
    };
    
    // Overall validity assessment
    const isValidStructure = analysis.tokenStructure.isValidFormat;
    const isValidHeader = analysis.header.isValid;
    const isValidPayload = analysis.payload.isValid;
    const isValidRelationship = analysis.criticalChecks.headerKidMatchesIssSub && 
                               analysis.criticalChecks.audienceIsJitsi;
    
    return { 
      decoded,
      analysis,
      validity: {
        isValidStructure,
        isValidHeader,
        isValidPayload,
        isValidRelationship,
        isFullyValid: isValidStructure && isValidHeader && isValidPayload && isValidRelationship
      }
    };
  } catch (error) {
    return { 
      error: 'Failed to decode token',
      details: error.message || String(error)
    };
  }
}

// Main test function
async function testJitsiTokenGeneration() {
  try {
    const appId = process.env.VITE_JAAS_APP_ID;
    const jwtKey = process.env.VITE_JAAS_JWT;
    
    if (!appId || !jwtKey) {
      console.error('Missing required environment variables VITE_JAAS_APP_ID or VITE_JAAS_JWT');
      return;
    }
    
    console.log('========= Jitsi Token Test =========');
    console.log('App ID:', appId);
    console.log('JWT Key Length:', jwtKey.length);
    console.log('-----------------------------------');
    
    // Generate a token for testing
    const testRoom = 'test-room-' + Date.now();
    const testUser = 'Test User';
    
    console.log('Generating token for:');
    console.log('- Room:', testRoom);
    console.log('- User:', testUser);
    
    // Generate normal user token
    const token = generateJitsiToken(
      appId,
      jwtKey,
      testRoom,
      testUser,
      'test@example.com',
      false // not a moderator
    );
    
    console.log('\nGenerated Token:');
    console.log('- Length:', token.length);
    console.log('- Prefix:', token.substring(0, 20) + '...');
    
    // Generate moderator token
    const modToken = generateJitsiToken(
      appId,
      jwtKey,
      testRoom,
      'Moderator User',
      'moderator@example.com',
      true // moderator
    );
    
    console.log('\nGenerated Moderator Token:');
    console.log('- Length:', modToken.length);
    console.log('- Prefix:', modToken.substring(0, 20) + '...');
    
    // Analyze both tokens
    const analysis = analyzeJwtToken(token);
    const modAnalysis = analyzeJwtToken(modToken);
    
    console.log('\n========= Token Analysis =========');
    console.log('Regular user token valid:', analysis.validity?.isFullyValid);
    console.log('Moderator token valid:', modAnalysis.validity?.isFullyValid);
    
    if (!analysis.validity?.isFullyValid) {
      console.log('\nRegular token validation issues:');
      console.log(JSON.stringify(analysis.validity, null, 2));
      console.log(JSON.stringify(analysis.analysis?.criticalChecks, null, 2));
    }
    
    if (!modAnalysis.validity?.isFullyValid) {
      console.log('\nModerator token validation issues:');
      console.log(JSON.stringify(modAnalysis.validity, null, 2));
      console.log(JSON.stringify(modAnalysis.analysis?.criticalChecks, null, 2));
    }
    
    console.log('\n====== Token Structure ======');
    console.log('Header:');
    console.log(JSON.stringify(analysis.decoded?.header, null, 2));
    console.log('\nPayload:');
    console.log(JSON.stringify(analysis.decoded?.payload, null, 2));
    
    console.log('\n====== Test Complete ======');
    
  } catch (error) {
    console.error('Error in test:', error);
  }
}

// Run the test
testJitsiTokenGeneration();