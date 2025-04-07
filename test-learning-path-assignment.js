/**
 * Script to test the learning path assignment functionality
 * This script will:
 * 1. Attempt to assign a learning path without authentication (expect 401)
 * 2. Login as a regular user and attempt to assign (expect 403)
 * 3. Login as admin and attempt to assign (expect 201)
 */

import fetch from 'node-fetch';

// Configuration
const API_BASE_URL = 'http://localhost:5000/api';
const ADMIN_CREDENTIALS = { username: 'admin', password: 'admin123' };
const USER_CREDENTIALS = { username: 'testuser', password: 'user123' };

// Create a cookie jar to maintain session
let adminCookies = '';
let userCookies = '';

// Helper to extract cookies from response
const extractCookies = (response) => {
  const cookies = response.headers.raw()['set-cookie'];
  return cookies ? cookies.map(cookie => cookie.split(';')[0]).join('; ') : '';
};

// Test functions
async function testUnauthenticatedAssignment() {
  console.log('\n🔍 Testing unauthenticated learning path assignment...');
  
  try {
    const response = await fetch(`${API_BASE_URL}/learning-paths/1/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assignType: 'employee',
        assigneeId: 1,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      })
    });
    
    const data = await response.json();
    console.log(`Status: ${response.status}`);
    console.log('Response:', data);
    
    if (response.status === 401) {
      console.log('✅ Test passed: Unauthenticated request properly rejected');
    } else {
      console.log('❌ Test failed: Expected 401 Unauthorized');
    }
  } catch (error) {
    console.error('❌ Error during unauthenticated test:', error.message);
  }
}

async function loginAsUser(credentials) {
  console.log(`\n🔑 Logging in as ${credentials.username}...`);
  
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    
    const cookies = extractCookies(response);
    const data = await response.text();
    
    if (response.status === 200 && cookies) {
      console.log(`✅ Login successful for ${credentials.username}`);
      return cookies;
    } else {
      console.log(`❌ Login failed for ${credentials.username}:`, data);
      return null;
    }
  } catch (error) {
    console.error(`❌ Error logging in as ${credentials.username}:`, error.message);
    return null;
  }
}

async function testRegularUserAssignment() {
  console.log('\n🔍 Testing regular user learning path assignment...');
  
  // Login as regular user
  userCookies = await loginAsUser(USER_CREDENTIALS);
  if (!userCookies) {
    console.log('❌ Test skipped: Could not login as regular user');
    return;
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/learning-paths/1/assign`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': userCookies
      },
      body: JSON.stringify({
        assignType: 'employee',
        assigneeId: 1,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      })
    });
    
    const data = await response.json();
    console.log(`Status: ${response.status}`);
    console.log('Response:', data);
    
    if (response.status === 403) {
      console.log('✅ Test passed: Regular user properly denied access');
    } else {
      console.log('❌ Test failed: Expected 403 Forbidden');
    }
  } catch (error) {
    console.error('❌ Error during regular user test:', error.message);
  }
}

async function testAdminAssignment() {
  console.log('\n🔍 Testing admin user learning path assignment...');
  
  // Login as admin
  adminCookies = await loginAsUser(ADMIN_CREDENTIALS);
  if (!adminCookies) {
    console.log('❌ Test skipped: Could not login as admin');
    return;
  }
  
  try {
    // First get all learning paths to find a valid ID
    console.log('🔍 Getting all learning paths...');
    const pathsResponse = await fetch(`${API_BASE_URL}/learning-paths`, {
      method: 'GET',
      headers: { 'Cookie': adminCookies }
    });
    
    if (!pathsResponse.ok) {
      console.log('❌ Could not fetch learning paths:', await pathsResponse.text());
      return;
    }
    
    const paths = await pathsResponse.json();
    if (!paths.length) {
      console.log('❌ No learning paths found');
      return;
    }
    
    const pathId = paths[0].id;
    console.log(`🔍 Using learning path ID: ${pathId}`);
    
    // Get all employees to find a valid assignee
    console.log('🔍 Getting all employees...');
    const employeesResponse = await fetch(`${API_BASE_URL}/employees`, {
      method: 'GET',
      headers: { 'Cookie': adminCookies }
    });
    
    if (!employeesResponse.ok) {
      console.log('❌ Could not fetch employees:', await employeesResponse.text());
      return;
    }
    
    const employees = await employeesResponse.json();
    if (!employees.length) {
      console.log('❌ No employees found');
      return;
    }
    
    const employeeId = employees[0].id;
    console.log(`🔍 Using employee ID: ${employeeId}`);
    
    // Now make the assignment
    const response = await fetch(`${API_BASE_URL}/learning-paths/${pathId}/assign`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': adminCookies
      },
      body: JSON.stringify({
        assignType: 'employee',
        assigneeId: employeeId,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      })
    });
    
    const data = await response.text();
    console.log(`Status: ${response.status}`);
    console.log('Response:', data);
    
    if (response.status === 201) {
      console.log('✅ Test passed: Admin successfully assigned learning path');
    } else {
      console.log('❌ Test failed: Expected 201 Created');
    }
  } catch (error) {
    console.error('❌ Error during admin test:', error.message);
  }
}

// Run the tests
async function runTests() {
  console.log('🚀 Starting learning path assignment tests...');
  
  await testUnauthenticatedAssignment();
  await testRegularUserAssignment();
  await testAdminAssignment();
  
  console.log('\n✨ All tests completed!');
}

runTests().catch(error => {
  console.error('💥 Fatal error during tests:', error);
});