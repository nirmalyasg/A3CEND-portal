/**
 * Test script to diagnose the missing updateCourseContent method
 * This simulates what might happen when we try to update a document summary
 */

import 'dotenv/config';
import { storage } from './server/storage.js';
import { OpenAI } from 'openai';

// Configuration
const COURSE_ID = 11; // Update with an existing course ID
const CONTENT_ID = 34; // Update with an existing content item ID

// Function to summarize text
async function generateSummary(text) {
  try {
    console.log(`=== TESTING SUMMARIZATION ===`);
    console.log(`Input text length: ${text.length} characters`);
    
    // Create OpenAI client
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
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
      return summary;
    } else {
      console.error(`No content in OpenAI response:`, JSON.stringify(response));
      return "No summary generated";
    }
  } catch (error) {
    console.error(`Error summarizing content:`, error);
    return `Error: ${error.message}`;
  }
}

async function main() {
  try {
    console.log('Starting test of document summary workflow...');
    
    // Fetch course to confirm it exists
    console.log(`Fetching course with ID: ${COURSE_ID}`);
    const course = await storage.getCourse(COURSE_ID);
    if (!course) {
      console.error(`❌ Course with ID ${COURSE_ID} not found`);
      return;
    }
    console.log(`✅ Found course: ${course.title}`);
    
    // Fetch course content to confirm it exists
    console.log(`Fetching course content for course ID: ${COURSE_ID}`);
    const contentItems = await storage.getCourseContent(COURSE_ID);
    if (!contentItems || contentItems.length === 0) {
      console.error(`❌ No content items found for course ID ${COURSE_ID}`);
      return;
    }
    
    // Find the specific content item
    const contentItem = contentItems.find(item => item.id === CONTENT_ID);
    if (!contentItem) {
      console.error(`❌ Content item with ID ${CONTENT_ID} not found`);
      return;
    }
    console.log(`✅ Found content item: ${contentItem.title}`);
    
    // Log the current metadata
    console.log('Current metadata:', contentItem.metadata);
    
    // Check if the method exists
    if (typeof storage.updateCourseContent !== 'function') {
      console.error('❌ CRITICAL ERROR: storage.updateCourseContent method is missing!');
      console.log('This explains why document summaries are not being saved.');
      
      // Log the available methods
      console.log('Available storage methods (related to course content):');
      Object.keys(storage).filter(key => key.includes('Course')).forEach(key => {
        console.log(`- ${key}: ${typeof storage[key]}`);
      });
      
      return;
    }
    
    // Generate a test summary
    const testText = `
      The Golden Circle is a concept developed by Simon Sinek that explains how inspiring leaders 
      and organizations think, act, and communicate. It consists of three concentric circles labeled 
      WHY, HOW, and WHAT from the inside out. Most organizations know WHAT they do and HOW they do it, 
      but few clearly articulate WHY they do what they do - their purpose, cause, or belief. 
      
      The model suggests that inspiring leaders and organizations start with WHY, then explain HOW 
      they fulfill that purpose, and finally describe WHAT they do. This inside-out approach aligns 
      with how the brain works, targeting the limbic brain (responsible for feelings and decision-making) 
      before addressing the rational neocortex.
      
      When organizations communicate from the inside out (starting with WHY), they connect with people 
      emotionally, creating loyalty and trust. This approach helps organizations differentiate themselves, 
      attract like-minded customers and employees, and build stronger, more authentic relationships.
    `;
    
    console.log('Generating a test summary...');
    const summary = await generateSummary(testText);
    console.log('Summary generation complete.');
    
    // Attempt to update the content metadata with the summary
    try {
      console.log('Attempting to update course content metadata with the summary...');
      
      // Create the updated metadata object
      const updatedMetadata = {
        ...(contentItem.metadata || {}),
        summary: summary
      };
      
      // Try to update the content
      const updatedContent = await storage.updateCourseContent(CONTENT_ID, {
        metadata: updatedMetadata
      });
      
      console.log('✅ Content updated successfully!', updatedContent);
    } catch (updateError) {
      console.error('❌ Error updating content metadata:', updateError);
    }
    
  } catch (error) {
    console.error('Error in test script:', error);
  }
}

main();