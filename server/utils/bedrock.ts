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

// Type definition for knowledge base configuration
type KnowledgeBaseConfig = {
  enabled: boolean;
  modelId: string;
  maxTokens: number;
  temperature: number;
  contextInstructions: string[];
  knowledgeBaseId?: string;
  lastUpdated?: string;
  s3Config: {
    bucketName: string;
    coursePrefix: string;
    fileTypes: string[];
  };
};

// Create or update a knowledge base for a course
async function createKnowledgeBase(courseId: number, config: KnowledgeBaseConfig) {
  try {
    // Get course and validate
    const course = await storage.getCourse(courseId);
    if (!course) {
      throw new Error("Course not found");
    }

    // Get course content for the knowledge base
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
            if (!content.fileKey) return null;
            const cleanFileKey = content.fileKey.replace(/\/+/g, '/');
            const fileContent = await getFileContentFromS3(cleanFileKey);

            if (!fileContent?.trim()) {
              console.warn(`Empty content for ${cleanFileKey}`);
              return null;
            }

            // Create embeddings for the content using Titan Embeddings model
            const embeddingCommand = new InvokeModelCommand({
              modelId: "amazon.titan-embed-text-v1",
              body: JSON.stringify({
                inputText: fileContent.trim(),
              }),
              contentType: "application/json",
              accept: "application/json",
            });

            const embeddingResponse = await bedrockClient.send(embeddingCommand);
            const embeddingResult = JSON.parse(new TextDecoder().decode(embeddingResponse.body));

            return {
              id: content.id,
              title: content.title || 'Untitled',
              content: fileContent.trim(),
              fileKey: cleanFileKey,
              embedding: embeddingResult.embedding,
              metadata: {
                courseId: courseId,
                title: content.title,
                category: content.category,
                contentType: content.contentType,
                isRequired: content.isRequired
              }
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
      throw new Error("No valid course content available for knowledge base");
    }

    // Create knowledge base configuration
    const knowledgeBaseConfig = {
      id: `course-${courseId}-kb`,
      name: `Course ${courseId} Knowledge Base`,
      description: `Knowledge base for course: ${course.title}`,
      roleArn: process.env.AWS_ROLE_ARN, // IAM role with necessary permissions
      dataSource: {
        type: "s3",
        configuration: {
          bucketName: config.s3Config.bucketName,
          prefix: config.s3Config.coursePrefix,
          fileTypes: config.s3Config.fileTypes
        }
      },
      vectorStorage: {
        dimensions: 1536, // Titan model embedding dimensions
        documents: processedContent.map(doc => ({
          id: doc.fileKey,
          content: doc.content,
          embedding: doc.embedding,
          metadata: doc.metadata
        }))
      },
      modelConfiguration: {
        modelId: config.modelId,
        parameters: {
          maxTokens: config.maxTokens,
          temperature: config.temperature,
          instructions: config.contextInstructions
        }
      }
    };

    // Store the knowledge base configuration in the course
    await storage.updateCourse(courseId, {
      knowledge_base: {
        ...config,
        knowledgeBaseId: knowledgeBaseConfig.id,
        lastUpdated: new Date().toISOString()
      }
    });

    console.log(`Successfully created/updated knowledge base for course ${courseId}`);
    return { success: true, knowledgeBaseId: knowledgeBaseConfig.id };

  } catch (error) {
    console.error("[Bedrock] Error creating knowledge base:", error);
    throw error;
  }
}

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

    // Get relevant content from the knowledge base
    const contentQuery = new InvokeModelCommand({
      modelId: knowledgeBase.modelId || "anthropic.claude-v2",
      body: JSON.stringify({
        knowledgeBaseId: knowledgeBase.knowledgeBaseId,
        query: userMessage,
        configuration: {
          maxTokens: knowledgeBase.maxTokens || 1000,
          temperature: knowledgeBase.temperature || 0.7,
          instructions: knowledgeBase.contextInstructions || []
        }
      }),
      contentType: "application/json",
      accept: "application/json",
    });

    const response = await bedrockClient.send(contentQuery);
    const responseBody = new TextDecoder().decode(response.body);
    const result = JSON.parse(responseBody);

    return result.answer || "No response generated from the model";

  } catch (error) {
    console.error("[Bedrock] Error generating response:", error);
    throw error;
  }
}

// Test function to verify Bedrock knowledge base setup
async function testKnowledgeBase(courseId: number): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    const course = await storage.getCourse(courseId);
    if (!course) {
      return {
        success: false,
        message: "Course not found",
        details: { courseId }
      };
    }

    // Test model access and embedding generation
    const testEmbed = new InvokeModelCommand({
      modelId: "amazon.titan-embed-text-v1",
      body: JSON.stringify({
        inputText: "Test embedding generation",
      }),
      contentType: "application/json",
      accept: "application/json",
    });

    await bedrockClient.send(testEmbed);

    // Test knowledge base configuration
    const knowledgeBase = course.knowledge_base;
    if (!knowledgeBase?.enabled) {
      return {
        success: false,
        message: "Knowledge base is not enabled for this course",
        details: { courseId, knowledgeBase }
      };
    }

    // Test chat functionality
    const testResponse = await generateCourseResponse(courseId, "What is this course about?");

    return {
      success: true,
      message: "Successfully tested knowledge base setup",
      details: {
        knowledgeBaseId: knowledgeBase.knowledgeBaseId,
        modelId: knowledgeBase.modelId,
        testResponse
      }
    };

  } catch (error) {
    console.error("[Knowledge Base Test] Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
      details: { error }
    };
  }
}

export {
  createKnowledgeBase,
  generateCourseResponse,
  testKnowledgeBase
};