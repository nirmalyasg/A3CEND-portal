import { BedrockAgentClient, CreateKnowledgeBaseCommand } from "@aws-sdk/client-bedrock-agent";

async function testBedrockKnowledgeBase() {
  try {
    // Initialize the Bedrock Agent client
    const client = new BedrockAgentClient({
      region: process.env.AWS_REGION
    });

    // Create knowledge base configuration
    const params = {
      name: "LMSKnowledgeBase",
      description: "Knowledge base for Learning Management System content",
      roleArn: process.env.AWS_ROLE_ARN,
      knowledgeBaseConfiguration: {
        type: "VECTOR",
        vectorKnowledgeBaseConfiguration: {
          embeddingModelArn: "arn:aws:bedrock:us-east-1::foundation-model/amazon.titan-embed-text-v1"
        }
      },
      storageConfiguration: {
        type: "OPENSEARCH_SERVERLESS",
        opensearchServerlessConfiguration: {
          collectionArn: process.env.OPENSEARCH_COLLECTION_ARN || "default"
        }
      }
    };

    // Attempt to create a knowledge base
    const command = new CreateKnowledgeBaseCommand(params);
    const response = await client.send(command);

    console.log("Knowledge base created successfully:", response);
    return response;
  } catch (error) {
    console.error("Error creating knowledge base:", error);
    throw error;
  }
}

// Run the test using top-level await (supported in ES modules)
try {
  console.log("Starting Bedrock knowledge base test...");
  const result = await testBedrockKnowledgeBase();
  console.log("Test completed successfully");
} catch (err) {
  console.error("Test failed:", err);
}