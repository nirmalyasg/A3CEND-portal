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

// Update path handling function
export function getCourseMaterialLocation(courseId: number, courseName: string): string {
  const sanitizedName = courseName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return `s3://${BUCKET_NAME}/courses/course_${courseId}_${sanitizedName}`;
}

// Update generateCourseResponse function with better path handling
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

    const s3BasePath = `courses/course_${courseId}_${course.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    console.log("[Bedrock] Looking for content in S3 path:", s3BasePath);

    let contextText = "";
    let validContentCount = 0;
    let contentErrors = [];

    for (const content of courseContent) {
      try {
        if (!content.fileKey) {
          console.log("[Bedrock] No fileKey for content:", content);
          continue;
        }

        // Remove any double slashes and normalize path
        const fileKey = content.fileKey.replace(/\/+/g, '/');
        const expectedPath = s3BasePath;

        console.log("[Bedrock] Processing content:", {
          id: content.id,
          title: content.title,
          fileKey,
          expectedPath,
          mimeType: content.metadata?.mimeType,
          matchesPath: fileKey.toLowerCase().startsWith(expectedPath.toLowerCase())
        });

        if (fileKey.toLowerCase().startsWith(expectedPath.toLowerCase())) {
          try {
            const fileContent = await getFileContentFromS3(content.fileKey);
            if (fileContent && fileContent.trim()) {
              contextText += `\n\nDocument: ${content.title}\n${fileContent}`;
              validContentCount++;
              console.log("[Bedrock] Successfully added content:", {
                title: content.title,
                contentLength: fileContent.length
              });
            } else {
              contentErrors.push({
                title: content.title,
                error: 'Empty content received'
              });
              console.log("[Bedrock] Empty content received from:", content.fileKey);
            }
          } catch (contentError) {
            contentErrors.push({
              title: content.title,
              error: contentError instanceof Error ? contentError.message : 'Unknown error'
            });
            console.error("[Bedrock] Failed to process content:", content.title, contentError);
          }
        } else {
          console.log("[Bedrock] File path doesn't match expected path:", {
            fileKey,
            expectedPath
          });
        }
      } catch (err) {
        contentErrors.push({
          title: content.title || 'Unknown',
          error: err instanceof Error ? err.message : 'Unknown error'
        });
        console.warn("[Bedrock] Error processing content item:", {
          fileKey: content.fileKey,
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

    console.log("[Bedrock] Content processing complete:", {
      validContentCount,
      totalContentLength: contextText.length,
      errorCount: contentErrors.length
    });

    const messages = [
      {
        role: "system",
        content: `You are an AI tutor assisting with the course "${course.title}". 
Use the following course materials to provide accurate and relevant responses:

${contextText}

${knowledgeBase.contextInstructions?.join('\n') || ''}
`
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

    console.log("[Bedrock] Received response");

    let responseData;
    try {
      responseData = JSON.stringify(responseText);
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

    return completion.trim();
  } catch (error) {
    console.error("[Bedrock] Error generating response:", error);
    throw error;
  }
}