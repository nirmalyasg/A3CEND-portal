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
    enabled: true,
    modelId: "anthropic.claude-v2",
    maxTokens: 1000,
    temperature: 0.7,
    contextInstructions: [
      "You are a helpful course assistant.",
      "Answer questions based on the course content only.",
      "Use the provided course materials to give accurate responses."
    ],
    dataSource: {
      type: "s3",
      config: {
        bucketName: "a3cend-kb",
        prefix: "courses/course_4",
        fileTypes: [".pdf", ".txt", ".doc", ".docx"]
      }
    },
    modelConfiguration: {
      parameters: {
        maxTokens: 1000,
        temperature: 0.7,
        topP: 0.7,
        topK: 50
      },
      promptTemplate: "Using the course materials, please answer the following question:\n\nQuestion: {question}\n\nAnswer:"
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