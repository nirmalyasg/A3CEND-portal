import { Router, Request, Response } from 'express';
import { db } from '../db';
import { assessmentReports, assessmentResponses, assessmentAssignments } from '@shared/schema';
import { desc, eq, and, or, sql } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';
import { openai } from '../utils/openai';

export const userAssessmentInsightsRouter = Router();

// Get assessment insights for a specific user
userAssessmentInsightsRouter.get('/:userId', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    // Check if user has permission to view this data
    if (req.user?.id !== userId && !req.user?.isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this assessment data'
      });
    }

    // Find the most recent assessment completed by the user
    const recentAssessments = await db.query.assessmentAssignments.findMany({
      where: and(
        eq(assessmentAssignments.assignedToUserId, userId),
        eq(assessmentAssignments.status, 'completed')
      ),
      orderBy: [desc(assessmentAssignments.completedAt)],
      limit: 1,
      with: {
        assessment: true,
        report: true
      }
    });

    if (!recentAssessments.length || !recentAssessments[0].report?.reportData) {
      return res.status(404).json({
        success: false,
        message: 'No assessment data found for this user'
      });
    }

    const mostRecentAssessment = recentAssessments[0];
    const reportData = mostRecentAssessment.report.reportData;

    // Get all responses for this assessment assignment
    const responses = await db.query.assessmentResponses.findMany({
      where: eq(assessmentResponses.assessmentAssignmentId, mostRecentAssessment.id)
    });

    // Calculate the top gaps (biggest differences between self and other ratings)
    const selfResponse = responses.find(response => response.isSelfAssessment);
    const otherResponses = responses.filter(response => !response.isSelfAssessment);
    
    if (!selfResponse?.responseData?.answers || otherResponses.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Insufficient assessment response data found'
      });
    }

    // Format the data for analysis
    const selfAnswers = selfResponse.responseData.answers;
    
    // Aggregate responses from others
    const otherAnswersMap = new Map();
    
    otherResponses.forEach(response => {
      if (response.responseData?.answers) {
        response.responseData.answers.forEach(answer => {
          if (typeof answer.answer === 'number') {
            const key = `${answer.category}-${answer.questionId}-${answer.question}`;
            if (!otherAnswersMap.has(key)) {
              otherAnswersMap.set(key, {
                count: 0,
                total: 0,
                category: answer.category,
                questionId: answer.questionId,
                question: answer.question
              });
            }
            const item = otherAnswersMap.get(key);
            item.total += answer.answer;
            item.count += 1;
          }
        });
      }
    });
    
    // Calculate the average for other responses and find gaps
    const competencyGaps = [];
    
    selfAnswers.forEach(selfAnswer => {
      if (typeof selfAnswer.answer === 'number') {
        const key = `${selfAnswer.category}-${selfAnswer.questionId}-${selfAnswer.question}`;
        if (otherAnswersMap.has(key)) {
          const otherData = otherAnswersMap.get(key);
          const othersAvg = otherData.total / otherData.count;
          const gap = selfAnswer.answer - othersAvg;
          
          competencyGaps.push({
            category: selfAnswer.category,
            competency: selfAnswer.question,
            selfRating: selfAnswer.answer,
            othersRating: othersAvg,
            gap: gap
          });
        }
      }
    });
    
    // Sort by absolute gap value (largest gaps first)
    competencyGaps.sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));
    
    // Take the top 5 gaps
    const topGaps = competencyGaps.slice(0, 5);

    // Extract insights from the report data
    let insights = {
      strengths: reportData.summary?.topStrengths || [],
      developmentAreas: reportData.summary?.topDevelopmentAreas || [],
      blindSpots: [],
      hiddenStrengths: []
    };

    // Find blind spots (areas where self-rating is higher than others)
    const blindSpots = competencyGaps
      .filter(gap => gap.gap > 0.5)
      .slice(0, 3)
      .map(gap => gap.competency);
    
    // Find hidden strengths (areas where others rate higher than self)
    const hiddenStrengths = competencyGaps
      .filter(gap => gap.gap < -0.5)
      .slice(0, 3)
      .map(gap => gap.competency);
    
    insights.blindSpots = blindSpots;
    insights.hiddenStrengths = hiddenStrengths;

    // Process with OpenAI for enhanced insights
    const aiAnalysis = await generateAIAnalysis(reportData);
    
    return res.json({
      success: true,
      data: {
        topGaps,
        insights,
        aiAnalysis
      }
    });
    
  } catch (error) {
    console.error('Error fetching user assessment insights:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching assessment insights',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Generate AI analysis of the assessment data using OpenAI
async function generateAIAnalysis(reportData: any) {
  try {
    // Extract the necessary data from the report
    const prompt = `
    You are an expert executive coach analyzing 360-degree feedback data. 
    Provide detailed, personalized analysis based on this 360 assessment report data:
    
    Overall Score: ${reportData.summary?.overallScore || 'Not available'}
    Response Rate: ${reportData.summary?.responseRate || 'Not available'}
    Top Strengths: ${JSON.stringify(reportData.summary?.topStrengths || [])}
    Top Development Areas: ${JSON.stringify(reportData.summary?.topDevelopmentAreas || [])}
    
    Category Scores: ${JSON.stringify(reportData.categoryScores || [])}
    
    For the analysis, provide:
    1. A brief summary of the overall assessment results
    2. Analysis of strengths and what they indicate about the person's leadership style
    3. Analysis of development opportunities and how they might impact effectiveness
    4. Analysis of any significant gaps between self-perception and others' perception
    5. 3-5 specific, actionable recommendations for development
    
    Format your response as a JSON object with the following structure:
    {
      "summary": "Overall assessment analysis",
      "strengthAnalysis": "Analysis of strengths",
      "developmentAnalysis": "Analysis of development areas",
      "gapAnalysis": "Analysis of perception gaps",
      "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"]
    }
    
    Be specific, insightful, and constructive in your analysis. Focus on patterns and themes.
    `;
    
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 1500
    });
    
    const aiResponse = response.choices[0].message.content || "";
    let parsedResponse;
    
    try {
      // Attempt to parse the JSON response
      parsedResponse = JSON.parse(aiResponse);
    } catch (err) {
      console.error('Error parsing OpenAI response:', err);
      // Fallback to a structured default if parsing fails
      parsedResponse = {
        summary: "Based on the assessment data, we've identified key strengths and development areas for your professional growth.",
        strengthAnalysis: "Your strengths indicate strong capabilities in the areas highlighted in your assessment report.",
        developmentAnalysis: "The development areas indicate opportunities for growth that can enhance your overall effectiveness.",
        gapAnalysis: "There are some differences between your self-perception and how others perceive you in certain areas.",
        recommendations: [
          "Focus on leveraging your strengths while addressing development areas",
          "Consider seeking feedback more regularly to bridge perception gaps",
          "Develop a specific action plan for each development area"
        ]
      };
    }
    
    return parsedResponse;
  } catch (error) {
    console.error('Error generating AI analysis:', error);
    return {
      summary: "We encountered an issue analyzing your assessment data.",
      strengthAnalysis: "Your assessment shows several key strengths that you can leverage.",
      developmentAnalysis: "Your assessment also indicates some development opportunities to focus on.",
      gapAnalysis: "There may be some differences between your self-perception and others' perception in certain areas.",
      recommendations: [
        "Review your assessment results in detail",
        "Discuss results with your manager or a coach",
        "Create a development plan focusing on key areas"
      ]
    };
  }
}