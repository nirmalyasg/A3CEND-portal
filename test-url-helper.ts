/**
 * Quick test script to verify URL helper functionality
 * Use this to test if the getBaseUrl function is correctly using the BASE_URL variable
 */

// Import the URL helper using TypeScript imports
import { getBaseUrl, createResetPasswordUrl } from './server/utils/url-helper';
import { Request } from 'express';

// Log environment variables for debugging
console.log('Environment variables:');
console.log(`- BASE_URL = ${process.env.BASE_URL || 'Not set'}`);
console.log(`- REPL_ID = ${process.env.REPL_ID || 'Not set'}`);
console.log(`- REPL_SLUG = ${process.env.REPL_SLUG || 'Not set'}`);
console.log(`- REPL_OWNER = ${process.env.REPL_OWNER || 'Not set'}`);
console.log(`- REPLIT_DOMAINS = ${process.env.REPLIT_DOMAINS || 'Not set'}`);
console.log('\n');

// Test the base URL detection with no request object
const baseUrl = getBaseUrl();
console.log(`Base URL from getBaseUrl(): ${baseUrl}`);

// Test creating a reset password URL
const resetUrl = createResetPasswordUrl('testuser', 'test-token');
console.log(`Reset URL: ${resetUrl}`);

// Test with different mock request objects
const reqlitRequest = {
  headers: {
    'host': 'a3cend-learning.replit.app',
    'x-forwarded-proto': 'https'
  }
} as Request;

const workspaceRequest = {
  headers: {
    'host': 'workspace.iitkgpnirmalyas.repl.co',
    'x-forwarded-proto': 'https'
  }
} as Request;

// Test with different request contexts
console.log('\nTest with Replit app request:');
console.log(`Base URL: ${getBaseUrl(reqlitRequest)}`);
console.log(`Reset URL: ${createResetPasswordUrl('testuser', 'test-token', reqlitRequest)}`);

console.log('\nTest with workspace request:');
console.log(`Base URL: ${getBaseUrl(workspaceRequest)}`);
console.log(`Reset URL: ${createResetPasswordUrl('testuser', 'test-token', workspaceRequest)}`);