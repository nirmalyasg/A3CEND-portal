import { Router, Request, Response } from "express";
import { requireAuth } from "../middleware/auth";
import { storage } from "../storage";
import { db } from "../db";
import { eq, desc } from "drizzle-orm";
import { assessmentResponses, assessmentRespondents, assessmentAssignments, assessments } from "../../shared/schema";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export const assessmentInsightsRouter = Router();

// Get 360 assessment insights for a user
assessmentInsightsRouter.get("/:assignmentId", requireAuth, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.assignmentId);
    
    if (isNaN(assignmentId)) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid assignment ID" 
      });
    }
    
    // Get the assessment assignment with populated related data
    const assignment = await storage.getAssessmentAssignment(assignmentId);
    
    if (!assignment) {
      return res.status(404).json({ success: false, error: "Assessment assignment not found" });
    }
    
    // Validate the user has access to this assignment
    if (assignment.assignedToUserId !== req.user?.id && !req.user?.isAdmin) {
      return res.status(403).json({ success: false, error: "You don't have permission to access this assessment" });
    }
    
    // Get all responses for this assignment
    const responses = await storage.getAssessmentResponses(assignmentId);
    if (!responses || responses.length === 0) {
      return res.status(404).json({ success: false, error: "No responses found for this assessment" });
    }
    
    // Get the self-assessment response
    const selfAssessment = await storage.getSelfAssessmentResponse(assignmentId);
    
    // Prepare data for OpenAI analysis
    const analysisData = {
      assignment,
      responses,
      selfAssessment
    };
    
    // Generate insights using OpenAI
    const insights = await generateAssessmentInsights(analysisData);
    
    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error("Error generating assessment insights:", error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to generate assessment insights" 
    });
  }
});

// Function to generate insights from assessment data using OpenAI
async function generateAssessmentInsights(data: any) {
  try {
    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OpenAI API key is not configured");
    }

    // Format assessment data for OpenAI
    const { assignment, responses, selfAssessment } = data;
    
    // Extract assessment questions
    const questions = assignment.assessment?.questions || [];
    
    // Format the assessment data in a structured way for OpenAI
    const formattedData = {
      assessmentTitle: assignment.assessment?.title || "360 Degree Assessment",
      assessmentDescription: assignment.assessment?.description || "",
      questions: questions.map((q: any) => ({
        id: q.id,
        question: q.question,
        competency: q.competency
      })),
      selfAssessment: selfAssessment ? {
        responses: selfAssessment.responses.map((r: any) => ({
          questionId: r.questionId,
          rating: r.rating,
          comments: r.comments
        }))
      } : null,
      peerResponses: responses.filter((r: any) => r.respondentId !== null).map((response: any) => {
        const respondent = assignment.respondents?.find((r: any) => r.id === response.respondentId);
        return {
          relationship: respondent?.relationship || "Unknown",
          responses: response.responses.map((r: any) => ({
            questionId: r.questionId,
            rating: r.rating,
            comments: r.comments
          }))
        };
      })
    };

    // Create a system prompt for the OpenAI analysis
    const systemPrompt = `You are an expert coach and career development specialist analyzing a 360-degree feedback assessment. 
Your task is to analyze the assessment data provided and generate meaningful, actionable insights.

The assessment data includes:
1. Self-assessment responses from the individual
2. Feedback responses from peers, managers, direct reports and others

For each competency assessed, analyze the ratings and comments to identify:
- Areas of strength (where ratings are consistently high)
- Areas for development (where ratings are consistently low or there's a gap between self-perception and others' feedback)
- Blind spots (where self-rating is higher than others' ratings)
- Hidden strengths (where others' ratings are higher than self-rating)

Format your response as a JSON object with the following structure:
{
  "summary": "A concise 2-3 sentence overview of the key findings",
  "strengths": ["List 3-5 key strengths with brief explanations"],
  "developmentAreas": ["List 3-5 key development areas with brief explanations"],
  "blindSpots": ["List any blind spots identified"],
  "hiddenStrengths": ["List any hidden strengths identified"],
  "recommendations": ["Provide 3-5 specific, actionable development recommendations"]
}

Focus on being specific, actionable, and constructive. Use professional development terminology and reference specific competencies from the assessment.`;

    // Make the OpenAI API call
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: JSON.stringify(formattedData, null, 2)
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5,
      max_tokens: 2000
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content from OpenAI");
    }

    // Parse the JSON response
    const insights = JSON.parse(content);
    return insights;
  } catch (error) {
    console.error("Error in OpenAI assessment insights generation:", error);
    throw error;
  }
}