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

// Update path handling function to use correct capitalization
function getCourseMaterialLocation(courseId: number, courseName: string): string {
  // Ensure consistent path format with capital C in Courses
  const sanitizedName = courseName.toLowerCase().replace(/[^a-z0-9]/g, '_');
  const path = `s3://${BUCKET_NAME}/Courses/course_${courseId}_${sanitizedName}`;
  console.log("[Path Generation] Generated course path:", {
    courseId,
    courseName,
    sanitizedName,
    generatedPath: path,
    bucketName: BUCKET_NAME
  });
  return path;
}

// Test S3 content access
async function testS3ContentAccess(courseId: number): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    console.log("[Bedrock Test] Starting S3 content access test for course:", courseId);

    const course = await storage.getCourse(courseId);
    if (!course) {
      return {
        success: false,
        message: "Course not found"
      };
    }

    const courseContent = await storage.getCourseContent(courseId);
    console.log("[Bedrock Test] Found course content:", {
      courseId,
      contentCount: courseContent?.length,
      courseTitle: course.title
    });

    if (!courseContent?.length) {
      return {
        success: false,
        message: "No course content found"
      };
    }

    const expectedPath = getCourseMaterialLocation(courseId, course.title);
    console.log("[Bedrock Test] Testing with path:", {
      expectedPath,
      courseTitle: course.title
    });

    const results = [];
    for (const content of courseContent) {
      if (!content.fileKey || !content.isActive) {
        console.log("[Bedrock Test] Skipping inactive/missing content:", {
          contentId: content.id,
          hasFileKey: !!content.fileKey,
          isActive: content.isActive
        });
        continue;
      }

      // Preserve original case for S3 path comparison
      const normalizedFileKey = content.fileKey;
      try {
        console.log("[Bedrock Test] Attempting to read:", {
          title: content.title,
          originalPath: content.fileKey,
          normalizedPath: normalizedFileKey,
          expectedPrefix: expectedPath
        });

        const fileContent = await getFileContentFromS3(content.fileKey);
        results.push({
          title: content.title,
          success: !!fileContent,
          contentLength: fileContent?.length || 0,
          fileKey: content.fileKey,
          normalizedKey: normalizedFileKey
        });
      } catch (error) {
        console.error("[Bedrock Test] Error reading content:", {
          title: content.title,
          error: error instanceof Error ? error.message : "Unknown error",
          fileKey: content.fileKey
        });
        results.push({
          title: content.title,
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
          fileKey: content.fileKey,
          normalizedKey: normalizedFileKey
        });
      }
    }

    return {
      success: results.some(r => r.success),
      message: results.some(r => r.success) ? 
        "Successfully accessed some content" : 
        "Failed to access any content",
      details: {
        results,
        expectedPath,
        courseTitle: course.title
      }
    };
  } catch (error) {
    console.error("[Bedrock Test] Error testing S3 access:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred"
    };
  }
}

// Test Bedrock model
async function testBedrockModel(modelId: string): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    console.log("[Bedrock Test] Testing model:", modelId);

    const command = new InvokeModelCommand({
      modelId,
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        messages: [
          {
            role: "system",
            content: "You are a helpful AI assistant. Please respond with a simple 'Test successful' if you receive this message."
          },
          {
            role: "user",
            content: "Are you working?"
          }
        ],
        max_tokens: 100,
        temperature: 0.1,
      }),
      contentType: "application/json",
      accept: "application/json",
    });

    const response = await bedrockClient.send(command);
    const responseBody = new TextDecoder().decode(response.body);
    const parsedResponse = JSON.parse(responseBody);

    return {
      success: true,
      message: "Successfully tested Bedrock model",
      details: {
        response: parsedResponse,
        modelId
      }
    };
  } catch (error) {
    console.error("[Bedrock Test] Error testing model:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred"
    };
  }
}

// Function to test S3 content access and generateCourseResponse
async function testChatEndpoint(courseId: number): Promise<{
  success: boolean;
  message: string;
  details: any;
}> {
  try {
    // Test message for the course
    const testMessage = "Can you summarize what this course is about?";

    console.log("[Chat Test] Starting chat endpoint test for course:", courseId);

    // First test the course content access
    const s3Test = await testS3ContentAccess(courseId);
    console.log("[Chat Test] S3 access test results:", s3Test);

    if (!s3Test.success) {
      return {
        success: false,
        message: "Failed to access course content",
        details: s3Test
      };
    }

    // Try to generate a response
    try {
      const response = await generateCourseResponse(courseId, testMessage);
      return {
        success: true,
        message: "Successfully generated response",
        details: {
          s3Test,
          response
        }
      };
    } catch (error) {
      return {
        success: false,
        message: "Failed to generate response",
        details: {
          s3Test,
          error: error instanceof Error ? error.message : "Unknown error"
        }
      };
    }
  } catch (error) {
    console.error("[Chat Test] Test failed:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
      details: { error }
    };
  }
}

// Generate course response
async function generateCourseResponse(courseId: number, userMessage: string): Promise<string> {
  try {
    console.log("[Bedrock] Starting response generation for course:", {
      courseId,
      messageLength: userMessage.length
    });

    const course = await storage.getCourse(courseId);
    if (!course) {
      console.error("[Bedrock] Course not found:", courseId);
      throw new Error("Course not found");
    }

    console.log("[Bedrock] Found course:", {
      courseId,
      title: course.title,
      hasKnowledgeBase: !!course.knowledge_base
    });

    const knowledgeBase = typeof course.knowledge_base === 'string' 
      ? JSON.parse(course.knowledge_base) 
      : course.knowledge_base;

    if (!knowledgeBase?.enabled) {
      console.error("[Bedrock] Knowledge base not enabled for course:", courseId);
      throw new Error("Course knowledge base is not enabled");
    }

    const courseContent = await storage.getCourseContent(courseId);
    console.log("[Bedrock] Retrieved course content:", {
      courseId,
      contentCount: courseContent?.length,
      hasContent: !!courseContent?.length,
      contentItems: courseContent?.map(c => ({
        id: c.id,
        title: c.title,
        fileKey: c.fileKey,
        isActive: c.isActive
      }))
    });

    if (!courseContent?.length) {
      console.error("[Bedrock] No course content found:", { courseId });
      throw new Error("No course content available");
    }

    let contextText = "";
    let validContentCount = 0;
    let contentErrors: Array<{title: string, error: string}> = [];

    const expectedPath = getCourseMaterialLocation(courseId, course.title);
    console.log("[Bedrock] Expected content path:", {
      expectedPath,
      courseId,
      courseTitle: course.title
    });

    for (const content of courseContent) {
      try {
        if (!content.fileKey || !content.isActive) {
          console.log("[Bedrock] Skipping inactive/missing file key content:", {
            id: content.id,
            title: content.title,
            hasFileKey: !!content.fileKey,
            isActive: content.isActive
          });
          continue;
        }

        // Keep original casing for S3 path comparison
        const fileKey = content.fileKey;

        console.log("[Bedrock] Processing content item:", {
          id: content.id,
          title: content.title,
          fileKey,
          expectedPath
        });

        try {
          console.log("[Bedrock] Attempting to get content from S3:", fileKey);
          const fileContent = await getFileContentFromS3(fileKey);

          if (fileContent && fileContent.trim()) {
            contextText += `\n\nDocument: ${content.title}\n${fileContent}`;
            validContentCount++;
            console.log("[Bedrock] Successfully processed content:", {
              title: content.title,
              contentLength: fileContent.length,
              validContentCount
            });
          } else {
            console.error("[Bedrock] Empty content received:", {
              title: content.title,
              fileKey
            });
          }
        } catch (contentError) {
          contentErrors.push({
            title: content.title,
            error: contentError instanceof Error ? contentError.message : 'Unknown error'
          });
          console.error("[Bedrock] Failed to process content:", {
            title: content.title,
            error: contentError,
            fileKey
          });
        }
      } catch (err) {
        contentErrors.push({
          title: content.title || 'Unknown',
          error: err instanceof Error ? err.message : 'Unknown error'
        });
      }
    }

    console.log("[Bedrock] Content processing summary:", {
      validContentCount,
      totalContentLength: contextText.length,
      errorCount: contentErrors.length,
      errors: contentErrors
    });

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

    console.log("[Bedrock] Preparing Bedrock request:", {
      modelId: knowledgeBase.modelId,
      messagesCount: messages.length,
      contextLength: contextText.length,
      maxTokens: knowledgeBase.maxTokens || 1000,
      temperature: knowledgeBase.temperature || 0.7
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
      const parsedResponse = JSON.parse(responseBody);
      console.log("[Bedrock] Raw response:", {
        responseBody: responseBody.substring(0, 500)
      });

      const content = parsedResponse.content?.[0]?.text || parsedResponse.completion;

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

// Export functions
export {
  generateCourseResponse,
  testS3ContentAccess,
  testBedrockModel,
  testChatEndpoint
};