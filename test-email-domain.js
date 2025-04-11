/**
 * Test script to verify email domain handling
 * This script tests the various email functions to ensure they correctly use the BASE_URL
 */

// Import the required modules
import MultiProviderEmail from './server/utils/multi-provider-email.js';

// Mock Express request object
const mockRequest = {
  headers: {
    'host': 'localhost:5000',
    'x-forwarded-proto': 'http'
  },
  protocol: 'http',
  originalUrl: '/api/test'
};

// Test functions
async function testWelcomeEmail() {
  console.log('\n🧪 Testing welcome email URL generation...');
  
  try {
    // This should use the getBaseUrl function and print debug logs
    await MultiProviderEmail.sendWelcomeEmail(
      'test@example.com',
      'Test User',
      'testuser',
      mockRequest
    );
    console.log('✅ Welcome email test completed');
  } catch (error) {
    console.error('❌ Welcome email test failed:', error);
  }
}

async function testPasswordResetEmail() {
  console.log('\n🧪 Testing password reset email URL generation...');
  
  try {
    // This should use the getBaseUrl function and print debug logs
    await MultiProviderEmail.sendPasswordResetEmail(
      'test@example.com',
      'Test User',
      'testuser',
      'test-token-123',
      mockRequest
    );
    console.log('✅ Password reset email test completed');
  } catch (error) {
    console.error('❌ Password reset email test failed:', error);
  }
}

async function testRegistrationEmail() {
  console.log('\n🧪 Testing registration email URL generation...');
  
  try {
    // This should use the getBaseUrl function and print debug logs
    await MultiProviderEmail.sendRegistrationEmail(
      'test@example.com',
      'Test User',
      'testuser',
      'test-token-123',
      mockRequest
    );
    console.log('✅ Registration email test completed');
  } catch (error) {
    console.error('❌ Registration email test failed:', error);
  }
}

// Run all tests
async function runAllTests() {
  console.log('🧪 Starting email domain tests...');
  
  // First test with BASE_URL not set
  console.log('\n📌 Testing without BASE_URL environment variable:');
  delete process.env.BASE_URL;
  
  await testWelcomeEmail();
  await testPasswordResetEmail();
  await testRegistrationEmail();
  
  // Now test with BASE_URL set
  console.log('\n📌 Testing with BASE_URL environment variable:');
  process.env.BASE_URL = 'https://example.com';
  
  await testWelcomeEmail();
  await testPasswordResetEmail();
  await testRegistrationEmail();
  
  console.log('\n✅ All email domain tests completed');
}

// Run the tests
runAllTests().catch(error => {
  console.error('❌ Test execution failed:', error);
});