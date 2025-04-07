/**
 * Simple test script to validate Jitsi token generation
 */

const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Implement the key Jitsi token functions directly
function generateJitsiToken(
  appId, 
  privateKey, 
  roomName, 
  userName, 
  userEmail, 
  isModerator = false, 
  expiresIn = 86400
) {
  if (!appId || !privateKey) {
    throw new Error('Missing Jitsi App ID or Private Key');
  }

  const now = Math.floor(Date.now() / 1000);
  
  // Extract exactly the app ID part without the domain
  let appIdOnly = appId.trim();
  
  if (appIdOnly.includes('/')) {
    appIdOnly = appIdOnly.split('/')[0].trim();
  }
  
  appIdOnly = appIdOnly.replace(/\s+/g, '');
  
  console.log('Using exact appId for both sub and kid:', appIdOnly);
  
  // Create the JWT payload
  const payload = {
    aud: 'jitsi',
    iss: 'chat',
    sub: appIdOnly,
    room: roomName,
    exp: now + expiresIn,
    nbf: now,
    
    context: {
      user: {
        name: userName,
        ...(userEmail ? { email: userEmail } : {}),
        moderator: isModerator ? "true" : "false"
      },
      features: {
        livestreaming: isModerator ? "true" : "false",
        recording: isModerator ? "true" : "false",
        transcription: "false",
      },
      room: {
        regex: false
      }
    }
  };

  // Sign the token
  try {
    const algorithm = 'HS256'; // Using HS256 for simplicity
    
    console.log(`Using JWT signing algorithm: ${algorithm}`);
    
    const token = jwt.sign(payload, privateKey, { 
      algorithm: algorithm,
      header: {
        alg: algorithm,
        typ: 'JWT',
        kid: appIdOnly // MUST match the sub value exactly
      }
    });
    
    return token;
  } catch (error) {
    console.error('Error signing JWT token:', error);
    throw new Error(`Failed to sign JWT token: ${error.message}`);
  }
}

// Test function
function testJitsiToken() {
  try {
    const appId = process.env.VITE_JAAS_APP_ID;
    const jwtKey = process.env.VITE_JAAS_JWT;
    
    if (!appId || !jwtKey) {
      console.error('Missing required environment variables VITE_JAAS_APP_ID or VITE_JAAS_JWT');
      return;
    }
    
    console.log('\n========= Jitsi Token Test =========');
    console.log('App ID:', appId);
    console.log('JWT Key Length:', jwtKey.length);
    
    // Generate a test room and user
    const testRoom = 'test-room-' + Date.now();
    const testUser = 'Test User';
    
    console.log('Generating token for:');
    console.log('- Room:', testRoom);
    console.log('- User:', testUser);
    
    // Regular user token
    const token = generateJitsiToken(
      appId,
      jwtKey,
      testRoom,
      testUser,
      'test@example.com',
      false
    );
    
    console.log('\nGenerated Token:', token);
    
    // Decode to verify
    const decoded = jwt.decode(token, { complete: true });
    
    console.log('\n====== Token Structure ======');
    console.log('Header:');
    console.log(JSON.stringify(decoded.header, null, 2));
    console.log('\nPayload:');
    console.log(JSON.stringify(decoded.payload, null, 2));
    
    // Check critical values
    console.log('\nCritical values check:');
    console.log('kid in header:', decoded.header.kid);
    console.log('sub in payload:', decoded.payload.sub);
    console.log('Values match:', decoded.header.kid === decoded.payload.sub);
    
    // Moderator token
    console.log('\n====== Generating Moderator Token ======');
    const modToken = generateJitsiToken(
      appId,
      jwtKey,
      testRoom,
      'Moderator User',
      'moderator@example.com',
      true
    );
    
    const modDecoded = jwt.decode(modToken, { complete: true });
    console.log('\nModerator User context:');
    console.log(JSON.stringify(modDecoded.payload.context.user, null, 2));
    console.log('\nModerator Features:');
    console.log(JSON.stringify(modDecoded.payload.context.features, null, 2));
    
    console.log('\n====== Test Complete ======');
    
  } catch (error) {
    console.error('Error in test:', error);
  }
}

// Run the test
testJitsiToken();