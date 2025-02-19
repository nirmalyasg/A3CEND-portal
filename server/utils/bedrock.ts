import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { BedrockClient } from "@aws-sdk/client-bedrock";
import {
  BedrockAgentClient,
  CreateKnowledgeBaseCommand,
  DeleteKnowledgeBaseCommand,
  ListKnowledgeBasesCommand,
  KnowledgeBaseType,
  StorageConfiguration,
  KnowledgeBaseStatus,
  UpdateKnowledgeBaseCommand
} from "@aws-sdk/client-bedrock-agent";
import { storage } from "../storage";
import { getFileContentFromS3 } from "./s3";
import { BUCKET_NAME, AWS_REGION, BEDROCK_MODELS, AWS_ROLE_ARN } from "../config";
import { testS3Connection } from "./s3"; // Import the S3 test function


// Initialize Bedrock clients with credentials configuration
const bedrockClient = new BedrockClient({
  region: AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
  }
});

const agentClient = new BedrockAgentClient({
  region: AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
  }
});

const runtimeClient = new BedrockRuntimeClient({
  region: AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
  }
});

// Type definition for knowledge base configuration
export type KnowledgeBaseConfig = {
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

// Verify AWS Bedrock permissions
async function verifyBedrockPermissions(): Promise<{
  hasPermission: boolean;
  error?: string;
}> {
  try {
    // Try to list knowledge bases as a permissions test
    await listKnowledgeBases();
    return { hasPermission: true };
  } catch (error: any) {
    console.error("[Bedrock] Permission verification failed:", error);
    const errorMessage = error.message || "Unknown error";
    const isPermissionError = errorMessage.includes("is not authorized");

    return {
      hasPermission: false,
      error: isPermissionError ?
        `AWS IAM user lacks required Bedrock permissions. Please add the following permissions to your IAM user/role:
        - bedrock:CreateKnowledgeBase
        - bedrock:ListKnowledgeBases
        - bedrock:GetKnowledgeBase
        - bedrock:UpdateKnowledgeBase
        - bedrock:DeleteKnowledgeBase
        - s3:GetObject for bucket: ${BUCKET_NAME}
        - s3:ListBucket for bucket: ${BUCKET_NAME}` :
        `Failed to verify Bedrock permissions: ${errorMessage}`
    };
  }
}

// Create a knowledge base for a course
async function createKnowledgeBase(courseId: number, config: KnowledgeBaseConfig) {
  try {
    console.log("[Bedrock] Starting knowledge base creation for course:", courseId);
    console.log("[Bedrock] Configuration:", JSON.stringify(config, null, 2));

    // Verify permissions first
    const permissionCheck = await verifyBedrockPermissions();
    if (!permissionCheck.hasPermission) {
      throw new Error(permissionCheck.error);
    }

    // Get course and validate
    const course = await storage.getCourse(courseId);
    if (!course) {
      throw new Error("Course not found");
    }

    if (!AWS_ROLE_ARN) {
      throw new Error("AWS Role ARN is not configured");
    }

    // Sanitize the knowledge base name and ensure it meets AWS requirements
    const sanitizedName = `kb-course-${courseId}-${Date.now()}`
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .substring(0, 100); // AWS has a length limit

    const sanitizedDescription = (config.description || `Knowledge base for course: ${course.title}`)
      .substring(0, 1000); // AWS has a description length limit

    console.log("[Bedrock] Sanitized name:", sanitizedName);

    // Create knowledge base configuration for AWS Bedrock
    const createKnowledgeBaseParams = {
      name: sanitizedName,
      description: sanitizedDescription,
      roleArn: AWS_ROLE_ARN,
      knowledgeBaseConfiguration: {
        type: KnowledgeBaseType.VECTOR,
        vectorKnowledgeBaseConfiguration: {
          embeddingModelArn: `arn:aws:bedrock:${AWS_REGION}::foundation-model/${config.embeddingModel.modelId}`,
          dimensions: config.vectorStore.dimensions
        }
      },
      storageConfiguration: {
        type: "S3",
        s3Configuration: {
          bucketArn: `arn:aws:s3:::${config.dataSource.config.bucketName}`,
          prefix: config.dataSource.config.prefix
        }
      } as StorageConfiguration,
      vectorIngestionConfiguration: {
        chunkingConfiguration: {
          chunkSize: config.embeddingModel.chunkSize,
          overlapSize: config.embeddingModel.overlapSize
        },
        maximumIngestedTokens: config.embeddingModel.maxTokens,
        embeddingModelArn: `arn:aws:bedrock:${AWS_REGION}::foundation-model/${config.embeddingModel.modelId}`
      }
    };

    console.log("[Bedrock] Creating knowledge base with params:", JSON.stringify(createKnowledgeBaseParams, null, 2));

    // Create the knowledge base in AWS Bedrock
    const command = new CreateKnowledgeBaseCommand(createKnowledgeBaseParams);

    try {
      const response = await agentClient.send(command);
      console.log("[Bedrock] Create knowledge base response:", JSON.stringify(response, null, 2));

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
        maxTokens: 2000,
        temperature: 0.7,
        knowledgeBaseId: response.knowledgeBase.knowledgeBaseId,
        status: response.knowledgeBase.status || KnowledgeBaseStatus.CREATING,
        createdAt: new Date(),
        lastUpdatedAt: new Date()
      };

      await storage.updateCourse(courseId, {
        knowledge_base: savedConfig
      });

      console.log("[Bedrock] Successfully created knowledge base:", savedConfig);

      return {
        success: true,
        knowledgeBaseId: response.knowledgeBase.knowledgeBaseId,
        config: savedConfig
      };

    } catch (err: any) {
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

// Test function to verify knowledge base setup
async function testKnowledgeBase(courseId: number): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    console.log("[Bedrock] Testing knowledge base for course:", courseId);

    // Check permissions first
    const permissionCheck = await verifyBedrockPermissions();
    if (!permissionCheck.hasPermission) {
      return {
        success: false,
        message: permissionCheck.error || "Failed to verify Bedrock permissions",
      };
    }

    // List existing knowledge bases
    const knowledgeBases = await listKnowledgeBases();
    console.log("[Bedrock] Found knowledge bases:", JSON.stringify(knowledgeBases, null, 2));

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
          status: existingKnowledgeBase.status,
          createdAt: new Date(),
          lastUpdatedAt: new Date()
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

// Add a comprehensive permission check function
async function checkAllRequiredPermissions(): Promise<{
  bedrock: { success: boolean; details?: string };
  s3: { success: boolean; details?: string };
}> {
  const results = {
    bedrock: { success: false },
    s3: { success: false }
  };

  try {
    // Test Bedrock permissions
    await listKnowledgeBases();
    results.bedrock = {
      success: true,
      details: "Successfully verified Bedrock permissions"
    };
  } catch (error: any) {
    results.bedrock = {
      success: false,
      details: `Bedrock permission check failed: ${error.message}`
    };
  }

  try {
    // Test S3 permissions
    const testResponse = await testS3Connection();
    results.s3 = {
      success: testResponse.success,
      details: testResponse.message
    };
  } catch (error: any) {
    results.s3 = {
      success: false,
      details: `S3 permission check failed: ${error.message}`
    };
  }

  return results;
}

async function updateKnowledgeBaseDataSource(courseId: number, knowledgeBaseId: string) {
  try {
    console.log("[Bedrock] Updating knowledge base data source for course:", courseId);

    // Get course and validate
    const course = await storage.getCourse(courseId);
    if (!course) {
      throw new Error("Course not found");
    }

    // The course content folder path in S3
    const courseContentPath = `Courses/course_${courseId}`;

    const updateParams = {
      knowledgeBaseId: knowledgeBaseId,
      storageConfiguration: {
        type: "S3",
        s3Configuration: {
          bucketArn: `arn:aws:s3:::${BUCKET_NAME}`,
          prefix: courseContentPath
        }
      } as StorageConfiguration
    };

    console.log("[Bedrock] Updating knowledge base with params:", JSON.stringify(updateParams, null, 2));

    const command = new UpdateKnowledgeBaseCommand(updateParams);
    const response = await agentClient.send(command);

    console.log("[Bedrock] Successfully updated knowledge base data source:", response);

    // Update the course's knowledge base config with latest status
    if (course.knowledge_base) {
      const updatedConfig = {
        ...course.knowledge_base,
        status: response.knowledgeBase?.status || KnowledgeBaseStatus.UPDATING,
        lastUpdatedAt: new Date()
      };

      await storage.updateCourse(courseId, {
        knowledge_base: updatedConfig
      });
    }

    return {
      success: true,
      message: "Successfully updated knowledge base data source",
      details: response.knowledgeBase
    };

  } catch (error) {
    console.error("[Bedrock] Error updating knowledge base data source:", error);
    throw error;
  }
}

export {
  createKnowledgeBase,
  listKnowledgeBases,
  deleteKnowledgeBase,
  testKnowledgeBase,
  checkAllRequiredPermissions,
  updateKnowledgeBaseDataSource
};