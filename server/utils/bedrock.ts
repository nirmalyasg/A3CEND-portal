import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { storage } from "../storage";
import { getFileContentFromS3 } from "./s3";

// Initialize Bedrock client with region from environment variables
const bedrockClient = new BedrockRuntimeClient({ 
  region: process.env.AWS_REGION || "us-east-1" 
});

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface KnowledgeBaseConfig {
  enabled: boolean;
  modelId: string;
  maxTokens?: number;
  temperature?: number;
  contextInstructions?: string[];
  knowledgeBaseId?: string;
}

export async function generateCourseResponse(courseId: number, userMessage: string): Promise<string> {
  try {
    console.log("[Bedrock] Generating response for course:", courseId);

    // Get course details including knowledge base settings
    const course = await storage.getCourse(courseId);
    if (!course) {
      throw new Error("Course not found");
    }

    // Parse knowledge base if it's a string
    const knowledgeBase = typeof course.knowledge_base === 'string' 
      ? JSON.parse(course.knowledge_base) 
      : course.knowledge_base;

    if (!knowledgeBase?.enabled) {
      throw new Error("Course knowledge base is not enabled");
    }

    // Get course content for context
    const courseContent = await storage.getCourseContent(courseId);
    if (!courseContent?.length) {
      console.error("[Bedrock] No course content found:", { courseId });
      throw new Error("No course content available");
    }

    // Construct the course folder name for S3 path
    const courseFolderName = `course_${course.id}_${course.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    const s3BasePath = `Courses/${courseFolderName}`;

    console.log("[Bedrock] Looking for content in S3 path:", s3BasePath);

    // Construct context from course content, filtering for files in the correct S3 path
    let contextText = "";
    for (const content of courseContent) {
      if (content.fileKey && content.fileKey.startsWith(s3BasePath)) {
        try {
          console.log("[Bedrock] Fetching content from S3:", content.fileKey);
          const fileContent = await getFileContentFromS3(content.fileKey);
          if (fileContent) {
            contextText += `\n\nDocument: ${content.title}\n${fileContent}`;
          }
        } catch (err) {
          console.warn("[Bedrock] Error fetching content:", content.fileKey, err);
        }
      } else {
        console.log("[Bedrock] Skipping content outside course folder:", content.fileKey);
      }
    }

    if (!contextText.trim()) {
      console.error("[Bedrock] No valid content found in course folder:", s3BasePath);
      throw new Error("No valid course content available for context");
    }

    console.log("[Bedrock] Using model settings:", knowledgeBase);

    // Construct the chat history
    const chatHistory = course.chatHistory?.messages || [];
    const recentMessages = chatHistory.slice(-5); // Get last 5 messages for context

    // Construct the prompt with knowledge base context
    const prompt = `
You are an AI tutor assisting with the course "${course.title}". 
Use the following course materials to provide accurate and relevant responses:

${contextText}

${knowledgeBase.contextInstructions?.join('\n') || ''}

Recent conversation:
${recentMessages.map(msg => `${msg.role}: ${msg.content}`).join('\n')}

User: ${userMessage}
Assistant:`;

    console.log("[Bedrock] Sending prompt to model:", { 
      modelId: knowledgeBase.modelId,
      knowledgeBaseId: knowledgeBase.knowledgeBaseId,
      promptLength: prompt.length
    });

    // Call Bedrock with knowledge base integration
    const command = new InvokeModelCommand({
      modelId: knowledgeBase.modelId,
      body: JSON.stringify({
        prompt,
        max_tokens: knowledgeBase.maxTokens || 1000,
        temperature: knowledgeBase.temperature || 0.7,
        stop_sequences: ["\n\nUser:", "\n\nHuman:"],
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