// Direct test script to check OpenAI API connectivity
import OpenAI from 'openai';

async function testOpenAIDirectly() {
  console.log('Testing OpenAI API connection directly...');
  
  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    
    console.log('API Key length:', process.env.OPENAI_API_KEY?.length);
    console.log('API Key prefix:', process.env.OPENAI_API_KEY?.substring(0, 5) + '...');
    
    if (!process.env.OPENAI_API_KEY) {
      console.log('❌ OPENAI_API_KEY is not set or is empty');
      return;
    }
    
    console.log('Attempting API call to OpenAI...');
    
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Hello, this is a test message. Please respond with 'OpenAI API is working correctly.'" }
      ],
      max_tokens: 20
    });
    
    const content = response.choices[0]?.message?.content || "";
    console.log('OpenAI Response:', content);
    console.log('✅ OpenAI API connection successful!');
  } catch (error) {
    console.error('❌ OpenAI API Error:', error);
    console.error('Error details:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Headers:', error.response.headers);
      console.error('Body:', error.response.data);
    }
  }
}

// Run the test
testOpenAIDirectly();