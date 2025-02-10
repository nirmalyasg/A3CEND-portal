import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function chunkText(text: string, maxChunkSize: number = 8000): string[] {
  const chunks: string[] = [];
  let currentChunk = "";

  // Split by paragraphs or double newlines
  const paragraphs = text.split(/\n\s*\n/);

  for (const paragraph of paragraphs) {
    if ((currentChunk + paragraph).length <= maxChunkSize) {
      currentChunk += (currentChunk ? "\n\n" : "") + paragraph;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk);
        currentChunk = paragraph;
      } else {
        // If a single paragraph is too long, split by sentences
        const sentences = paragraph.match(/[^.!?]+[.!?]+/g) || [paragraph];
        for (const sentence of sentences) {
          if (sentence.length > maxChunkSize) {
            console.warn("Sentence too long, may need to truncate");
            chunks.push(sentence.slice(0, maxChunkSize));
          } else {
            chunks.push(sentence);
          }
        }
      }
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}

export async function extractSkillsFromResume(text: string): Promise<string[]> {
  try {
    console.log("Starting skill extraction process");
    const chunks = chunkText(text);
    console.log(`Split text into ${chunks.length} chunks`);

    const allSkills = new Set<string>();

    for (const chunk of chunks) {
      try {
        const response = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content: "You are a skilled HR professional specializing in skill extraction from resumes. Extract and list all technical and soft skills mentioned in the text. Focus on specific skills, technologies, and competencies. Return the response as a JSON array of strings.",
            },
            {
              role: "user",
              content: chunk,
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
          max_tokens: 1000,
        });

        if (!response.choices[0].message.content) {
          console.warn("Empty response from OpenAI");
          continue;
        }

        const result = JSON.parse(response.choices[0].message.content);
        if (Array.isArray(result.skills)) {
          result.skills.forEach((skill: string) => allSkills.add(skill.trim()));
        }
      } catch (chunkError) {
        console.error("Error processing chunk:", chunkError);
        // Continue with other chunks even if one fails
      }
    }

    const uniqueSkills = Array.from(allSkills);
    console.log(`Extracted ${uniqueSkills.length} unique skills`);
    return uniqueSkills;

  } catch (error) {
    console.error("Error extracting skills:", error);
    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase();
      if (errorMessage.includes("rate limit") || errorMessage.includes("too large")) {
        throw new Error("The resume is too large to process at once. Please try again in a few minutes.");
      }
    }
    throw new Error("Failed to extract skills from resume");
  }
}