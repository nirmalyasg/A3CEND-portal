import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { storage } from "../storage";

const bedrockClient = new BedrockRuntimeClient({ region: "us-east-1" });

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

    // Construct the prompt
    const prompt = `
${course.knowledge_base.contextInstructions?.join('\n') || ''}

Course Title: ${course.title}
Course Description: ${course.description}

Recent conversation:
${recentMessages.map(msg => `${msg.role}: ${msg.content}`).join('\n')}

User: ${userMessage}
Assistant:`;

    console.log("[Bedrock] Sending prompt to model:", { modelId: course.knowledge_base.modelId });

    // Call Bedrock
    const command = new InvokeModelCommand({
      modelId: course.knowledge_base.modelId || "anthropic.claude-v2",
      body: JSON.stringify({
        prompt,
        max_tokens: course.knowledge_base.maxTokens || 1000,
        temperature: course.knowledge_base.temperature || 0.7,
        stop_sequences: ["\n\nUser:", "\n\nHuman:"]
      }),
      contentType: "application/json",
      accept: "application/json",
    });

    const response = await bedrockClient.send(command);
    const responseData = JSON.parse(new TextDecoder().decode(response.body));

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
  } catch (error) {
    console.error("[Bedrock] Error generating response:", error);
    throw error;
  }
}