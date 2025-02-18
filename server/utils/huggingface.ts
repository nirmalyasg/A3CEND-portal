import { HfInference } from '@huggingface/inference';
import { storage } from "../storage";
import { getFileContentFromS3 } from "./s3";

// Initialize Hugging Face client
const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

// Default model for text generation
const DEFAULT_MODEL = "google/flan-t5-large";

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
            const fileContent = await getFileContentFromS3(cleanFileKey);

            if (!fileContent?.trim()) {
              console.warn(`Empty content for ${cleanFileKey}`);
              return null;
            }

            return {
              id: content.id,
              title: content.title,
              content: fileContent.trim(),
              fileKey: cleanFileKey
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

    // Prepare context from content
    const context = processedContent
      .map(doc => `${doc.title}:\n${doc.content}`)
      .join('\n\n');

    // Prepare prompt with context and user question
    const prompt = `Context:\n${context}\n\nQuestion: ${userMessage}\n\nAnswer:`;

    // Generate response using Hugging Face
    const response = await hf.textGeneration({
      model: knowledgeBase.modelId || DEFAULT_MODEL,
      inputs: prompt,
      parameters: {
        max_length: knowledgeBase.maxTokens || 1000,
        temperature: knowledgeBase.temperature || 0.7,
        top_p: 0.9,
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
    const testPayload = {
      inputs: "Test connection: What is machine learning?",
      parameters: {
        max_length: 100,
        temperature: 0.1
      }
    };

    const response = await hf.textGeneration({
      ...testPayload,
      model: DEFAULT_MODEL
    });

    return {
      success: true,
      message: "Successfully tested Hugging Face model",
      details: {
        response,
        modelId: DEFAULT_MODEL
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
