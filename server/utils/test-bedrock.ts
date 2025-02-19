import { BedrockAgentClient, ListKnowledgeBasesCommand, CreateKnowledgeBaseCommand, KnowledgeBaseType, StorageConfiguration } from "@aws-sdk/client-bedrock-agent";
import { AWS_REGION, BUCKET_NAME } from "../config";

const BEDROCK_AGENT_ROLE = "arn:aws:iam::127214174035:role/BedrockAgentRole";

async function testBedrockAccess() {
  console.log("Testing Bedrock Knowledge Base Access...");

  const agentClient = new BedrockAgentClient({
    region: AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
    }
  });

  try {
    // Test 1: List Knowledge Bases
    console.log("\n1. Testing ability to list knowledge bases...");
    const listCommand = new ListKnowledgeBasesCommand({});
    const listResponse = await agentClient.send(listCommand);

    console.log("Successfully listed knowledge bases!");
    console.log("Number of knowledge bases:", listResponse.knowledgeBaseSummaries?.length || 0);
    console.log("List Response:", JSON.stringify(listResponse, null, 2));

    // Test 2: Create Knowledge Base
    console.log("\n2. Testing knowledge base creation...");
    const createParams = {
      name: `test-kb-${Date.now()}`,
      roleArn: BEDROCK_AGENT_ROLE, // Using the BedrockAgentRole ARN
      description: "Test knowledge base for permissions verification",
      knowledgeBaseConfiguration: {
        type: KnowledgeBaseType.VECTOR,
        vectorKnowledgeBaseConfiguration: {
          embeddingModelArn: `arn:aws:bedrock:${AWS_REGION}::foundation-model/amazon.titan-embed-text-v1`,
          dimensions: 1536
        }
      },
      storageConfiguration: {
        type: KnowledgeBaseType.S3,
        s3Configuration: {
          bucketArn: `arn:aws:s3:::${BUCKET_NAME}`,
          prefix: "test-kb"
        }
      } as StorageConfiguration,
      vectorIngestionConfiguration: {
        chunkingConfiguration: {
          chunkSize: 300,
          overlapSize: 50
        },
        maximumIngestedTokens: 1000,
        embeddingModelArn: `arn:aws:bedrock:${AWS_REGION}::foundation-model/amazon.titan-embed-text-v1`
      }
    };

    console.log("Create params:", JSON.stringify(createParams, null, 2));
    const createCommand = new CreateKnowledgeBaseCommand(createParams);
    const createResponse = await agentClient.send(createCommand);

    console.log("Successfully created knowledge base!");
    console.log("Create Response:", JSON.stringify(createResponse, null, 2));

    return {
      success: true,
      message: "Successfully accessed and created Bedrock Knowledge Base",
      details: {
        list: listResponse,
        create: createResponse
      }
    };

  } catch (error: any) {
    console.error("Failed to access Bedrock:", error);

    // Provide more detailed error analysis
    let errorDetails = '';
    if (error.message.includes('not authorized to perform: bedrock:CreateKnowledgeBase')) {
      errorDetails = `
Required IAM permissions for the user:
1. bedrock:CreateKnowledgeBase
2. bedrock-agent:CreateKnowledgeBase
3. iam:PassRole (for the BedrockAgentRole)

Required permissions for BedrockAgentRole:
1. s3:GetObject for bucket: ${BUCKET_NAME}
2. s3:ListBucket for bucket: ${BUCKET_NAME}
      `;
    }

    return {
      success: false,
      message: error.message,
      error: error,
      recommendations: errorDetails
    };
  }
}

// Run the test
console.log("Starting Bedrock access test...");
testBedrockAccess()
  .then(result => console.log("\nTest result:", result))
  .catch(error => console.error("\nTest execution failed:", error));