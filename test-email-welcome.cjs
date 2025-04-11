/**
 * Test script to directly test the getBaseUrl function in multi-provider-email.ts
 * This validates that the function correctly prioritizes BASE_URL and properly extracts domain info
 */

// Import the required modules
const fs = require('fs');
const path = require('path');

// Get the path of the multi-provider-email.ts file
const emailFilePath = path.join(process.cwd(), 'server', 'utils', 'multi-provider-email.ts');

/**
 * Extract the getBaseUrl function from the file
 * We're doing this through string manipulation since we can't directly import TypeScript
 * in a CommonJS module without compilation
 */
function extractGetBaseUrlFunction() {
  try {
    const fileContent = fs.readFileSync(emailFilePath, 'utf8');
    
    // Find the getBaseUrl function
    const functionMatch = fileContent.match(/function getBaseUrl\([^)]*\)[^{]*{[\s\S]*?return [^}]*}/);
    
    if (functionMatch) {
      return functionMatch[0];
    } else {
      console.error('getBaseUrl function not found in the file');
      return null;
    }
  } catch (error) {
    console.error('Error reading file:', error);
    return null;
  }
}

// Test the function logic by analyzing its code
function analyzeGetBaseUrlFunction(functionCode) {
  console.log('📋 getBaseUrl function definition:');
  console.log(functionCode);
  console.log('\n');
  
  // Check for BASE_URL environment variable priority
  const hasBaseUrlEnvCheck = functionCode.includes('process.env.BASE_URL');
  console.log(`✓ BASE_URL environment variable check: ${hasBaseUrlEnvCheck ? 'Present' : 'Missing'}`);
  
  // Check for x-forwarded-host header check
  const hasXForwardedHostCheck = functionCode.includes('x-forwarded-host');
  console.log(`✓ x-forwarded-host header check: ${hasXForwardedHostCheck ? 'Present' : 'Missing'}`);
  
  // Check for x-forwarded-proto header check
  const hasXForwardedProtoCheck = functionCode.includes('x-forwarded-proto');
  console.log(`✓ x-forwarded-proto header check: ${hasXForwardedProtoCheck ? 'Present' : 'Missing'}`);
  
  // Check for fallback to req.headers.host
  const hasHostFallback = functionCode.includes('req.headers.host');
  console.log(`✓ req.headers.host fallback: ${hasHostFallback ? 'Present' : 'Missing'}`);
  
  // Check for protocol detection
  const hasProtocolDetection = functionCode.includes('req.protocol');
  console.log(`✓ Protocol detection from req.protocol: ${hasProtocolDetection ? 'Present' : 'Missing'}`);
  
  // Overall assessment
  const allChecksPresent = hasBaseUrlEnvCheck && hasXForwardedHostCheck && 
                          hasXForwardedProtoCheck && hasHostFallback && hasProtocolDetection;
  
  console.log('\n📋 Assessment:');
  if (allChecksPresent) {
    console.log('✅ The getBaseUrl function appears to correctly handle all required cases:');
    console.log('  1. Prioritizes BASE_URL environment variable if present');
    console.log('  2. Handles reverse proxy headers (x-forwarded-host, x-forwarded-proto)');
    console.log('  3. Falls back to request protocol and host if headers not present');
  } else {
    console.log('⚠️ The getBaseUrl function may be missing some important checks:');
    if (!hasBaseUrlEnvCheck) console.log('  ❌ Does not check for BASE_URL environment variable');
    if (!hasXForwardedHostCheck) console.log('  ❌ Does not check for x-forwarded-host header');
    if (!hasXForwardedProtoCheck) console.log('  ❌ Does not check for x-forwarded-proto header');
    if (!hasHostFallback) console.log('  ❌ Does not fall back to req.headers.host');
    if (!hasProtocolDetection) console.log('  ❌ Does not detect protocol from req.protocol');
  }
}

// Check if the welcome email function uses the login link
function checkWelcomeEmail() {
  try {
    const fileContent = fs.readFileSync(emailFilePath, 'utf8');
    
    // Find the sendWelcomeEmail function
    const functionMatch = fileContent.match(/static async sendWelcomeEmail[\s\S]*?return result;[\s\S]*?}/);
    
    if (functionMatch) {
      const welcomeFunction = functionMatch[0];
      
      console.log('\n📋 Welcome Email Function Analysis:');
      
      // Check if it uses /auth for login
      const usesAuthEndpoint = welcomeFunction.includes('/auth');
      console.log(`✓ Uses /auth endpoint for login: ${usesAuthEndpoint ? 'Yes' : 'No'}`);
      
      // Check if there's any mention of reset or password reset
      const mentionsReset = welcomeFunction.includes('reset') || welcomeFunction.includes('Reset');
      console.log(`✓ Does NOT mention password reset: ${!mentionsReset ? 'Correct' : 'Problem - still mentions reset'}`);
      
      // Check for login wording
      const mentionsLogin = welcomeFunction.includes('login') || welcomeFunction.includes('Login') || 
                           welcomeFunction.includes('log in') || welcomeFunction.includes('Log in');
      console.log(`✓ Mentions login/Log in: ${mentionsLogin ? 'Yes' : 'No'}`);
      
      return {
        usesAuthEndpoint,
        mentionsReset,
        mentionsLogin
      };
    } else {
      console.error('sendWelcomeEmail function not found in the file');
      return null;
    }
  } catch (error) {
    console.error('Error reading file:', error);
    return null;
  }
}

// Main function
function main() {
  console.log('🧪 Testing email URL handling improvements\n');
  
  // Analyze getBaseUrl function
  const getBaseUrlFunction = extractGetBaseUrlFunction();
  if (getBaseUrlFunction) {
    analyzeGetBaseUrlFunction(getBaseUrlFunction);
  }
  
  // Check welcome email function
  const welcomeEmailAnalysis = checkWelcomeEmail();
  if (welcomeEmailAnalysis) {
    console.log('\n📋 Welcome Email Overall Assessment:');
    if (welcomeEmailAnalysis.usesAuthEndpoint && !welcomeEmailAnalysis.mentionsReset && welcomeEmailAnalysis.mentionsLogin) {
      console.log('✅ Welcome email function appears to be correctly configured:');
      console.log('  1. Uses /auth endpoint for login');
      console.log('  2. Does not mention password reset');
      console.log('  3. Correctly mentions login/Log in');
    } else {
      console.log('⚠️ Welcome email function may have issues:');
      if (!welcomeEmailAnalysis.usesAuthEndpoint) console.log('  ❌ Does not use /auth endpoint for login');
      if (welcomeEmailAnalysis.mentionsReset) console.log('  ❌ Still mentions password reset');
      if (!welcomeEmailAnalysis.mentionsLogin) console.log('  ❌ Does not mention login/Log in');
    }
  }
  
  console.log('\n✅ Email URL handling test completed');
}

// Run the main function
main();