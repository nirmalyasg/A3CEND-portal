import { Pinecone } from '@pinecone-database/pinecone';
import { generateEmbeddings } from './bedrock';
import { getFileContentFromS3 } from './s3';

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!
});

const index = pinecone.index('course-content');

// Process and index course content
export async function processCourseContent(
  courseId: number,
  contentId: number,
  fileKey: string,
  title: string,
  metadata: any
) {
  try {
    console.log(`Processing course content: ${fileKey}`);

    // Extract content from S3
    const content = await getFileContentFromS3(fileKey);

    // Generate embedding using AWS Bedrock
    const embedding = await generateEmbeddings(content);

    // Index the content in Pinecone
    await index.upsert([{
      id: `${courseId}_${contentId}`,
      values: embedding,
      metadata: {
        courseId,
        contentId,
        title,
        content,
        fileName: fileKey.split('/').pop() || 'unknown',
        fileType: metadata.mimeType || 'unknown',
        uploadDate: new Date().toISOString()
      }
    }]);

    console.log(`Successfully indexed content for course ${courseId}`);
    return true;
  } catch (error) {
    console.error('Error processing course content:', error);
    throw error;
  }
}

// Search course content using semantic search
export async function searchCourseContent(
  courseId: number,
  query: string,
  limit: number = 5
) {
  try {
    // Generate embedding for the query using AWS Bedrock
    const queryEmbedding = await generateEmbeddings(query);

    // Perform vector search in Pinecone
    const results = await index.query({
      vector: queryEmbedding,
      filter: { courseId },
      topK: limit,
      includeMetadata: true
    });

    return results.matches.map(match => ({
      content: match.metadata?.content,
      title: match.metadata?.title,
      score: match.score,
      metadata: {
        fileName: match.metadata?.fileName,
        fileType: match.metadata?.fileType,
        uploadDate: match.metadata?.uploadDate
      }
    }));
  } catch (error) {
    console.error('Error searching course content:', error);
    throw error;
  }
}