import OpenAI from "openai";

// Create OpenAI client with API key from environment variables
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Check if OpenAI API key is configured
export function isOpenAIConfigured(): boolean {
  return !!process.env.OPENAI_API_KEY;
}

// Verify access to the OpenAI API
export async function testOpenAIAccess(): Promise<{ success: boolean; message: string }> {
  try {
    if (!isOpenAIConfigured()) {
      return {
        success: false,
        message: "OpenAI API key is not configured. Please set the OPENAI_API_KEY environment variable."
      };
    }

    // Test with a minimal API call
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Hello, this is a test message. Please respond with 'OpenAI API is working correctly.'" }
      ],
      max_tokens: 20
    });

    const content = response.choices[0]?.message?.content || "";
    
    return {
      success: true,
      message: `OpenAI API connection successful. Response: ${content}`
    };
  } catch (error) {
    console.error("OpenAI API test failed:", error);
    return {
      success: false,
      message: `Failed to connect to OpenAI API: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}