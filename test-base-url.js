/**
 * Test script for BASE_URL detection in various environments
 */

import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

function getBaseUrl(req) {
  // If BASE_URL environment variable is set and not an internal IP, use it
  const envBaseUrl = process.env.BASE_URL;
  if (envBaseUrl && !envBaseUrl.includes('172.31.') && !envBaseUrl.includes('localhost')) {
    return envBaseUrl;
  }
  
  // For Replit deployments, use the public domain
  if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
    return `https://${process.env.REPL_SLUG}-${process.env.REPL_OWNER}.replit.app`;
  }
  
  // If we have a request object with headers, try to construct the URL from it
  if (req && req.headers) {
    const protocol = req.headers['x-forwarded-proto'] || 'http';
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (host) {
      return `${protocol}://${host}`;
    }
  }
  
  // Fall back to the environment variable or localhost
  return envBaseUrl || 'http://localhost:3000';
}

// Test various scenarios
console.log('Testing BASE_URL detection in various scenarios:');
console.log('Environment Variables:');
console.log(`- BASE_URL: ${process.env.BASE_URL || 'Not set'}`);
console.log(`- REPL_SLUG: ${process.env.REPL_SLUG || 'Not set'}`);
console.log(`- REPL_OWNER: ${process.env.REPL_OWNER || 'Not set'}`);

console.log('\nScenario 1: No request object (direct invocation)');
console.log(`Base URL: ${getBaseUrl()}`);

console.log('\nScenario 2: With request object from a browser (headers)');
const mockReq1 = {
  headers: {
    'x-forwarded-proto': 'https',
    'host': 'example-app.replit.app'
  }
};
console.log(`Base URL: ${getBaseUrl(mockReq1)}`);

console.log('\nScenario 3: With empty request object');
const mockReq2 = {};
console.log(`Base URL: ${getBaseUrl(mockReq2)}`);

console.log('\nScenario 4: With partial headers (protocol only)');
const mockReq3 = {
  headers: {
    'x-forwarded-proto': 'https'
  }
};
console.log(`Base URL: ${getBaseUrl(mockReq3)}`);

console.log('\nScenario 5: With headers but using BASE_URL override');
// Temporarily override BASE_URL
const originalBaseUrl = process.env.BASE_URL;
process.env.BASE_URL = 'https://custom-domain.com';
const mockReq4 = {
  headers: {
    'x-forwarded-proto': 'https',
    'host': 'example-app.replit.app'
  }
};
console.log(`Base URL: ${getBaseUrl(mockReq4)}`);

// Restore original BASE_URL
process.env.BASE_URL = originalBaseUrl;
console.log('\nRestored original BASE_URL setting');
console.log(`Base URL: ${getBaseUrl()}`);

// Check if using a localhost BASE_URL is properly handled
console.log('\nScenario 6: With localhost in BASE_URL (should be ignored)');
process.env.BASE_URL = 'http://localhost:3000';
console.log(`Base URL: ${getBaseUrl(mockReq1)}`);

// Restore original BASE_URL again
process.env.BASE_URL = originalBaseUrl;
console.log('\nRestored original BASE_URL again');
console.log(`Base URL: ${getBaseUrl()}`);

console.log('\nTesting complete!');