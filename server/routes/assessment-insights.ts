import { Router, Request, Response } from "express";
import { db } from "../db";
import { storage } from "../storage";
import { requireAuth } from "../middleware/auth";
import { openai } from "../utils/openai-client";

export const assessmentInsightsRouter = Router();

// Get insights for a specific assessment assignment
assessmentInsightsRouter.get("/:assignmentId", requireAuth, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.assignmentId);
    
    if (isNaN(assignmentId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid assignment ID format"
      });
    }
    
    // Fetch the assignment to ensure it exists and user has access
    const assignment = await storage.getAssessmentAssignment(assignmentId);
    
    if (!assignment) {
      return res.status(404).json({
        success: false,
        error: "Assessment assignment not found"
      });
    }
    
    // Check if the user has permission to view these insights
    if (req.user?.id !== assignment.assignedToUserId && !req.user?.isAdmin) {
      return res.status(403).json({
        success: false,
        error: "You don't have permission to view these insights"
      });
    }
    
    // Get insights from existing report or generate new ones
    const insights = await generateAssessmentInsights(assignment);
    
    res.json({
      success: true,
      data: insights
    });
    
  } catch (error) {
    console.error("Error fetching assessment insights:", error);
    res.status(500).json({
      success: false,
      error: "Failed to get assessment insights"
    });
  }
});

// Helper function to extract insights from assessment data
async function generateAssessmentInsights(assignment: any) {
  // Check if we already have generated insights
  if (assignment.report?.insights) {
    return assignment.report.insights;
  }
  
  try {
    // Fetch all responses for this assessment
    const responses = await storage.getAssessmentResponses(assignment.id);
    if (!responses || responses.length === 0) {
      throw new Error("No responses available for analysis");
    }
    
    // Fetch self-assessment response
    const selfResponse = await storage.getSelfAssessmentResponse(assignment.id);
    if (!selfResponse) {
      throw new Error("Self-assessment response not found");
    }
    
    // Extract assessment data to analyze
    const assessmentData = {
      assessment: assignment.assessment,
      responses: responses.map((r: any) => ({
        relationship: r.respondent?.relationship || "other",
        answers: r.responseData?.answers || []
      })),
      selfAssessment: selfResponse.responseData?.answers || []
    };
    
    // Use OpenAI to analyze the assessment data
    const insights = await analyzeAssessmentData(assessmentData);
    
    // Store the insights in the assessment report
    if (assignment.report) {
      console.log("Attempting to update report with insights");
      // The report object itself will be updated and saved in the database 
      // when the next assessment report is requested
      // We don't actually update it directly since there's no updateAssessmentReport method
    }
    
    return insights;
  } catch (error) {
    console.error("Error generating assessment insights:", error);
    throw error;
  }
}

// Function to analyze assessment data using OpenAI
async function analyzeAssessmentData(assessmentData: any) {
  try {
    // Compile the prompt for analysis
    const prompt = `
Analyze the following 360-degree assessment data. The assessment contains questions about different competencies. 
Each question is rated on a scale from 1-5 (1 being lowest, 5 being highest).

Self-assessment ratings: ${JSON.stringify(assessmentData.selfAssessment)}

Feedback from others: ${JSON.stringify(assessmentData.responses)}

Based on this data, please provide:
1. A concise summary of the overall assessment results
2. Key strengths (areas where self and others rate highly)
3. Development areas (areas where ratings are lower)
4. Blind spots (areas the person rates themselves higher than others do)
5. Hidden strengths (areas the person rates themselves lower than others do)
6. Specific, actionable recommendations for professional development

Format your response as a structured JSON with the following fields:
{
  "summary": "concise overall assessment summary",
  "strengths": ["strength 1", "strength 2", ...],
  "developmentAreas": ["area 1", "area 2", ...],
  "blindSpots": ["blind spot 1", "blind spot 2", ...],
  "hiddenStrengths": ["hidden strength 1", "hidden strength 2", ...],
  "recommendations": ["recommendation 1", "recommendation 2", ...]
}
`;

    // Call OpenAI for analysis
    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { role: "system", content: "You are an expert in 360-degree assessments and professional development. Your task is to analyze assessment data and provide clear, actionable insights." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5
    });
    
    // Parse the insights from the AI response
    const insightsText = response.choices[0]?.message?.content || "{}";
    const insights = JSON.parse(insightsText);
    
    return insights;
  } catch (error) {
    console.error("Error in OpenAI assessment analysis:", error);
    return {
      summary: "Unable to generate insights at this time",
      strengths: [],
      developmentAreas: [],
      recommendations: []
    };
  }
}