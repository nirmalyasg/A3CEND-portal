// Simple test script for creating a knowledge base in AWS Bedrock
const BASE_URL = 'http://localhost:3000';

// Test script for creating a knowledge base in AWS Bedrock
fetch(`${BASE_URL}/api/courses/4/knowledge-base/create`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  credentials: 'include',
  body: JSON.stringify({
    name: "knowledge-base-quick-start-54cyp",
    description: "Knowledge base for course content",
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
})
.then(response => response.json())
.then(data => {
  console.log('Knowledge Base Creation Result:', data);
  if (data.success) {
    console.log('Successfully created knowledge base');
    // Test the chat functionality
    return testChat();
  } else {
    console.error('Failed to create knowledge base:', data.message);
  }
})
.catch(error => {
  console.error('Error during knowledge base creation:', error);
});

// Function to test chat functionality
function testChat() {
  return fetch(`${BASE_URL}/api/courses/4/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({
      message: "What is this course about?"
    })
  })
  .then(response => response.json())
  .then(data => {
    console.log('Chat Test Result:', data);
    if (data.success) {
      console.log('Chat response:', data.data.message);
    } else {
      console.error('Chat test failed:', data.message);
    }
  })
  .catch(error => {
    console.error('Error during chat test:', error);
  });
}