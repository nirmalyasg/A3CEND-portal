import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { BedrockClient } from "@aws-sdk/client-bedrock";
import { 
  BedrockAgentClient, 
  CreateKnowledgeBaseCommand,
  DeleteKnowledgeBaseCommand,
  ListKnowledgeBasesCommand,
  KnowledgeBaseType,
  StorageConfiguration,
  KnowledgeBaseStatus
} from "@aws-sdk/client-bedrock-agent";
import { storage } from "../storage";
import { getFileContentFromS3 } from "./s3";
import { BUCKET_NAME, AWS_REGION, BEDROCK_MODELS, AWS_ROLE_ARN } from "../config";
import { Anthropic } from '@anthropic-ai/sdk';

// the newest Anthropic model is "claude-3-5-sonnet-20241022" which was released October 22, 2024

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

// Initialize Anthropic client as backup
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

// Generate embeddings using Claude
export async function generateEmbeddings(text: string): Promise<number[]> {
  try {
    // First try with Bedrock
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-5-sonnet-20241022',
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        prompt: `\n\nHuman: Generate an embedding vector for the following text. Output only the vector as a JSON array:\n\n${text}\n\nAssistant:`,
        max_tokens_to_sample: 2000,
        temperature: 0,
        top_p: 1,
      })
    });

    const response = await runtimeClient.send(command);
    const embedding = JSON.parse(new TextDecoder().decode(response.body));
    return embedding;
  } catch (error) {
    console.error('Error generating embeddings with Bedrock:', error);

    // Fallback to Anthropic direct API
    try {
      const response = await anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: `Generate an embedding vector for the following text. Output only the vector as a JSON array:\n\n${text}`
        }]
      });

      const content = response.content[0];
      if (content.type === 'text') {
        return JSON.parse(content.text);
      }
      throw new Error('Unexpected response format from Anthropic');
    } catch (fallbackError) {
      console.error('Error with fallback to Anthropic:', fallbackError);
      throw new Error('Failed to generate embeddings with both Bedrock and Anthropic');
    }
  }
}

// Enhanced chat with course content function
export async function chatWithCourse(
  courseId: number,
  question: string,
  chatHistory: { role: 'user' | 'assistant'; content: string }[] = []
) {
  try {
    // Get course details
    const course = await storage.getCourse(courseId);
    if (!course) {
      throw new Error('Course not found');
    }

    // Format chat history
    const formattedHistory = chatHistory.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    // Prepare system message
    const systemMessage = `You are a helpful course assistant for "${course.title}". 
Use the course materials to provide accurate and relevant answers.
If you don't have enough information in the course materials, acknowledge that and suggest where the user might find more information.`;

    try {
      // Try with Bedrock first
      const command = new InvokeModelCommand({
        modelId: 'anthropic.claude-3-5-sonnet-20241022',
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          prompt: `\n\nHuman: ${systemMessage}\n\nQuestion: ${question}\n\nAssistant:`,
          max_tokens_to_sample: 2000,
          temperature: 0.7,
          top_p: 0.9,
        })
      });

      const response = await runtimeClient.send(command);
      return new TextDecoder().decode(response.body);
    } catch (error) {
      console.error('Error with Bedrock chat:', error);

      // Fallback to Anthropic direct API
      const response = await anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 2000,
        temperature: 0.7,
        messages: [
          { role: 'user', content: `${systemMessage}\n\nQuestion: ${question}` }
        ]
      });

      const content = response.content[0];
      if (content.type === 'text') {
        return content.text;
      }
      throw new Error('Unexpected response format from Anthropic');
    }
  } catch (error) {
    console.error('Error in course chat:', error);
    throw error;
  }
}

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

// Create a knowledge base for a course
export async function createKnowledgeBase(courseId: number, config: KnowledgeBaseConfig) {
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

    const sanitizedName = `kb-course-${courseId}-${Date.now()}`
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .substring(0, 100);

    const sanitizedDescription = (config.description || `Knowledge base for course: ${course.title}`)
      .substring(0, 1000);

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
        type: "S3" as const,
        s3Configuration: {
          bucketArn: `arn:aws:s3:::${config.dataSource.config.bucketName}`,
          prefix: config.dataSource.config.prefix
        }
      },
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

    const command = new CreateKnowledgeBaseCommand(createKnowledgeBaseParams);
    const response = await agentClient.send(command);

    if (!response.knowledgeBase?.knowledgeBaseId) {
      throw new Error("Failed to create knowledge base - no ID returned");
    }

    const savedConfig = {
      enabled: true,
      modelId: "anthropic.claude-3-5-sonnet-20241022",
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

    return { 
      success: true, 
      knowledgeBaseId: response.knowledgeBase.knowledgeBaseId,
      config: savedConfig
    };

  } catch (error) {
    console.error("[Bedrock] Error creating knowledge base:", error);
    throw error;
  }
}

// Verify AWS Bedrock permissions
export async function verifyBedrockPermissions(): Promise<{ 
  hasPermission: boolean; 
  error?: string;
}> {
  try {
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
        - bedrock:InvokeModel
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

// List all knowledge bases
export async function listKnowledgeBases() {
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
export async function deleteKnowledgeBase(knowledgeBaseId: string) {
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
export async function testKnowledgeBase(courseId: number): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    console.log("[Bedrock] Testing knowledge base for course:", courseId);

    const permissionCheck = await verifyBedrockPermissions();
    if (!permissionCheck.hasPermission) {
      return {
        success: false,
        message: permissionCheck.error || "Failed to verify Bedrock permissions",
      };
    }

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
          status: existingKnowledgeBase.status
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
  generateEmbeddings,
  verifyBedrockPermissions,
  createKnowledgeBase,
  listKnowledgeBases,
  deleteKnowledgeBase,
  testKnowledgeBase,
  chatWithCourse
};