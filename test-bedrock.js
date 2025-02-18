// Test script for AWS Bedrock knowledge base creation and testing

// First, create the knowledge base
async function testKnowledgeBaseCreation() {
  try {
    console.log('Testing knowledge base creation...');
    
    const response = await fetch('/api/courses/4/knowledge-base/test', {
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

// Start the test
console.log('Starting AWS Bedrock Knowledge Base Test...');
testKnowledgeBaseCreation();
