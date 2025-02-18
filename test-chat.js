// Simple test script for the course chat endpoint
fetch('/api/courses/4/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  credentials: 'include',
  body: JSON.stringify({
    message: 'What is this course about?'
  })
})
.then(response => response.json())
.then(data => {
  console.log('Response:', data);
})
.catch(error => {
  console.error('Error:', error);
});

// Test script for creating a knowledge base in AWS Bedrock
fetch('/api/courses/4/knowledge-base/test', {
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
      "Answer questions based on the course content only."
    ],
    dataSource: {
      type: "s3",
      config: {
        bucketName: "a3cend-kb",
        prefix: "courses/course_4",
        fileTypes: [".pdf", ".txt", ".doc", ".docx"]
      }
    }
  })
})
.then(response => response.json())
.then(data => {
  console.log('Knowledge Base Test Result:', data);
})
.catch(error => {
  console.error('Error:', error);
});