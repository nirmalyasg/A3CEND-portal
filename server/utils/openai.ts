import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function chunkText(text: string, maxChunkSize: number = 12000): string[] {
  const chunks: string[] = [];
  let currentChunk = "";

  // Split by paragraphs
  const paragraphs = text.split(/\n\s*\n/);

  for (const paragraph of paragraphs) {
    if ((currentChunk + paragraph).length <= maxChunkSize) {
      currentChunk += (currentChunk ? "\n\n" : "") + paragraph;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk);
        currentChunk = paragraph;
      } else {
        chunks.push(paragraph);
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
    let processedChunks = 0;

    for (const chunk of chunks) {
      try {
        const response = await openai.chat.completions.create({
          model: "gpt-4",
          messages: [
            {
              role: "system",
              content: `You are an expert skills analyzer for resumes. Your task is to extract both explicit and implicit skills from resume text.

Instructions:
1. Analyze the entire text thoroughly, including:
   - Work experience descriptions
   - Project descriptions
   - Technical skills sections
   - Education and certifications
   - Achievements and responsibilities

2. Extract these types of skills:
   - Technical skills (programming languages, tools, platforms)
   - Domain knowledge (industry-specific expertise)
   - Soft skills (demonstrated through achievements)
   - Methodologies and processes
   - Tools and technologies

3. Focus on specific, concrete skills - avoid generic terms.
4. Look for skills implied in project descriptions and achievements.

Return the skills as a JSON object with a 'skills' array containing unique, specific skills.`
            },
            {
              role: "user",
              content: chunk,
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.3,
          max_tokens: 500,
        });

        const content = response.choices[0].message.content;
        if (!content) {
          console.warn("Empty response from OpenAI for chunk:", processedChunks + 1);
          continue;
        }

        const result = JSON.parse(content);
        if (Array.isArray(result.skills)) {
          result.skills.forEach((skill: string) => allSkills.add(skill.trim()));
        }

        processedChunks++;
        console.log(`Processed chunk ${processedChunks}/${chunks.length}`);

      } catch (chunkError) {
        console.error("Error processing chunk:", chunkError);
        // Continue with other chunks
      }
    }

    const uniqueSkills = Array.from(allSkills);
    console.log(`Extracted ${uniqueSkills.length} unique skills`);

    if (uniqueSkills.length === 0) {
      throw new Error("No skills could be extracted from the resume. Please check if the resume content is readable and contains relevant experience sections.");
    }

    return uniqueSkills;

  } catch (error) {
    console.error("Error extracting skills:", error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to extract skills from resume");
  }
}