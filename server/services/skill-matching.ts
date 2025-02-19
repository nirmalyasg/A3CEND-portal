import OpenAI from "openai";
import { Role, Employee } from "@shared/schema";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
export async function calculateSkillMatch(
  roleSkills: { name: string; definition: string }[],
  employeeSkills: { name: string; level: string; yearsOfExperience: number }[]
): Promise<number> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a skill matching expert. Analyze the skills required for a role and compare them with an employee's skills.
          Consider factors like:
          - Direct skill name matches and their proficiency levels
          - Semantic similarity between skills (e.g. "JavaScript" is related to "TypeScript")
          - Experience level and years of experience
          - Related or transferable skills
          - Weight recent experience more heavily

          The role skills include their definitions to help with semantic matching.
          Employee skills include level (beginner/intermediate/expert) and years of experience.

          Provide a percentage match score between 0 and 100.
          Respond with a JSON object containing only the match percentage.`,
        },
        {
          role: "user",
          content: JSON.stringify({
            roleSkills,
            employeeSkills,
          }),
        },
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content);
    return Math.min(100, Math.max(0, result.matchPercentage));
  } catch (error) {
    console.error("Error calculating skill match:", error);
    return 0;
  }
}

export async function getEmployeeSkillMatches(
  roleId: number,
  roleSkills: { name: string; definition: string }[],
  employees: Employee[]
): Promise<Array<{ employeeId: number; matchPercentage: number }>> {
  const matches = await Promise.all(
    employees.map(async (employee) => {
      const matchPercentage = await calculateSkillMatch(roleSkills, employee.skills || []);
      return {
        employeeId: employee.id,
        matchPercentage,
      };
    })
  );

  // Sort by match percentage in descending order
  return matches.sort((a, b) => b.matchPercentage - a.matchPercentage);
}