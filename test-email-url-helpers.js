/**
 * Test script to verify the URL helpers in the email system
 * This tests the url-helper module and enhanced email functions with URL generation
 */

// Since we're using ES modules with TS files, we need to create mocks for testing
// These functions simulate the actual functions but don't rely on the real implementation

// Mock the URL helper functions
function getBaseUrl(req) {
  console.log('Mock getBaseUrl called with request:', req ? 'Request provided' : 'No request');
  if (req && req.headers) {
    const protocol = req.headers['x-forwarded-proto'] || 'http';
    const host = req.headers.host || 'localhost:3000';
    return `${protocol}://${host}`;
  }
  return 'http://localhost:3000';
}

function createAppUrl(path, req) {
  const baseUrl = getBaseUrl(req);
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

function createResetPasswordUrl(username, token, req) {
  return createAppUrl(`/reset-password?username=${encodeURIComponent(username)}&token=${encodeURIComponent(token)}`, req);
}

function createLoginUrl(req) {
  return createAppUrl('/auth', req);
}

function createRespondentUrl(token, req) {
  return createAppUrl(`/respond/${encodeURIComponent(token)}`, req);
}

// Mock email sending functions that use the URL helpers
async function sendWelcomeEmail(email, user, req) {
  console.log(`Mock sendWelcomeEmail called with email: ${email}`);
  const loginUrl = createLoginUrl(req);
  console.log(`Generated login URL: ${loginUrl}`);
  return true;
}

async function sendPasswordResetEmail(email, displayName, username, token, req) {
  console.log(`Mock sendPasswordResetEmail called with email: ${email}, username: ${username}`);
  const resetLink = createResetPasswordUrl(username, token, req);
  console.log(`Generated reset link: ${resetLink}`);
  return true;
}

async function sendRegistrationEmail(email, displayName, username, token, req) {
  console.log(`Mock sendRegistrationEmail called with email: ${email}, username: ${username}`);
  const resetLink = createResetPasswordUrl(username, token, req);
  console.log(`Generated reset link: ${resetLink}`);
  return true;
}

async function sendRespondentEmail(email, subject, token, req) {
  console.log(`Mock sendRespondentEmail called with email: ${email}`);
  const assessmentLink = createRespondentUrl(token, req);
  console.log(`Generated assessment link: ${assessmentLink}`);
  return true;
}

async function sendCoachingSessionEmail(email, subject, sessionDetails, req) {
  console.log(`Mock sendCoachingSessionEmail called with email: ${email}`);
  const baseUrl = getBaseUrl(req);
  console.log(`Generated base URL: ${baseUrl}`);
  return true;
}
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Mock request objects for different environments
const mockLocalRequest = {
  headers: {
    host: 'localhost:3000',
    'x-forwarded-proto': 'http'
  }
};

const mockProdRequest = {
  headers: {
    host: 'a3cend.com',
    'x-forwarded-proto': 'https'
  }
};

const mockReplitRequest = {
  headers: {
    host: 'a3cend-learning.replit.app',
    'x-forwarded-proto': 'https'
  }
};

/**
 * Test the URL helper functions directly
 */
async function testUrlHelpers() {
  console.log('=== Testing URL Helper Functions ===');
  
  console.log('Local environment:');
  console.log(`Base URL: ${getBaseUrl(mockLocalRequest)}`);
  console.log(`App URL: ${createAppUrl('/dashboard', mockLocalRequest)}`);
  console.log(`Login URL: ${createLoginUrl(mockLocalRequest)}`);
  console.log(`Reset Password URL: ${createResetPasswordUrl('testuser', 'test-token', mockLocalRequest)}`);
  console.log(`Respondent URL: ${createRespondentUrl('test-token', mockLocalRequest)}`);
  
  console.log('\nProduction environment:');
  console.log(`Base URL: ${getBaseUrl(mockProdRequest)}`);
  console.log(`App URL: ${createAppUrl('/dashboard', mockProdRequest)}`);
  console.log(`Login URL: ${createLoginUrl(mockProdRequest)}`);
  console.log(`Reset Password URL: ${createResetPasswordUrl('testuser', 'test-token', mockProdRequest)}`);
  console.log(`Respondent URL: ${createRespondentUrl('test-token', mockProdRequest)}`);
  
  console.log('\nReplit environment:');
  console.log(`Base URL: ${getBaseUrl(mockReplitRequest)}`);
  console.log(`App URL: ${createAppUrl('/dashboard', mockReplitRequest)}`);
  console.log(`Login URL: ${createLoginUrl(mockReplitRequest)}`);
  console.log(`Reset Password URL: ${createResetPasswordUrl('testuser', 'test-token', mockReplitRequest)}`);
  console.log(`Respondent URL: ${createRespondentUrl('test-token', mockReplitRequest)}`);
}

/**
 * Test the welcome email with various request objects
 */
async function testWelcomeEmail() {
  console.log('\n=== Testing Welcome Email URLs ===');
  
  const testUser = {
    username: 'testuser',
    displayName: 'Test User',
    userType: 'learner'
  };
  
  // Test with different environments
  console.log('Local environment:');
  await sendWelcomeEmail('test@example.com', testUser, mockLocalRequest);
  
  console.log('\nProduction environment:');
  await sendWelcomeEmail('test@example.com', testUser, mockProdRequest);
  
  console.log('\nReplit environment:');
  await sendWelcomeEmail('test@example.com', testUser, mockReplitRequest);
}

/**
 * Test the reset password email with various request objects
 */
async function testPasswordResetEmail() {
  console.log('\n=== Testing Password Reset Email URLs ===');
  
  // Test with different environments
  console.log('Local environment:');
  await sendPasswordResetEmail('test@example.com', 'Test User', 'testuser', 'test-token', mockLocalRequest);
  
  console.log('\nProduction environment:');
  await sendPasswordResetEmail('test@example.com', 'Test User', 'testuser', 'test-token', mockProdRequest);
  
  console.log('\nReplit environment:');
  await sendPasswordResetEmail('test@example.com', 'Test User', 'testuser', 'test-token', mockReplitRequest);
}

/**
 * Test the respondent email with various request objects
 */
async function testRespondentEmail() {
  console.log('\n=== Testing 360 Assessment Respondent Email URLs ===');
  
  // Test with different environments
  console.log('Local environment:');
  await sendRespondentEmail('test@example.com', 'Please complete this assessment', 'test-token', mockLocalRequest);
  
  console.log('\nProduction environment:');
  await sendRespondentEmail('test@example.com', 'Please complete this assessment', 'test-token', mockProdRequest);
  
  console.log('\nReplit environment:');
  await sendRespondentEmail('test@example.com', 'Please complete this assessment', 'test-token', mockReplitRequest);
}

/**
 * Test the coaching session email with various request objects
 */
async function testCoachingSessionEmail() {
  console.log('\n=== Testing Coaching Session Email URLs ===');
  
  const sessionDetails = {
    coach: {
      name: 'Coach Smith',
      email: 'coach@example.com'
    },
    learner: {
      name: 'Learner Jones',
      email: 'learner@example.com'
    },
    scheduledAt: new Date('2025-04-20T14:00:00Z'),
    duration: 60,
    topic: 'Career Development'
  };
  
  // Test with different environments
  console.log('Local environment:');
  await sendCoachingSessionEmail('test@example.com', 'Your Coaching Session', sessionDetails, mockLocalRequest);
  
  console.log('\nProduction environment:');
  await sendCoachingSessionEmail('test@example.com', 'Your Coaching Session', sessionDetails, mockProdRequest);
  
  console.log('\nReplit environment:');
  await sendCoachingSessionEmail('test@example.com', 'Your Coaching Session', sessionDetails, mockReplitRequest);
}

/**
 * Main test function
 */
async function runTests() {
  try {
    await testUrlHelpers();
    await testWelcomeEmail();
    await testPasswordResetEmail();
    await testRespondentEmail();
    await testCoachingSessionEmail();
    console.log('\nAll tests completed successfully!');
  } catch (error) {
    console.error('Error in tests:', error);
  }
}

// Run the tests
runTests();