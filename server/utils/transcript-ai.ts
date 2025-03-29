/**
 * AI-powered transcript summarization utility
 * Provides functions to generate summaries and extract action items from meeting transcripts
 */
import OpenAI from 'openai';

// Initialize the OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Generates a structured summary of a meeting transcript using AI
 * @param transcriptText The raw transcript text to summarize
 * @returns Structured summary with key points, decisions, and action items
 */
export async function summarizeTranscript(transcriptText: string): Promise<string> {
  try {
    // Safety check for empty transcripts
    if (!transcriptText || transcriptText.trim().length === 0) {
      return 'No transcript content provided for summarization.';
    }

    // Use OpenAI to summarize the transcript
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an AI assistant that creates concise and structured summaries of meeting transcripts.
          Your summaries should capture key points, decisions, and follow-up items.
          Format your response in markdown with clear headings and bullet points.`
        },
        {
          role: "user",
          content: `Please summarize the following meeting transcript. Organize your summary into these sections:
          
          1. Meeting Overview - A brief 1-2 sentence summary of what the meeting was about
          2. Key Points - The main topics and important information discussed
          3. Decisions Made - Any clear decisions or conclusions reached
          4. Action Items - Tasks that participants agreed to complete (include who is responsible if mentioned)
          
          Here's the transcript:
          ${transcriptText}`
        }
      ],
      temperature: 0.3,
      max_tokens: 800
    });

    return completion.choices[0].message.content || 'Unable to generate summary.';
  } catch (error) {
    console.error('Error summarizing transcript:', error);
    return 'Error generating transcript summary. Please try again later.';
  }
}

/**
 * Extracts specific action items from a meeting transcript
 * @param transcriptText The raw transcript text to analyze
 * @returns List of action items with assignees and deadlines
 */
export async function extractActionItems(transcriptText: string): Promise<any[]> {
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an assistant that extracts action items from meeting transcripts.
           Your job is to identify tasks, assignees, and deadlines mentioned in the transcript.
           Respond with a JSON array of action items.`
        },
        {
          role: "user",
          content: `Extract all action items from this meeting transcript. For each action item, identify:
          1) The task description
          2) Who is assigned to it (if mentioned)
          3) The deadline (if mentioned)
          
          Format your response as a valid JSON array of objects with "task", "assignee", and "deadline" properties.
          If any field is not specified, use null for that field.
          
          Transcript:
          ${transcriptText}`
        }
      ],
      temperature: 0.2,
      max_tokens: 1000,
      response_format: { type: "json_object" }
    });

    try {
      const content = completion.choices[0].message.content || '{"items": []}';
      const parsedResponse = JSON.parse(content);
      
      // Handle different possible formats of response
      if (Array.isArray(parsedResponse)) {
        return parsedResponse;
      } else if (parsedResponse.items && Array.isArray(parsedResponse.items)) {
        return parsedResponse.items;
      } else if (parsedResponse.actionItems && Array.isArray(parsedResponse.actionItems)) {
        return parsedResponse.actionItems;
      } else {
        console.warn('Unexpected response format for action items:', content);
        return [];
      }
    } catch (parseError) {
      console.error('Error parsing action items response:', parseError);
      return [];
    }
  } catch (error) {
    console.error('Error extracting action items:', error);
    return [];
  }
}