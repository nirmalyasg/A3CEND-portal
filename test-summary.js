/**
 * Test script for the OpenAI summarization endpoint
 * This helps debug the document summarization pipeline
 */

import axios from 'axios';

async function testSummarization() {
  try {
    console.log('Testing OpenAI summarization endpoint...');
    
    // Login first to get authenticated session
    console.log('Logging in as admin user...');
    
    // Create axios instance that maintains cookies
    const axiosInstance = axios.create({
      baseURL: 'http://localhost:5000',
      withCredentials: true
    });
    
    // Login as admin
    const loginResponse = await axiosInstance.post('/api/auth/login', {
      username: 'admin',
      password: 'admin@123'
    });
    
    console.log(`Login status: ${loginResponse.status}`);
    console.log('Login successful:', loginResponse.data?.success);
    
    // Simple test text
    const testText = `
      The Learning Management System
      
      This Learning Management System (LMS) is designed to provide a comprehensive platform for corporate learning and development. 
      It features course management, skill tracking, assessment tools, and coaching capabilities.
      
      Key features include:
      
      1. Course Management: Create, organize, and publish courses with various content types.
      2. Skill Tracking: Map courses and learning paths to specific skills and competencies.
      3. Assessments: Create and manage different types of assessments, including 360-degree feedback.
      4. Coaching: Schedule and manage coaching sessions with integrated calendar functionality.
      5. Analytics: Track learning progress and skill development across the organization.
      
      The system is built with a modern tech stack including React for the frontend, Express.js for the backend, 
      and a PostgreSQL database for data storage. It integrates with external services for file storage, 
      calendar management, and AI-powered insights.
      
      This documentation provides a detailed overview of the system architecture, features, and usage guidelines.
    `;
    
    // Call the test endpoint with the same axios instance (maintains cookies)
    const response = await axiosInstance.post('/api/test/openai-summarize', {
      text: testText
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Response status:', response.status);
    console.log('Response data:', JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    console.error('Error testing OpenAI summarization:');
    
    if (error.response) {
      // The request was made and the server responded with a status code outside of 2xx
      console.error('Server response status:', error.response.status);
      console.error('Server response data:', error.response.data);
    } else if (error.request) {
      // The request was made but no response was received
      console.error('No response received from server');
    } else {
      // Error in setting up the request
      console.error('Error message:', error.message);
    }
  }
}

testSummarization();