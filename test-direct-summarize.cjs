/**
 * Test script for OpenAI summarization using direct API calls
 * This bypasses our utility functions and tests OpenAI directly
 */

const { OpenAI } = require('openai');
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

async function generateSummary(text) {
  try {
    console.log(`=== TESTING DIRECT SUMMARIZATION ===`);
    console.log(`Input text length: ${text.length} characters`);
    
    // Get the API key
    const apiKey = process.env.OPENAI_API_KEY || '';
    if (!apiKey) {
      console.error('⚠️ WARNING: No OpenAI API key found in environment variables!');
      return "No API key available";
    }
    
    // Create OpenAI client
    const openai = new OpenAI({
      apiKey: apiKey
    });
    
    // Build the prompt
    const prompt = `Summarize the following course content in 2-3 concise paragraphs:
      ${text}`;
    
    console.log(`Sending request to OpenAI API...`);
    const startTime = Date.now();
    
    // Execute the API call
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a learning content expert who creates concise, informative summaries of educational materials."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.5,
      max_tokens: 350
    });
    
    const endTime = Date.now();
    console.log(`Request completed in ${endTime - startTime}ms`);
    
    // Extract the summary from the response
    const summary = response.choices[0]?.message?.content;
    
    if (summary) {
      console.log(`Summary result (${summary.length} characters):`);
      console.log(summary);
      console.log(`\n✅ TEST SUCCESSFUL: Direct summarization works!`);
      return summary;
    } else {
      console.error(`❌ No content in OpenAI response:`, JSON.stringify(response));
      return "No summary generated";
    }
  } catch (error) {
    console.error(`❌ TEST FAILED: Error summarizing content:`, error);
    console.error(`Error details:`, {
      name: error.name,
      message: error.message,
      status: error.status
    });
    return `Error: ${error.message}`;
  }
}

// Run the test
generateSummary(testText);