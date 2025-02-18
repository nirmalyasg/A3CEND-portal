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

// Get the S3 bucket name from environment
const BUCKET_NAME = process.env.S3_BUCKET_NAME?.split('/')[0] || 'a3cend-kb';

export function getCourseMaterialLocation(courseId: number, courseName: string): string {
  const sanitizedName = courseName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return `s3://${BUCKET_NAME}/Courses/course_${courseId}_${sanitizedName}`;
}

export async function generateCourseResponse(courseId: number, userMessage: string): Promise<string> {
  try {
    console.log("[Bedrock] Generating response for course:", courseId);

    const course = await storage.getCourse(courseId);
    if (!course) {
      throw new Error("Course not found");
    }

    const knowledgeBase = typeof course.knowledge_base === 'string' 
      ? JSON.parse(course.knowledge_base) 
      : course.knowledge_base;

    if (!knowledgeBase?.enabled) {
      throw new Error("Course knowledge base is not enabled");
    }

    const courseContent = await storage.getCourseContent(courseId);
    if (!courseContent?.length) {
      console.error("[Bedrock] No course content found:", { courseId });
      throw new Error("No course content available");
    }

    const s3BasePath = `Courses/course_${courseId}_${course.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    console.log("[Bedrock] Looking for content in S3 path:", s3BasePath);

    let contextText = "";
    let validContentCount = 0;

    for (const content of courseContent) {
      try {
        if (!content.fileKey) {
          console.log("[Bedrock] No fileKey for content:", content);
          continue;
        }

        const fileKey = content.fileKey.toLowerCase();
        const expectedPath = s3BasePath.toLowerCase();

        console.log("[Bedrock] Comparing paths:", {
          fileKey,
          expectedPath,
          startsWith: fileKey.startsWith(expectedPath.toLowerCase())
        });

        if (fileKey.startsWith(expectedPath.toLowerCase())) {
          if (content.metadata?.mimeType?.toLowerCase().includes('pdf')) {
            console.log("[Bedrock] Skipping PDF content:", content.fileKey);
            continue;
          }

          const fileContent = await getFileContentFromS3(content.fileKey);
          if (fileContent) {
            contextText += `\n\nDocument: ${content.title}\n${fileContent}`;
            validContentCount++;
          }
        }
      } catch (err) {
        console.warn("[Bedrock] Error processing content:", {
          fileKey: content.fileKey,
          error: err instanceof Error ? err.message : 'Unknown error'
        });
      }
    }

    if (validContentCount === 0) {
      throw new Error("No valid course content available for context");
    }

    const chatHistory = course.chatHistory?.messages || [];
    const recentMessages = chatHistory.slice(-5);

    const messages = [
      {
        role: "system",
        content: `You are an AI tutor assisting with the course "${course.title}". 
Use the following course materials to provide accurate and relevant responses:

${contextText}

${knowledgeBase.contextInstructions?.join('\n') || ''}

Recent conversation:
${recentMessages.map(msg => `${msg.role}: ${msg.content}`).join('\n')}`
      },
      {
        role: "user",
        content: userMessage
      }
    ];

    console.log("[Bedrock] Sending request to Claude:", {
      modelId: knowledgeBase.modelId,
      messagesCount: messages.length,
      contextLength: contextText.length
    });

    const command = new InvokeModelCommand({
      modelId: knowledgeBase.modelId,
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        messages,
        max_tokens: knowledgeBase.maxTokens || 1000,
        temperature: knowledgeBase.temperature || 0.7,
      }),
      contentType: "application/json",
      accept: "application/json",
    });

    const response = await bedrockClient.send(command);
    const responseText = new TextDecoder().decode(response.body);

    console.log("[Bedrock] Raw response:", responseText);

    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch (error) {
      console.error("[Bedrock] Failed to parse response:", {
        error,
        responseText: responseText.substring(0, 500)
      });
      throw new Error("Failed to parse Bedrock response");
    }

    const completion = responseData.content?.[0]?.text;
    if (!completion) {
      console.error("[Bedrock] No response content found:", responseData);
      throw new Error("No response generated from the model");
    }

    const updatedHistory = {
      messages: [
        ...chatHistory,
        { role: 'user' as const, content: userMessage, timestamp: new Date().toISOString() },
        { role: 'assistant' as const, content: completion.trim(), timestamp: new Date().toISOString() }
      ]
    };

    await storage.updateCourseChatHistory(courseId, updatedHistory);

    return completion.trim();
  } catch (error) {
    console.error("[Bedrock] Error generating response:", error);
    throw error;
  }
}