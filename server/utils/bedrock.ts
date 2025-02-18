import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { storage } from "../storage";
import { getFileContentFromS3 } from "./s3";

// Initialize Bedrock client with region from environment variables
const bedrockClient = new BedrockRuntimeClient({ 
  region: process.env.AWS_REGION || "us-east-1",
  logger: console
});

// Get the S3 bucket name from environment
const BUCKET_NAME = process.env.S3_BUCKET_NAME?.split('/')[0] || 'a3cend-kb';

// Core function to generate course response using Bedrock
async function generateCourseResponse(courseId: number, userMessage: string): Promise<string> {
  try {
    // Get course and validate
    const course = await storage.getCourse(courseId);
    if (!course) {
      throw new Error("Course not found");
    }

    // Parse knowledge base configuration
    const knowledgeBase = typeof course.knowledge_base === 'string' 
      ? JSON.parse(course.knowledge_base) 
      : course.knowledge_base;

    if (!knowledgeBase?.enabled) {
      throw new Error("Course knowledge base is not enabled");
    }

    // Get course content
    const courseContent = await storage.getCourseContent(courseId);
    if (!courseContent?.length) {
      throw new Error("No course content available");
    }

    // Process content and prepare embeddings
    const validContent = await Promise.all(
      courseContent
        .filter(content => content.fileKey && content.isActive)
        .map(async (content) => {
          try {
            if (!content.fileKey) return null; // Extra safety check
            const cleanFileKey = content.fileKey.replace(/\/+/g, '/');
            const fileContent = await getFileContentFromS3(cleanFileKey);

            if (!fileContent?.trim()) {
              console.warn(`Empty content for ${cleanFileKey}`);
              return null;
            }

            return {
              id: content.id,
              title: content.title || 'Untitled',
              content: fileContent.trim(),
              fileKey: cleanFileKey
            };
          } catch (error) {
            console.error(`Error processing content ${content.id}:`, error);
            return null;
          }
        })
    );

    // Filter out null results and validate
    const processedContent = validContent.filter((doc): doc is NonNullable<typeof doc> => doc !== null);
    if (!processedContent.length) {
      throw new Error("No valid course content available for context");
    }

    // Prepare the request payload
    const payload = {
      inputText: userMessage,
      knowledgeBase: {
        id: knowledgeBase.knowledgeBaseId || `course-${courseId}`,
        documents: processedContent.map(doc => ({
          id: doc.fileKey,
          content: doc.content,
          metadata: {
            title: doc.title,
            courseId: courseId
          }
        }))
      },
      parameters: {
        maxTokens: knowledgeBase.maxTokens || 1000,
        temperature: knowledgeBase.temperature || 0.7,
        topP: 0.9,
        instructions: knowledgeBase.contextInstructions || []
      }
    };

    // Make the API call
    const command = new InvokeModelCommand({
      modelId: "amazon.titan-embed-text-v1", // Text2Text Embeddings v2 model
      body: JSON.stringify(payload),
      contentType: "application/json",
      accept: "application/json",
    });

    const response = await bedrockClient.send(command);
    const responseBody = new TextDecoder().decode(response.body);
    const result = JSON.parse(responseBody);

    return result.results?.[0]?.text || "No response generated from the model";

  } catch (error) {
    console.error("[Bedrock] Error generating response:", error);
    throw error;
  }
}

// Test function to verify Bedrock model access
async function testBedrockModel(): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    const testPayload = {
      inputText: "Test connection",
      parameters: {
        maxTokens: 100,
        temperature: 0.1
      }
    };

    const command = new InvokeModelCommand({
      modelId: "amazon.titan-embed-text-v1",
      body: JSON.stringify(testPayload),
      contentType: "application/json",
      accept: "application/json",
    });

    const response = await bedrockClient.send(command);
    const responseBody = new TextDecoder().decode(response.body);

    return {
      success: true,
      message: "Successfully tested Bedrock model",
      details: {
        response: JSON.parse(responseBody),
        modelId: "amazon.titan-embed-text-v1"
      }
    };
  } catch (error) {
    console.error("[Bedrock] Test error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred"
    };
  }
}

// Function to test the chat endpoint functionality
async function testChatEndpoint(courseId: number): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    // First test the course existence
    const course = await storage.getCourse(courseId);
    if (!course) {
      return {
        success: false,
        message: "Course not found",
        details: { courseId }
      };
    }

    // Then test model connection
    const modelTest = await testBedrockModel();
    if (!modelTest.success) {
      return {
        success: false,
        message: "Failed to connect to Bedrock model",
        details: modelTest
      };
    }

    // Finally test the chat functionality
    const testMessage = "Can you summarize what this course is about?";
    const response = await generateCourseResponse(courseId, testMessage);

    return {
      success: true,
      message: "Successfully tested chat functionality",
      details: {
        modelTest,
        response,
        course: {
          id: course.id,
          title: course.title
        }
      }
    };

  } catch (error) {
    console.error("[Chat Test] Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
      details: { error }
    };
  }
}

export {
  generateCourseResponse,
  testBedrockModel,
  testChatEndpoint
};