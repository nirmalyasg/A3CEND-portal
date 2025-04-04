import { OpenAI } from 'openai';

// Initialize OpenAI with API key
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Splits text into chunks for processing by OpenAI
 */
function chunkText(text: string, maxChunkSize: number = 4000, overlap: number = 200): string[] {
  if (!text) return [];
  if (text.length <= maxChunkSize) return [text];
  
  const chunks: string[] = [];
  let startIndex = 0;
  
  while (startIndex < text.length) {
    // Find a good breakpoint for the chunk (preferably at a paragraph or sentence)
    let endIndex = Math.min(startIndex + maxChunkSize, text.length);
    
    // Try to break at paragraph
    if (endIndex < text.length) {
      const paragraphBreak = text.lastIndexOf('\n\n', endIndex);
      if (paragraphBreak > startIndex && paragraphBreak > endIndex - 500) {
        endIndex = paragraphBreak;
      } else {
        // Try to break at sentence
        const sentenceBreak = text.lastIndexOf('. ', endIndex);
        if (sentenceBreak > startIndex && sentenceBreak > endIndex - 100) {
          endIndex = sentenceBreak + 1; // Include the period
        }
      }
    }
    
    // Extract the chunk
    chunks.push(text.substring(startIndex, endIndex));
    
    // Move to next chunk with overlap
    startIndex = endIndex - overlap;
  }
  
  return chunks;
}

/**
 * Summarizes a document using OpenAI with retry logic
 */
export async function summarizeDocument(text: string): Promise<string> {
  console.log(`🧠 Summarizing document of length ${text.length}`);
  
  if (!text || text.length < 50) {
    return "Document contains insufficient text for summarization.";
  }
  
  // For shorter documents, summarize directly
  if (text.length < 8000) {
    return await generateSummary(text);
  }
  
  // For longer documents, use a chunking approach
  console.log(`📊 Document exceeds direct summarization limit, using chunking approach`);
  const chunks = chunkText(text);
  console.log(`📚 Split document into ${chunks.length} chunks`);
  
  // Generate summaries for each chunk
  const chunkSummaries: string[] = [];
  for (let i = 0; i < chunks.length; i++) {
    console.log(`🔍 Summarizing chunk ${i+1}/${chunks.length} (${chunks[i].length} chars)`);
    const chunkSummary = await generateSummary(chunks[i]);
    chunkSummaries.push(chunkSummary);
  }
  
  // Combine chunk summaries and generate a final summary
  const combinedSummary = chunkSummaries.join('\n\n');
  
  if (combinedSummary.length > 8000) {
    console.log(`📊 Combined chunk summaries still too long (${combinedSummary.length}), summarizing again`);
    return await generateSummary(combinedSummary);
  }
  
  return combinedSummary;
}

/**
 * Generates a summary for a single text chunk using OpenAI
 */
async function generateSummary(text: string): Promise<string> {
  // Maximum number of retries
  const MAX_RETRIES = 3;
  
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      // Add exponential backoff between retries
      if (attempt > 0) {
        const delay = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
        console.log(`⏱️ Retry ${attempt+1}/${MAX_RETRIES}, waiting ${delay}ms`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
      
      console.log(`🧠 OpenAI summary attempt ${attempt+1}/${MAX_RETRIES} for text of length ${text.length}`);
      
      const response = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: 
              "You are an expert document summarizer. " +
              "Create a concise, informative summary that captures the key points, main arguments, " +
              "and important details from the document. " +
              "Focus on providing a clear understanding of the content's purpose and conclusions. " +
              "Use professional language and organize the summary logically."
          },
          {
            role: "user",
            content: `Please summarize the following document content:\n\n${text}`
          }
        ],
        temperature: 0.5,
        max_tokens: 1000
      });
      
      const summary = response.choices[0]?.message?.content;
      if (!summary) {
        throw new Error("No summary content received from OpenAI");
      }
      
      console.log(`✅ Successfully generated summary: ${summary.length} chars`);
      return summary;
      
    } catch (error) {
      console.error(`❌ Summary generation error (attempt ${attempt+1}/${MAX_RETRIES}):`, error);
      
      // If this is the last attempt, throw the error
      if (attempt === MAX_RETRIES - 1) {
        throw error;
      }
      // Otherwise, continue to the next retry
    }
  }
  
  // This should never be reached due to the throw in the last iteration,
  // but TypeScript requires a return value
  throw new Error("Failed to generate summary after multiple attempts");
}