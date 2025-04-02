/**
 * Test script that directly calls the summarizeCourseContent function
 * from the openai.ts utility file
 */

const { summarizeCourseContent } = require('./server/utils/openai');
require('dotenv').config();

// Test input text
const testText = `
The Learning Management System

This Learning Management System (LMS) is designed to provide a comprehensive platform
for corporate learning and development. It features course management, skill tracking,
assessment tools, and coaching capabilities.

Key features include:

1. Course Management: Create, organize, and publish courses with various content types.
2. Skill Tracking: Map courses and learning paths to specific skills and competencies.
3. Assessments: Create and manage different types of assessments, including 360-degree feedback.
4. Coaching: Schedule and manage coaching sessions with integrated calendar functionality.
5. Analytics: Track learning progress and skill development across the organization.

The system is built with a modern tech stack including React for the frontend, Express.js
for the backend, and a PostgreSQL database for data storage. It integrates with external
services for file storage, calendar management, and AI-powered insights.

This documentation provides a detailed overview of the system architecture, features,
and usage guidelines for administrators, instructors, and learners.
`;

async function testSummarization() {
  try {
    console.log(`=== TESTING SUMMARIZE COURSE CONTENT FUNCTION ===`);
    console.log(`Input text length: ${testText.length} characters`);
    
    console.log(`Calling summarizeCourseContent function...`);
    const startTime = Date.now();
    
    const summary = await summarizeCourseContent(testText);
    
    const endTime = Date.now();
    console.log(`Summary generated in ${endTime - startTime}ms`);
    console.log(`Summary result (${summary.length} characters):`);
    console.log(summary);
    
    console.log(`\n✅ TEST SUCCESSFUL: Course content summarization works!`);
  } catch (error) {
    console.error(`❌ TEST FAILED: Error summarizing content:`, error);
    console.error(`Error details:`, {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
  }
}

testSummarization();