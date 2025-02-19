import { BedrockAgentClient, ListKnowledgeBasesCommand, CreateKnowledgeBaseCommand, KnowledgeBaseType, StorageConfiguration } from "@aws-sdk/client-bedrock-agent";
import { AWS_REGION } from "../config";

const BEDROCK_AGENT_ROLE = "arn:aws:iam::127214174035:role/BedrockAgentRole";
const OPENSEARCH_COLLECTION = "a3cend-kb";
const VECTOR_INDEX = "a3cend_vector_index";

async function testBedrockAccess() {
  console.log("Testing Bedrock Knowledge Base Access...");

  const agentClient = new BedrockAgentClient({
    region: AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
    },
    endpoint: `https://bedrock-agent.${AWS_REGION}.amazonaws.com`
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
        type: KnowledgeBaseType.VECTOR,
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

    // More detailed error analysis
    let errorDetails = '';

    if (error.message.includes('security_exception')) {
      errorDetails = `
Required IAM Setup:

1. For IAM User:
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "bedrock:CreateKnowledgeBase",
                "bedrock:ListKnowledgeBases",
                "bedrock:GetKnowledgeBase",
                "bedrock-agent:CreateKnowledgeBase",
                "bedrock-agent:ListKnowledgeBases",
                "bedrock-agent:GetKnowledgeBase",
                "bedrock:InvokeModel",
                "aoss:CreateCollection",
                "aoss:ListCollections",
                "aoss:UpdateCollection",
                "aoss:CreateSecurityPolicy",
                "aoss:GetSecurityPolicy",
                "aoss:CreateAccessPolicy",
                "aoss:GetAccessPolicy"
            ],
            "Resource": "*"
        },
        {
            "Effect": "Allow",
            "Action": "iam:PassRole",
            "Resource": "${BEDROCK_AGENT_ROLE}"
        }
    ]
}

2. For BedrockAgentRole:
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "aoss:CreateCollection",
                "aoss:ListCollections",
                "aoss:UpdateCollection",
                "aoss:CreateSecurityPolicy",
                "aoss:GetSecurityPolicy",
                "aoss:CreateAccessPolicy",
                "aoss:GetAccessPolicy",
                "aoss:DeleteCollection",
                "aoss:ListAccessPolicies",
                "aoss:ListSecurityPolicies",
                "aoss:ListCollectionItems",
                "aoss:BatchGetCollection",
                "bedrock:InvokeModel"
            ],
            "Resource": "*"
        }
    ]
}

3. Trust Relationship for BedrockAgentRole:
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
}

4. OpenSearch Collection Setup:
aws opensearch create-collection --name ${OPENSEARCH_COLLECTION} --type "VECTORSEARCH"

5. Vector Index Creation:
PUT /${VECTOR_INDEX}
{
  "mappings": {
    "properties": {
      "text": { "type": "text" },
      "vector_embedding": { 
        "type": "knn_vector",
        "dimension": 1536,
        "method": {
          "name": "hnsw",
          "space_type": "cosine",
          "engine": "nmslib"
        }
      },
      "metadata": { "type": "object" }
    }
  }
}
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