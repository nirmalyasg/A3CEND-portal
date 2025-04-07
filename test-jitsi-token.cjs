/**
 * Enhanced test script to validate the JWT token generation for Jitsi
 * Using the updated implementation based on JaaS documentation
 * 
 * CommonJS version for direct execution
 */
const jwt = require('jsonwebtoken');
const { generateJitsiToken, analyzeJwtToken } = require('./server/utils/jitsiToken.ts');

// Main test function
async function testJitsiTokenGeneration() {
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
    console.log('JWT Key Type:', typeof jwtKey);
    console.log('-----------------------------------');
    
    // Test with possible app ID formats
    const appIdFormats = [
      { name: 'Original AppID', value: appId },
      { name: 'AppID with spaces', value: `  ${appId}  ` },
      { name: 'AppID with domain', value: `${appId}/example.jitsi.net` },
      { name: 'AppID with domain and spaces', value: `  ${appId} / example.jitsi.net  ` },
    ];
    
    // Generate a test room and user
    const testRoom = 'test-room-' + Date.now();
    const testUser = 'Test User';
    
    console.log('Generating tokens for:');
    console.log('- Room:', testRoom);
    console.log('- User:', testUser);
    
    // Test results array
    const results = [];
    
    // Generate and test tokens with different app ID formats
    for (const format of appIdFormats) {
      console.log(`\n--- Testing with ${format.name} ---`);
      
      // Regular user token
      const token = generateJitsiToken(
        format.value,
        jwtKey,
        testRoom,
        testUser,
        'test@example.com',
        false
      );
      
      // Analyze token
      const analysis = analyzeJwtToken(token);
      
      // Store result
      results.push({
        format: format.name,
        token: token.substring(0, 20) + '...',
        valid: analysis.validity?.isFullyValid,
        headerKidMatchesSub: analysis.analysis?.criticalChecks?.headerKidMatchesSub
      });
      
      // Print details for the original AppID only
      if (format.name === 'Original AppID') {
        console.log('\n====== Token Structure ======');
        console.log('Header:');
        console.log(JSON.stringify(analysis.decoded?.header, null, 2));
        console.log('\nPayload:');
        console.log(JSON.stringify(analysis.decoded?.payload, null, 2));
        
        // Extra validation - manually verify sub and kid match
        const decoded = jwt.decode(token, { complete: true });
        console.log('\nCritical values check:');
        console.log('kid in header:', decoded.header.kid);
        console.log('sub in payload:', decoded.payload.sub);
        console.log('Values match:', decoded.header.kid === decoded.payload.sub);
        
        // Check feature strings
        console.log('\nFeatures formats:');
        for (const [key, value] of Object.entries(decoded.payload.context.features)) {
          console.log(`- ${key}: ${value} (${typeof value})`);
        }
        
        // Check user.moderator format
        console.log('\nModerator format:');
        console.log(`- moderator: ${decoded.payload.context.user.moderator} (${typeof decoded.payload.context.user.moderator})`);
      }
    }
    
    // Generate a moderator token for comparison
    const modToken = generateJitsiToken(
      appId,
      jwtKey,
      testRoom,
      'Moderator User',
      'moderator@example.com',
      true // moderator
    );
    
    const modAnalysis = analyzeJwtToken(modToken);
    
    // Check moderator-specific settings
    const modDecoded = jwt.decode(modToken, { complete: true });
    console.log('\n====== Moderator Token ======');
    console.log('User context:');
    console.log(JSON.stringify(modDecoded.payload.context.user, null, 2));
    console.log('\nFeatures context:');
    console.log(JSON.stringify(modDecoded.payload.context.features, null, 2));
    
    // Summary table
    console.log('\n====== Test Results Summary ======');
    console.log('AppID Format | Valid | kid=sub');
    console.log('----------------------------');
    for (const result of results) {
      console.log(`${result.format.padEnd(15)} | ${String(result.valid).padEnd(5)} | ${String(result.headerKidMatchesSub)}`);
    }
    
    // Final verdict
    const allValid = results.every(r => r.valid);
    console.log('\n====== Final Verdict ======');
    console.log(allValid ? 'SUCCESS: All token formats are valid!' : 'FAILURE: Some token formats are invalid.');
    console.log('\n====== Test Complete ======');
    
  } catch (error) {
    console.error('Error in test:', error);
  }
}

// Run the test
testJitsiTokenGeneration();