/**
 * Simple test script to validate the JWT token generation
 * using the latest fixes for Jitsi Meet API integration
 */
import { generateJitsiToken, analyzeJwtToken } from './server/utils/jitsiToken.js';

// Mock environment variables if needed
// process.env.VITE_JAAS_APP_ID = 'your_app_id_here';
// process.env.VITE_JAAS_JWT = 'your_jwt_key_here';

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