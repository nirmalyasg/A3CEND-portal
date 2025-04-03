import { HfInference } from '@huggingface/inference';
import { storage } from "../storage";
import { getFileContent } from "./document-storage";

// Initialize Hugging Face client with API key from environment
const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

// Get the S3 bucket name from environment
const BUCKET_NAME = process.env.S3_BUCKET_NAME?.split('/')[0] || 'a3cend-kb';

// Core function to generate course response using Hugging Face
async function generateCourseResponse(courseId: number, userMessage: string): Promise<string> {
  try {
    // Get course and validate
    const course = await storage.getCourse(courseId);
    if (!course) {
      throw new Error("Course not found");
    }

    // Parse knowledge base configuration
    const knowledgeBase = typeof course.knowledge_base === 'string' 
      ? JSON.parse(course.knowledge_base) 
      : course.knowledge_base;

    if (!knowledgeBase?.enabled) {
      throw new Error("Course knowledge base is not enabled");
    }

    // Get course content
    const courseContent = await storage.getCourseContent(courseId);
    if (!courseContent?.length) {
      throw new Error("No course content available");
    }

    // Process content and prepare context
    const validContent = await Promise.all(
      courseContent
        .filter(content => content.fileKey && content.isActive)
        .map(async (content) => {
          try {
            const cleanFileKey = content.fileKey!.replace(/\/+/g, '/');
            const fileContent = await getFileContent(cleanFileKey);

            if (!fileContent?.trim()) {
              console.warn(`Empty content for ${cleanFileKey}`);
              return null;
            }

            return {
              title: content.title,
              content: fileContent.trim()
            };
          } catch (error) {
            console.error(`Error processing content ${content.id}:`, error);
            return null;
          }
        })
    );

    // Filter out null results and validate
    const processedContent = validContent.filter(Boolean);
    if (!processedContent.length) {
      throw new Error("No valid course content available for context");
    }

    // Combine all content into a single context
    const context = processedContent
      .map(doc => `${doc!.title}:\n${doc!.content}`)
      .join('\n\n');

    // Prepare the prompt with context
    const prompt = `Context:\n${context}\n\nInstructions: ${knowledgeBase.contextInstructions?.join('\n') || 'You are a helpful course assistant.'}\n\nQuestion: ${userMessage}\nAnswer:`;

    // Make API call to Hugging Face
    const response = await hf.textGeneration({
      model: knowledgeBase.modelId || 'gpt2',
      inputs: prompt,
      parameters: {
        max_new_tokens: knowledgeBase.maxTokens || 1000,
        temperature: knowledgeBase.temperature || 0.7,
        top_p: 0.9,
        do_sample: true,
      }
    });

    return response.generated_text || "No response generated from the model";

  } catch (error) {
    console.error("[HuggingFace] Error generating response:", error);
    throw error;
  }
}

// Test function to verify Hugging Face model access
async function testHuggingFaceModel(): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    const response = await hf.textGeneration({
      model: 'gpt2',
      inputs: 'Test connection',
      parameters: {
        max_new_tokens: 100,
        temperature: 0.1
      }
    });

    return {
      success: true,
      message: "Successfully tested Hugging Face model",
      details: {
        response,
        modelId: 'gpt2'
      }
    };
  } catch (error) {
    console.error("[HuggingFace] Test error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred"
    };
  }
}

// Function to test the chat endpoint functionality
async function testChatEndpoint(courseId: number): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    // First test the course existence
    const course = await storage.getCourse(courseId);
    if (!course) {
      return {
        success: false,
        message: "Course not found",
        details: { courseId }
      };
    }

    // Then test model connection
    const modelTest = await testHuggingFaceModel();
    if (!modelTest.success) {
      return {
        success: false,
        message: "Failed to connect to Hugging Face model",
        details: modelTest
      };
    }

    // Finally test the chat functionality
    const testMessage = "Can you summarize what this course is about?";
    const response = await generateCourseResponse(courseId, testMessage);

    return {
      success: true,
      message: "Successfully tested chat functionality",
      details: {
        modelTest,
        response,
        course: {
          id: course.id,
          title: course.title
        }
      }
    };

  } catch (error) {
    console.error("[Chat Test] Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
      details: { error }
    };
  }
}

export {
  generateCourseResponse,
  testHuggingFaceModel,
  testChatEndpoint
};
