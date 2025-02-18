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

    // Use the exact same path format as the upload function
    const s3BasePath = `courses/course_${courseId}`;
    console.log("[Bedrock] Looking for content in S3 path:", s3BasePath);

    // Construct context from course content
    let contextText = "";
    let validContentCount = 0;

    for (const content of courseContent) {
      const fileKey = content.fileKey?.toLowerCase();
      const expectedPath = s3BasePath.toLowerCase();

      console.log("[Bedrock] Checking content path:", {
        fileKey,
        expectedPath,
        matches: fileKey?.startsWith(expectedPath)
      });

      if (fileKey?.startsWith(expectedPath)) {
        try {
          console.log("[Bedrock] Processing content:", {
            title: content.title,
            fileKey: content.fileKey,
            contentType: content.metadata?.mimeType
          });

          // Skip PDF files or other binary content
          if (content.metadata?.mimeType?.toLowerCase().includes('pdf')) {
            console.log("[Bedrock] Skipping PDF content:", content.fileKey);
            continue;
          }

          const fileContent = await getFileContentFromS3(content.fileKey);
          if (fileContent) {
            contextText += `\n\nDocument: ${content.title}\n${fileContent}`;
            validContentCount++;
          }
        } catch (err) {
          console.warn("[Bedrock] Error processing content:", {
            fileKey: content.fileKey,
            error: err instanceof Error ? err.message : 'Unknown error'
          });
        }
      } else {
        console.log("[Bedrock] Skipping content outside course folder:", {
          fileKey,
          expectedPath
        });
      }
    }

    if (validContentCount === 0) {
      console.error("[Bedrock] No valid content found in course folder:", {
        s3BasePath,
        totalContent: courseContent.length,
        processedContent: validContentCount
      });
      throw new Error("No valid course content available for context");
    }

    console.log("[Bedrock] Content processing summary:", {
      totalContent: courseContent.length,
      validContent: validContentCount,
      contextLength: contextText.length
    });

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
      promptLength: prompt.length,
      chatHistoryLength: recentMessages.length
    });

    // Call Bedrock with knowledge base integration
    const command = new InvokeModelCommand({
      modelId: knowledgeBase.modelId,
      body: JSON.stringify({
        prompt: prompt,
        max_tokens_to_sample: knowledgeBase.maxTokens || 1000,
        temperature: knowledgeBase.temperature || 0.7,
        stop_sequences: ["\n\nHuman:", "\n\nAssistant:"],
        anthropic_version: "bedrock-2023-05-31"
      }),
      contentType: "application/json",
      accept: "application/json",
    });

    console.log("[Bedrock] Sending command:", {
      modelId: knowledgeBase.modelId,
      temperature: knowledgeBase.temperature || 0.7,
      maxTokens: knowledgeBase.maxTokens || 1000
    });

    const response = await bedrockClient.send(command);
    const rawResponse = new TextDecoder().decode(response.body);

    console.log("[Bedrock] Raw response:", rawResponse);

    if (rawResponse.trim().toLowerCase().startsWith('<!doctype')) {
      console.error("[Bedrock] Received HTML response instead of JSON:", rawResponse.substring(0, 200));
      throw new Error("Received HTML response from Bedrock instead of JSON");
    }

    let responseData;
    try {
      responseData = JSON.parse(rawResponse);
    } catch (error) {
      console.error("[Bedrock] Failed to parse response:", {
        error,
        rawResponse: rawResponse.substring(0, 500)
      });
      throw new Error("Failed to parse Bedrock response");
    }

    // Handle Claude v2 specific response format
    let completion;
    if (responseData.completion) {
      completion = responseData.completion;
    } else if (responseData.choices && responseData.choices[0]) {
      completion = responseData.choices[0].text || responseData.choices[0].message;
    } else if (responseData.content) {
      completion = responseData.content[0].text;
    } else {
      console.error("[Bedrock] Unexpected response format:", responseData);
      throw new Error("Unexpected response format from Bedrock");
    }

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

    await storage.updateCourseChatHistory(courseId, updatedHistory);

    return completion.trim();
  } catch (error) {
    console.error("[Bedrock] Error generating response:", error);
    throw error;
  }
}