import { listKnowledgeBases, createKnowledgeBase } from "./bedrock";
import { BUCKET_NAME } from "../config";

async function testBedrockPermissions() {
  try {
    console.log("Testing Bedrock permissions...");
    
    // Test 1: List Knowledge Bases
    console.log("\n1. Testing ability to list knowledge bases...");
    const knowledgeBases = await listKnowledgeBases();
    console.log("Successfully listed knowledge bases:", knowledgeBases);
    
    // Test 2: Attempt to create a test knowledge base
    console.log("\n2. Testing knowledge base creation...");
    const testConfig = {
      name: "test-kb-" + Date.now(),
      description: "Test knowledge base for permissions verification",
      vectorStore: {
        type: "vector" as const,
        dimensions: 1536
      },
      dataSource: {
        type: "s3" as const,
        config: {
          bucketName: BUCKET_NAME,
          prefix: "test",
          fileTypes: [".txt", ".pdf"]
        }
      },
      embeddingModel: {
        modelId: "amazon.titan-embed-text-v1",
        maxTokens: 1000,
        chunkSize: 300,
        overlapSize: 50
      }
    };

    const result = await createKnowledgeBase(1, testConfig);
    console.log("Knowledge base creation result:", result);
    
    return {
      success: true,
      message: "All Bedrock permission tests passed successfully"
    };
    
  } catch (error) {
    console.error("Bedrock permission test failed:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
      error
    };
  }
}

// Run the test
testBedrockPermissions()
  .then(result => console.log("\nFinal result:", result))
  .catch(error => console.error("\nTest execution failed:", error));
