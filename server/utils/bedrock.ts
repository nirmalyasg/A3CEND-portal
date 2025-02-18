import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { storage } from "../storage";
import { getFileContentFromS3 } from "./s3";

// Initialize Bedrock client with region from environment variables
const bedrockClient = new BedrockRuntimeClient({ 
  region: process.env.AWS_REGION || "us-east-1",
  logger: console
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

// Generate course response using Bedrock
async function generateCourseResponse(courseId: number, userMessage: string): Promise<string> {
  try {
    console.log("[Bedrock] Starting response generation for course:", {
      courseId,
      messageLength: userMessage.length
    });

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

    // Use the correct model ID based on the AWS console configuration
    const modelId = "amazon.titan-embed-text-v1"; // Text2Text Embeddings v2 model
    console.log("[Bedrock] Using model:", modelId);

    const courseContent = await storage.getCourseContent(courseId);
    if (!courseContent?.length) {
      throw new Error("No course content available");
    }

    let validContentCount = 0;

    // First, generate embeddings for all content
    const contentEmbeddings = await Promise.all(
      courseContent
        .filter(content => content.fileKey && content.isActive)
        .map(async (content) => {
          try {
            const cleanFileKey = content.fileKey.replace(/\/+/g, '/');
            console.log("[Bedrock] Processing content:", {
              title: content.title,
              fileKey: cleanFileKey
            });

            const fileContent = await getFileContentFromS3(cleanFileKey);
            if (fileContent && fileContent.trim()) {
              validContentCount++;
              return {
                title: content.title,
                content: fileContent.trim(),
                fileKey: cleanFileKey
              };
            }
          } catch (error) {
            console.error("[Bedrock] Content processing error:", {
              title: content.title,
              error: error instanceof Error ? error.message : "Unknown error"
            });
          }
          return null;
        })
    );

    const validContent = contentEmbeddings.filter(c => c !== null);

    if (validContentCount === 0) {
      throw new Error("No valid course content available for context");
    }

    // Create the context based on the knowledge base format
    const prompt = {
      inputText: userMessage,
      knowledgeBase: {
        id: knowledgeBase.knowledgeBaseId || "default",
        documents: validContent.map(c => ({
          id: c.fileKey,
          content: c.content,
          metadata: {
            title: c.title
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

    console.log("[Bedrock] Sending request:", {
      modelId,
      promptLength: JSON.stringify(prompt).length,
      documentCount: validContent.length
    });

    const command = new InvokeModelCommand({
      modelId,
      body: JSON.stringify(prompt),
      contentType: "application/json",
      accept: "application/json",
    });

    const response = await bedrockClient.send(command);
    const responseBody = new TextDecoder().decode(response.body);
    const parsedResponse = JSON.parse(responseBody);

    console.log("[Bedrock] Response received:", {
      responseLength: responseBody.length,
      hasResponse: !!parsedResponse.results
    });

    return parsedResponse.results?.[0]?.text || "No response generated from the model";

  } catch (error) {
    console.error("[Bedrock] Error:", error);
    throw error;
  }
}

// Test Bedrock model access
async function testBedrockModel(modelId: string = "amazon.titan-embed-text-v1"): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    const testPrompt = {
      inputText: "Test connection",
      parameters: {
        maxTokens: 100,
        temperature: 0.1
      }
    };

    const command = new InvokeModelCommand({
      modelId,
      body: JSON.stringify(testPrompt),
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
        modelId
      }
    };
  } catch (error) {
    console.error("[Bedrock Test] Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred"
    };
  }
}

// Test chat endpoint functionality
async function testChatEndpoint(courseId: number): Promise<{
  success: boolean;
  message: string;
  details: any;
}> {
  try {
    const testMessage = "Can you summarize what this course is about?";
    console.log("[Chat Test] Testing course:", courseId);

    const course = await storage.getCourse(courseId);
    if (!course) {
      return {
        success: false,
        message: "Course not found",
        details: { courseId }
      };
    }

    // Test the model first
    const modelTest = await testBedrockModel();
    if (!modelTest.success) {
      return {
        success: false,
        message: "Failed to connect to Bedrock model",
        details: modelTest
      };
    }

    // Try to generate a response
    const response = await generateCourseResponse(courseId, testMessage);
    return {
      success: true,
      message: "Successfully generated response",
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