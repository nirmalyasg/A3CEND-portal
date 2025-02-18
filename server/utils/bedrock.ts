import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { storage } from "../storage";

const bedrockClient = new BedrockRuntimeClient({ 
  region: "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
  }
});

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export async function generateCourseResponse(courseId: number, userMessage: string): Promise<string> {
  try {
    console.log("[Bedrock] Generating response for course:", courseId);

    // Get course details including knowledge base settings
    const course = await storage.getCourse(courseId);
    if (!course || !course.knowledge_base?.enabled) {
      console.error("[Bedrock] Course knowledge base not enabled:", { courseId, course });
      throw new Error("Course knowledge base is not enabled");
    }

    console.log("[Bedrock] Using model settings:", course.knowledge_base);

    // Construct the chat history
    const chatHistory = course.chatHistory?.messages || [];
    const recentMessages = chatHistory.slice(-5); // Get last 5 messages for context

    // Construct the prompt with additional context and clear instructions
    const prompt = `
You are a helpful course assistant with access to the course materials stored in S3 at s3://a3cend-kb/courses/course_${courseId}.
Your role is to help students understand the course content and answer their questions based on the available materials.

Instructions:
${course.knowledge_base.contextInstructions?.join('\n') || 'Help students understand the course materials and answer their questions accurately.'}

Course Context:
Title: ${course.title}
Description: ${course.description || 'No description available'}
Format: ${course.format}
Difficulty Level: ${course.difficulty}

Recent conversation:
${recentMessages.map(msg => `${msg.role === 'user' ? 'Student' : 'Assistant'}: ${msg.content}`).join('\n')}

Student: ${userMessage}
Assistant:`;

    console.log("[Bedrock] Sending prompt to model:", { 
      modelId: course.knowledge_base.modelId,
      maxTokens: course.knowledge_base.maxTokens,
      temperature: course.knowledge_base.temperature 
    });

    // Call Bedrock with improved error handling
    const command = new InvokeModelCommand({
      modelId: course.knowledge_base.modelId || "anthropic.claude-v2",
      body: JSON.stringify({
        prompt,
        max_tokens: Math.min(4096, Math.max(1, course.knowledge_base.maxTokens || 1000)),
        temperature: Math.min(1, Math.max(0, course.knowledge_base.temperature || 0.7)),
        stop_sequences: ["\n\nStudent:", "\n\nHuman:", "\n\nUser:"],
        top_p: 0.9,
        top_k: 250,
        anthropic_version: "bedrock-2023-05-31"
      }),
      contentType: "application/json",
      accept: "application/json",
    });

    const response = await bedrockClient.send(command);
    if (!response || !response.body) {
      throw new Error("Empty response from Bedrock");
    }

    const responseData = JSON.parse(new TextDecoder().decode(response.body));
    console.log("[Bedrock] Raw response:", responseData);

    // Extract the completion text from the response
    const completion = responseData.completion || responseData.generated_text;

    if (!completion) {
      console.error("[Bedrock] No response generated:", responseData);
      throw new Error("No response generated from the model");
    }

    console.log("[Bedrock] Successfully generated response");

    // Update chat history
    const updatedHistory = {
      messages: [
        ...chatHistory,
        { role: 'user' as const, content: userMessage, timestamp: new Date().toISOString() },
        { role: 'assistant' as const, content: completion.trim(), timestamp: new Date().toISOString() }
      ]
    };

    // Store updated chat history
    await storage.updateCourseChatHistory(courseId, updatedHistory);

    return completion.trim();
  } catch (error: any) {
    console.error("[Bedrock] Error generating response:", error);
    throw new Error(`Failed to generate response: ${error.message}`);
  }
}