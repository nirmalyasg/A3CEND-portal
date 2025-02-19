// Test script for AWS Bedrock knowledge base creation and testing
async function testKnowledgeBaseCreation() {
  try {
    console.log('Testing knowledge base creation...');

    const response = await fetch('/api/courses/4/knowledge-base/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        name: "knowledge-base-course-4",
        description: "Knowledge base for course materials",
        vectorStore: {
          type: "vector",
          dimensions: 1536
        },
        dataSource: {
          type: "s3",
          config: {
            bucketName: "a3cend-kb",
            prefix: "courses/course_4",
            fileTypes: [".pdf", ".txt", ".doc", ".docx"]
          }
        },
        embeddingModel: {
          modelId: "amazon.titan-embed-text-v1",
          maxTokens: 1000,
          chunkSize: 300,
          overlapSize: 50
        }
      })
    });

    const result = await response.json();
    console.log('Knowledge Base Creation Result:', result);

    if (result.success) {
      console.log('Successfully created knowledge base');
      // Test the chat functionality
      return testChat();
    } else {
      console.error('Failed to create knowledge base:', result.message);
    }
  } catch (error) {
    console.error('Error during knowledge base creation:', error);
  }
}

// Test the chat functionality
async function testChat() {
  try {
    console.log('Testing chat functionality...');

    const response = await fetch('/api/courses/4/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        message: "What is this course about?"
      })
    });

    const result = await response.json();
    console.log('Chat Test Result:', result);

    if (result.success) {
      console.log('Chat response:', result.data.message);
    } else {
      console.error('Chat test failed:', result.message);
    }
  } catch (error) {
    console.error('Error during chat test:', error);
  }
}

// Run the test
console.log('Starting AWS Bedrock Knowledge Base Test...');
testKnowledgeBaseCreation();