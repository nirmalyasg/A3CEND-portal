/**
 * Simple test script to directly validate OpenAI API connection
 * This bypasses our application logic and tests the raw OpenAI API
 */

const { OpenAI } = require('openai');
require('dotenv').config();

async function testOpenAIDirectly() {
  console.log('=== DIRECT OPENAI API TEST ===');
  
  // Log important environment variables (without revealing full key)
  const apiKey = process.env.OPENAI_API_KEY || '';
  console.log('API Key available?', apiKey ? 'Yes' : 'No');
  if (apiKey) {
    console.log('API Key format:', `Starts with ${apiKey.substring(0, 5)}... and is ${apiKey.length} chars long`);
  } else {
    console.error('⚠️ WARNING: No OpenAI API key found in environment variables!');
    return;
  }
  
  // Create a new OpenAI client instance
  try {
    const openai = new OpenAI({
      apiKey: apiKey
    });
    
    console.log('OpenAI client created successfully');
    
    // Attempt a simple query
    console.log('Sending test query to OpenAI API...');
    const startTime = Date.now();
    
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: 'Please respond with "OpenAI API test successful!" and nothing else.' }
      ],
      temperature: 0.5,
      max_tokens: 20
    });
    
    const endTime = Date.now();
    console.log(`Request completed in ${endTime - startTime}ms`);
    
    // Print response details
    console.log('Response received:', {
      content: response.choices[0]?.message?.content,
      model: response.model,
      usage: response.usage
    });
    
    console.log('✅ TEST SUCCESSFUL: OpenAI API is working correctly');
  } catch (error) {
    console.error('❌ TEST FAILED: Error testing OpenAI API:', error);
    console.error('Error details:', {
      message: error.message,
      name: error.name,
      status: error.status,
      headers: error.headers
    });
  }
}

testOpenAIDirectly();