import { BedrockAgentClient, ListKnowledgeBasesCommand, CreateKnowledgeBaseCommand } from "@aws-sdk/client-bedrock-agent";

const AWS_REGION = process.env.AWS_REGION || 'us-east-1';
const BEDROCK_AGENT_ROLE = process.env.AWS_ROLE_ARN;
const OPENSEARCH_COLLECTION = "a3cend-kb";
const VECTOR_INDEX = "a3cend_vector_index";

async function testBedrockAccess() {
  console.log("Testing Bedrock Knowledge Base Access...");
  console.log("Using AWS Region:", AWS_REGION);
  console.log("Using Role ARN:", BEDROCK_AGENT_ROLE);

  const agentClient = new BedrockAgentClient({
    region: AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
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
      roleArn: BEDROCK_AGENT_ROLE,
      description: "Test knowledge base for permissions verification",
      knowledgeBaseConfiguration: {
        type: "VECTOR",
        vectorKnowledgeBaseConfiguration: {
          embeddingModelArn: `arn:aws:bedrock:${AWS_REGION}::foundation-model/amazon.titan-embed-text-v1`,
          dimensions: 1536
        }
      },
      storageConfiguration: {
        type: "OPENSEARCH_SERVERLESS",
        opensearchServerlessConfiguration: {
          collectionArn: `arn:aws:aoss:${AWS_REGION}:127214174035:collection/${OPENSEARCH_COLLECTION}`,
          vectorIndexName: VECTOR_INDEX,
          fieldMapping: {
            textField: "text",
            vectorField: "vector_embedding",
            metadataField: "metadata"
          }
        }
      },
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

    // Add additional permission verification
    console.log("\nVerifying AWS credentials and permissions...");
    console.log("AWS Access Key ID:", process.env.AWS_ACCESS_KEY_ID ? "Present" : "Missing");
    console.log("AWS Secret Access Key:", process.env.AWS_SECRET_ACCESS_KEY ? "Present" : "Missing");
    console.log("AWS Role ARN:", BEDROCK_AGENT_ROLE);
    console.log("AWS Region:", AWS_REGION);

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

  } catch (error) {
    console.error("Failed to access Bedrock:", error);

    if (error.message && (error.message.includes('security_exception') || error.message.includes('AccessDenied'))) {
      console.log("\nRequired AWS IAM Setup:");
      console.log(`
1. Required OpenSearch Serverless Setup:
- Collection Name: ${OPENSEARCH_COLLECTION}
- Vector Index Name: ${VECTOR_INDEX}
- Access Policy Name: bedrock-kb-access

2. OpenSearch Permissions Required:
- aoss:CreateAccessPolicy
- aoss:UpdateAccessPolicy
- aoss:GetAccessPolicy
- aoss:CreateSecurityPolicy
- aoss:UpdateSecurityPolicy
- aoss:GetSecurityPolicy

3. Bedrock Role Permissions:
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "aoss:CreateAccessPolicy",
                "aoss:UpdateAccessPolicy",
                "aoss:GetAccessPolicy",
                "aoss:CreateSecurityPolicy",
                "aoss:UpdateSecurityPolicy",
                "aoss:GetSecurityPolicy",
                "bedrock:InvokeModel"
            ],
            "Resource": "*"
        }
    ]
}

4. Trust Relationship for BedrockAgentRole:
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Principal": {
                "Service": [
                    "bedrock.amazonaws.com",
                    "bedrock-agent.amazonaws.com",
                    "aoss.amazonaws.com"
                ]
            },
            "Action": "sts:AssumeRole"
        }
    ]
}`);
    }

    return {
      success: false,
      message: error.message,
      error: error
    };
  }
}

// Run the test
console.log("Starting Bedrock access test...");
testBedrockAccess()
  .then(result => console.log("\nTest result:", result))
  .catch(error => console.error("\nTest execution failed:", error));