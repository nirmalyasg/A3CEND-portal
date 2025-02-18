import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { BedrockClient } from "@aws-sdk/client-bedrock";
import { 
  BedrockAgentClient, 
  CreateKnowledgeBaseCommand, 
  DeleteKnowledgeBaseCommand, 
  ListKnowledgeBasesCommand, 
  KnowledgeBaseType,
  KnowledgeBaseStorageType
} from "@aws-sdk/client-bedrock-agent";
import { storage } from "../storage";
import { getFileContentFromS3 } from "./s3";
import { BUCKET_NAME, AWS_REGION, BEDROCK_MODELS, AWS_ROLE_ARN } from "../config";

// Initialize Bedrock clients with credentials configuration
const bedrockClient = new BedrockClient({ 
  region: AWS_REGION,
  logger: console,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
  }
});

const agentClient = new BedrockAgentClient({
  region: AWS_REGION,
  logger: console,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
  }
});

const runtimeClient = new BedrockRuntimeClient({ 
  region: AWS_REGION,
  logger: console,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
  }
});

// Type definition for knowledge base configuration
type KnowledgeBaseConfig = {
  name: string;
  description?: string;
  vectorStore: {
    type: "vector";
    dimensions: number;
  };
  dataSource: {
    type: "s3";
    config: {
      bucketName: string;
      prefix: string;
      fileTypes: string[];
    };
  };
  embeddingModel: {
    modelId: string;
    maxTokens: number;
    chunkSize: number;
    overlapSize: number;
  };
};

// Create a knowledge base for a course
async function createKnowledgeBase(courseId: number, config: KnowledgeBaseConfig) {
  try {
    console.log("[Bedrock] Creating knowledge base for course:", courseId, "with config:", JSON.stringify(config));

    // Get course and validate
    const course = await storage.getCourse(courseId);
    if (!course) {
      throw new Error("Course not found");
    }

    if (!AWS_ROLE_ARN) {
      throw new Error("AWS Role ARN is not configured");
    }

    // Create knowledge base configuration for AWS Bedrock
    const createKnowledgeBaseParams = {
      name: config.name,
      description: config.description,
      roleArn: AWS_ROLE_ARN,
      knowledgeBaseConfiguration: {
        type: KnowledgeBaseType.VECTOR,
        vectorKnowledgeBaseConfiguration: {
          embeddingModelArn: `arn:aws:bedrock:${AWS_REGION}::foundation-model/${config.embeddingModel.modelId}`,
          dimensions: config.vectorStore.dimensions
        }
      },
      storageConfiguration: {
        type: KnowledgeBaseStorageType.AMAZON_S3,
        amazonS3StorageConfiguration: {
          bucketArn: `arn:aws:s3:::${config.dataSource.config.bucketName}`,
          prefix: config.dataSource.config.prefix
        }
      },
      vectorIngestionConfiguration: {
        embeddingModelArn: `arn:aws:bedrock:${AWS_REGION}::foundation-model/${config.embeddingModel.modelId}`,
        maximumIngestedTokens: config.embeddingModel.maxTokens,
        chunkingConfiguration: {
          chunkSize: config.embeddingModel.chunkSize,
          overlapSize: config.embeddingModel.overlapSize
        }
      }
    };

    console.log("[Bedrock] Sending create knowledge base request with params:", JSON.stringify(createKnowledgeBaseParams));

    // Create the knowledge base in AWS Bedrock
    const command = new CreateKnowledgeBaseCommand(createKnowledgeBaseParams);

    try {
      const response = await agentClient.send(command);
      console.log("[Bedrock] Create knowledge base response:", JSON.stringify(response));

      if (!response.knowledgeBase?.knowledgeBaseId) {
        throw new Error("Failed to create knowledge base - no ID returned");
      }

      // Store the knowledge base configuration in the course
      const savedConfig = {
        enabled: true,
        modelId: "anthropic.claude-v2", // Default model for querying
        promptTemplate: "Using the course materials, please answer the following question:\n\nQuestion: {question}\n\nAnswer:",
        contextInstructions: [
          "You are a helpful course assistant.",
          "Answer questions based on the course content only.",
          "Use the provided course materials to give accurate responses."
        ],
        maxTokens: config.embeddingModel.maxTokens,
        temperature: 0.7,
        knowledgeBaseId: response.knowledgeBase.knowledgeBaseId
      };

      await storage.updateCourse(courseId, {
        knowledge_base: savedConfig
      });

      return { 
        success: true, 
        knowledgeBaseId: response.knowledgeBase.knowledgeBaseId,
        config: savedConfig
      };

    } catch (err) {
      console.error("[Bedrock] Error from AWS:", err);
      throw new Error(`AWS Bedrock error: ${err.message}`);
    }

  } catch (error) {
    console.error("[Bedrock] Error creating knowledge base:", error);
    throw error;
  }
}

// List all knowledge bases
async function listKnowledgeBases() {
  try {
    const command = new ListKnowledgeBasesCommand({});
    const response = await agentClient.send(command);
    return response.knowledgeBaseSummaries;
  } catch (error) {
    console.error("[Bedrock] Error listing knowledge bases:", error);
    throw error;
  }
}

// Delete a knowledge base
async function deleteKnowledgeBase(knowledgeBaseId: string) {
  try {
    const command = new DeleteKnowledgeBaseCommand({
      knowledgeBaseId
    });
    await agentClient.send(command);
    return true;
  } catch (error) {
    console.error("[Bedrock] Error deleting knowledge base:", error);
    throw error;
  }
}

// Generate course response using the knowledge base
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

    if (!knowledgeBase?.knowledgeBaseId) {
      throw new Error("Course knowledge base is not created");
    }

    // Query the knowledge base
    const queryCommand = new InvokeModelCommand({
      modelId: knowledgeBase.queryModel?.modelId || knowledgeBase.modelId,
      body: JSON.stringify({
        knowledgeBaseId: knowledgeBase.knowledgeBaseId,
        query: userMessage,
        configuration: {
          maximumTokens: knowledgeBase.embeddingModel?.maxTokens || 1000,
          temperature: knowledgeBase.queryModel?.temperature || 0.7,
          instructions: knowledgeBase.queryModel?.contextInstructions || []
        }
      }),
      contentType: "application/json",
      accept: "application/json",
    });

    const response = await runtimeClient.send(queryCommand);
    const result = JSON.parse(new TextDecoder().decode(response.body));

    return result.answer || "No response generated from the model";

  } catch (error) {
    console.error("[Bedrock] Error generating response:", error);
    throw error;
  }
}

// Test function to verify knowledge base setup
async function testKnowledgeBase(courseId: number): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    // List existing knowledge bases
    const knowledgeBases = await listKnowledgeBases();

    const course = await storage.getCourse(courseId);
    if (!course) {
      return {
        success: false,
        message: "Course not found",
        details: { courseId }
      };
    }

    // Parse knowledge base if it's a string
    const knowledgeBase = typeof course.knowledge_base === 'string' 
      ? JSON.parse(course.knowledge_base) 
      : course.knowledge_base;

    if (!knowledgeBase?.knowledgeBaseId) {
      return {
        success: false,
        message: "Knowledge base is not created for this course",
        details: { courseId, knowledgeBase }
      };
    }

    // Check if knowledge base exists in AWS Bedrock
    const existingKnowledgeBase = knowledgeBases?.find(
      kb => kb.knowledgeBaseId === knowledgeBase.knowledgeBaseId
    );

    if (!existingKnowledgeBase) {
      return {
        success: false,
        message: "Knowledge base not found in AWS Bedrock",
        details: { knowledgeBaseId: knowledgeBase.knowledgeBaseId }
      };
    }

    return {
      success: true,
      message: "Successfully verified knowledge base setup",
      details: {
        knowledgeBase: existingKnowledgeBase,
        config: {
          name: knowledgeBase.name,
          description: knowledgeBase.description,
          embeddingModel: knowledgeBase.embeddingModel,
          queryModel: knowledgeBase.queryModel
        }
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
  listKnowledgeBases,
  deleteKnowledgeBase,
  generateCourseResponse,
  testKnowledgeBase,
  type KnowledgeBaseConfig
};