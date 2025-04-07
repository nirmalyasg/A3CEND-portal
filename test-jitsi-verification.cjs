/**
 * Test script to verify the functionality of the Jitsi token verification endpoints
 */

const axios = require('axios');

async function testJitsiTokenVerification() {
  try {
    console.log('---------------------------------------------------');
    console.log('Testing Jitsi Token Verification Endpoints');
    console.log('---------------------------------------------------');
    
    // Test generating and verifying a token
    console.log('\n1. Testing token generation and verification:');
    const generateResponse = await axios.post('http://localhost:5000/api/jitsi/verify-token', {
      roomName: 'test-verification-room',
      displayName: 'Test User',
      isHost: true
    });
    
    console.log('Token verification results:');
    console.log('- Success:', generateResponse.data.success);
    console.log('- Token valid:', generateResponse.data.isValid);
    console.log('- Kid matches sub:', generateResponse.data.criticalChecks.headerKidMatchesSub);
    console.log('- Correct audience:', generateResponse.data.payload.aud_correct);
    console.log('- Correct issuer:', generateResponse.data.payload.iss_correct);
    console.log('- Room matches:', generateResponse.data.payload.room_matches);
    
    if (generateResponse.data.success && generateResponse.data.isValid) {
      console.log('\nToken verification successful! ✅');
    } else {
      console.log('\nToken verification failed! ❌');
      console.log('Details:', generateResponse.data);
    }
    
    // Test analyzing an existing token
    console.log('\n2. Testing token analysis:');
    const token = generateResponse.data.token;
    const analyzeResponse = await axios.post('http://localhost:5000/api/jitsi/analyze-token', {
      token
    });
    
    console.log('Token analysis results:');
    console.log('- Success:', analyzeResponse.data.success);
    console.log('- Validity:', analyzeResponse.data.analysis.validity);
    
    if (analyzeResponse.data.success && analyzeResponse.data.analysis.validity.isFullyValid) {
      console.log('\nToken analysis successful! ✅');
    } else {
      console.log('\nToken analysis failed! ❌');
      console.log('Details:', analyzeResponse.data);
    }
    
    console.log('\n---------------------------------------------------');
    console.log('All Jitsi token verification tests completed');
    console.log('---------------------------------------------------');
    
  } catch (error) {
    console.error('Error testing Jitsi token verification:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
  }
}

// Run the test
testJitsiTokenVerification();