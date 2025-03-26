// Simple script to test OpenAI API connectivity
import { openai, testOpenAIAccess } from './server/utils/openai-client.js';

async function testOpenAIConnection() {
  console.log('Testing OpenAI API connection...');
  
  try {
    const result = await testOpenAIAccess();
    console.log('Test result:', result);
    
    if (result.success) {
      console.log('✅ OpenAI API connection successful!');
    } else {
      console.log('❌ OpenAI API connection failed:', result.message);
    }
  } catch (error) {
    console.error('Error testing OpenAI API:', error);
  }
}

// Run the test
testOpenAIConnection();