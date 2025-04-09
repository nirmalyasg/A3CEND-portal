/**
 * Test script to verify that the delete endpoints are functioning correctly
 * Tests the following delete operations:
 * - Delete a course
 * - Delete a webinar
 * - Delete an assessment 
 * - Delete a coach
 * - Delete course content
 * - Delete a learning path
 */

import fetch from 'node-fetch';
const baseUrl = 'https://3265b15b-df70-4dd6-a0ce-cce6fb815856.id.repl.co';

// Admin cookies for authentication
let cookies = '';

// Helper function to make authenticated requests
async function makeRequest(endpoint, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookies
    }
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${baseUrl}${endpoint}`, options);
    const data = await response.json();
    return { status: response.status, data };
  } catch (error) {
    console.error(`Error making request to ${endpoint}:`, error);
    return { status: 500, data: { success: false, message: error.message } };
  }
}

// Login as admin
async function login() {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      username: 'admin',
      password: 'admin123'
    })
  });

  if (response.headers.get('set-cookie')) {
    cookies = response.headers.get('set-cookie');
    console.log('Logged in successfully as admin');
    return true;
  } else {
    console.error('Failed to login as admin');
    return false;
  }
}

// Test course deletion
async function testCourseDelete(courseId) {
  console.log(`Testing course deletion for ID: ${courseId}`);
  const result = await makeRequest(`/api/courses/${courseId}`, 'DELETE');
  console.log(`Course deletion result:`, result);
  return result;
}

// Test webinar deletion
async function testWebinarDelete(webinarId) {
  console.log(`Testing webinar deletion for ID: ${webinarId}`);
  const result = await makeRequest(`/api/webinars/${webinarId}`, 'DELETE');
  console.log(`Webinar deletion result:`, result);
  return result;
}

// Test assessment deletion
async function testAssessmentDelete(assessmentId) {
  console.log(`Testing assessment deletion for ID: ${assessmentId}`);
  const result = await makeRequest(`/api/assessments/${assessmentId}`, 'DELETE');
  console.log(`Assessment deletion result:`, result);
  return result;
}

// Test coach deletion
async function testCoachDelete(coachId) {
  console.log(`Testing coach deletion for ID: ${coachId}`);
  const result = await makeRequest(`/api/coaches/${coachId}`, 'DELETE');
  console.log(`Coach deletion result:`, result);
  return result;
}

// Test course content deletion
async function testCourseContentDelete(courseId, contentId) {
  console.log(`Testing course content deletion for course ID: ${courseId}, content ID: ${contentId}`);
  const result = await makeRequest(`/api/courses/${courseId}/content/${contentId}`, 'DELETE');
  console.log(`Course content deletion result:`, result);
  return result;
}

// Test learning path deletion
async function testLearningPathDelete(pathId) {
  console.log(`Testing learning path deletion for ID: ${pathId}`);
  const result = await makeRequest(`/api/learning-paths/${pathId}`, 'DELETE');
  console.log(`Learning path deletion result:`, result);
  return result;
}

// Main test function
async function runTests() {
  // First, login as admin
  const loggedIn = await login();
  
  if (!loggedIn) {
    console.error('Cannot proceed with tests - login failed');
    return;
  }
  
  // Get existing data to identify IDs for testing
  console.log('Fetching existing data to identify test IDs...');
  
  // For the tests, provide real IDs of entities to test deletion
  // Note: These are just examples, provide real IDs that exist in your system
  const courseIdToTest = 19;    // Replace with actual course ID
  const webinarIdToTest = 8;     // Replace with actual webinar ID
  const assessmentIdToTest = 3;  // Replace with actual assessment ID
  const coachIdToTest = 2;       // Replace with actual coach ID
  const contentIdToTest = 5;     // Replace with actual content ID
  const learningPathIdToTest = 9; // Replace with actual learning path ID
  
  // Run the deletion tests one by one
  // Uncomment the test you want to run
  
  // await testCourseDelete(courseIdToTest);
  // await testWebinarDelete(webinarIdToTest);
  // await testAssessmentDelete(assessmentIdToTest);
  // await testCoachDelete(coachIdToTest);
  // await testCourseContentDelete(courseIdToTest, contentIdToTest);
  await testLearningPathDelete(learningPathIdToTest);
  
  console.log('All tests completed!');
}

// Run the tests
runTests().catch(error => {
  console.error('Test execution failed:', error);
});