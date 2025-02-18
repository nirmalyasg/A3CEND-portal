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

// Update path handling function to ensure consistent casing and no double slashes
export function getCourseMaterialLocation(courseId: number, courseName: string): string {
  const sanitizedName = courseName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return `courses/course_${courseId}_${sanitizedName}`.toLowerCase();
}

// Update generateCourseResponse function with better error handling and response parsing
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
    console.log("[Bedrock] Found course content:", {
      courseId,
      contentCount: courseContent?.length,
      hasContent: !!courseContent?.length
    });

    if (!courseContent?.length) {
      console.error("[Bedrock] No course content found:", { courseId });
      throw new Error("No course content available");
    }

    let contextText = "";
    let validContentCount = 0;
    let contentErrors: Array<{title: string, error: string}> = [];

    // Debug log before processing content
    console.log("[Bedrock] Starting content processing with following items:", 
      courseContent.map(c => ({
        id: c.id,
        title: c.title,
        fileKey: c.fileKey,
        isActive: c.isActive
      }))
    );

    for (const content of courseContent) {
      try {
        if (!content.fileKey || !content.isActive) {
          console.log("[Bedrock] Skipping inactive or missing file key content:", content.title);
          continue;
        }

        // Normalize all paths to lowercase and clean slashes
        const fileKey = content.fileKey.toLowerCase().replace(/\/+/g, '/');
        const expectedPath = getCourseMaterialLocation(courseId, course.title);

        console.log("[Bedrock] Processing content item:", {
          id: content.id,
          title: content.title,
          fileKey,
          expectedPath,
          mimeType: content.metadata?.mimeType
        });

        if (fileKey.includes(expectedPath)) {
          try {
            const fileContent = await getFileContentFromS3(content.fileKey);
            if (fileContent && fileContent.trim()) {
              contextText += `\n\nDocument: ${content.title}\n${fileContent}`;
              validContentCount++;
              console.log("[Bedrock] Successfully processed content:", {
                title: content.title,
                contentLength: fileContent.length
              });
            } else {
              console.log("[Bedrock] Empty content received for:", content.title);
            }
          } catch (contentError) {
            contentErrors.push({
              title: content.title,
              error: contentError instanceof Error ? contentError.message : 'Unknown error'
            });
            console.error("[Bedrock] Failed to process content:", {
              title: content.title,
              error: contentError
            });
          }
        } else {
          console.log("[Bedrock] Path mismatch:", {
            fileKey,
            expectedPath,
            comparison: {
              normalizedFileKey: fileKey,
              normalizedExpectedPath: expectedPath,
              includes: fileKey.includes(expectedPath)
            }
          });
        }
      } catch (err) {
        contentErrors.push({
          title: content.title || 'Unknown',
          error: err instanceof Error ? err.message : 'Unknown error'
        });
      }
    }

    if (validContentCount === 0) {
      console.error("[Bedrock] No valid content processed:", {
        totalContent: courseContent.length,
        errors: contentErrors
      });
      throw new Error("No valid course content available for context");
    }

    const messages = [
      {
        role: "system",
        content: `You are an AI tutor assisting with the course "${course.title}". 
Use the following course materials to provide accurate and relevant responses:

${contextText}

${knowledgeBase.contextInstructions?.join('\n') || ''}`
      },
      {
        role: "user",
        content: userMessage
      }
    ];

    console.log("[Bedrock] Sending request to Bedrock:", {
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
    const responseBody = new TextDecoder().decode(response.body);

    try {
      const parsedResponse = JSON.stringify(JSON.parse(responseBody));
      const content = JSON.parse(parsedResponse).content?.[0]?.text || JSON.parse(parsedResponse).completion;

      if (!content) {
        console.error("[Bedrock] No response content found:", parsedResponse);
        throw new Error("No response generated from the model");
      }

      return content.trim();
    } catch (parseError) {
      console.error("[Bedrock] Failed to parse response:", {
        error: parseError,
        responseBody: responseBody.substring(0, 500)
      });
      throw new Error("Failed to parse Bedrock response");
    }

  } catch (error) {
    console.error("[Bedrock] Error generating response:", error);
    throw error;
  }
}