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
        console.log("\nProcessing chunk text sample:", chunk.substring(0, 200));

        const response = await openai.chat.completions.create({
          model: "gpt-4",
          messages: [
            {
              role: "system",
              content: `Extract only the company names where the person has worked. Return them as a JSON object with a 'companies' array of strings. Include only clear company names from work experience or employment history sections.`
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

        console.log("OpenAI response:", content);

        const result = JSON.parse(content);
        if (Array.isArray(result.companies)) {
          result.companies.forEach((company: string) => allSkills.add(company.trim()));
        }

        processedChunks++;
        console.log(`Processed chunk ${processedChunks}/${chunks.length}`);

      } catch (chunkError) {
        console.error("Error processing chunk:", chunkError);
        // Continue with other chunks
      }
    }

    const uniqueSkills = Array.from(allSkills);
    console.log(`Extracted ${uniqueSkills.length} unique companies`);

    if (uniqueSkills.length === 0) {
      throw new Error("Could not find any company names in the resume. Please check if the resume content is readable and contains employment history.");
    }

    return uniqueSkills;

  } catch (error) {
    console.error("Error extracting companies:", error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to extract companies from resume");
  }
}