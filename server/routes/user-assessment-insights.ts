import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { analyzeAssessmentResponses } from '../utils/openai';
import { fasterAnalyzeAssessmentResponses } from '../utils/faster-openai-insights';
import { z } from 'zod';
import { AssessmentAssignment, AssessmentResponse, assessmentReports } from '@shared/schema';
import { eq } from 'drizzle-orm';
import OpenAI from 'openai';
import { db } from '../db';

// Initialize OpenAI with API key from environment variable
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Interface for competency gap analysis
interface CompetencyGap {
  category: string;
  competency: string;
  selfRating: number;
  othersRating: number;
  gap: number;
  absoluteGap: number;
  questionId?: number;
}

// Interface for response answer structure matching the schema
interface AssessmentResponseAnswer {
  questionId: number;
  question: string;
  answer: string | number;
  category: string;
}

// Interface for the full response data
interface AssessmentResponseData {
  answers: AssessmentResponseAnswer[];
  comments?: string;
  timestamp: string;
  isDraft?: boolean;
}

const router = Router();

/**
 * GET /api/users/:userId/assessment-insights
 * Returns AI-generated insights from user assessment responses
 */
router.get('/:userId/assessment-insights', async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid user ID' 
      });
    }
    
    console.log(`Fetching assessment insights for user ${userId}`);
    
    // Get all assessments the user has been assigned
    const userAssignments = await storage.getUserAssessmentAssignments(userId);
    
    if (!userAssignments || userAssignments.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No assessment assignments found for this user'
      });
    }
    
    console.log(`Found ${userAssignments.length} assessment assignments`);
    
    // Get 360-degree assessments (those with respondents)
    const is360Assignments = userAssignments.filter((a) => a.assessment && a.assessment.is360Assessment);
    
    if (is360Assignments.length === 0) {
      console.log('No 360-degree assessments found, checking for other assessments');
      
      // If no 360 assessments, get the most recent assessment with responses
      const latestAssignment = userAssignments
        .sort((a, b) => {
          const dateA = a.expiresAt || a.createdAt;
          const dateB = b.expiresAt || b.createdAt;
          return new Date(dateB!).getTime() - new Date(dateA!).getTime();
        })[0];
      
      if (!latestAssignment) {
        return res.status(404).json({
          success: false,
          error: 'No assessment with responses found for this user'
        });
      }
      
      // Get responses for this assignment
      const responses = await storage.getAssessmentResponses(latestAssignment.id);
      
      if (!responses || responses.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'No assessment responses found for this user'
        });
      }
      
      console.log(`Found ${responses.length} responses for non-360 assessment`);
      
      // Get the full assignment with report data
      const fullAssignment = await storage.getAssessmentAssignment(latestAssignment.id);
      
      // Check if we already have cached insights
      // Use 'any' type to access the insights property that might be added dynamically
      if ((fullAssignment?.report?.reportData as any)?.insights) {
        console.log('Using cached assessment insights from report');
        
        return res.json({
          success: true,
          data: (fullAssignment!.report!.reportData as any).insights,
          metadata: {
            assessmentType: 'standard',
            assessmentTitle: latestAssignment.assessment?.title || 'Assessment',
            responseCount: responses.length,
            cached: true
          }
        });
      }
      
      // No cached insights, analyze with OpenAI using the faster implementation
      console.log('No cached insights found, generating new analysis');
      const insights = await fasterAnalyzeAssessmentResponses(responses);
      
      // Cache the insights in the assessment report if it exists
      if (fullAssignment?.report) {
        try {
          // Update the existing report with the new insights
          const reportData = {
            ...fullAssignment.report.reportData,
            insights: insights
          };
          
          // Use the DB interface to update the report
          await db.update(assessmentReports)
            .set({
              reportData: reportData,
              updatedAt: new Date()
            })
            .where(eq(assessmentReports.id, fullAssignment.report.id));
            
          console.log('Updated assessment report with cached insights');
        } catch (error) {
          console.error('Error caching assessment insights:', error);
        }
      }
      
      return res.json({
        success: true,
        data: insights,
        metadata: {
          assessmentType: 'standard',
          assessmentTitle: latestAssignment.assessment?.title || 'Assessment',
          responseCount: responses.length,
          cached: false
        }
      });
    }
    
    // Process 360 assessment (prioritize this if available)
    console.log(`Found ${is360Assignments.length} 360-degree assessments`);
    
    // Select the most recent 360 assessment
    const latest360Assignment = is360Assignments
      .sort((a, b) => {
        const dateA = a.expiresAt || a.createdAt;
        const dateB = b.expiresAt || b.createdAt;
        return new Date(dateB!).getTime() - new Date(dateA!).getTime();
      })[0];
    
    if (!latest360Assignment) {
      return res.status(404).json({
        success: false,
        error: 'No valid 360 assessment found for this user'
      });
    }
    
    // Get all responses for this assignment
    const responses = await storage.getAssessmentResponses(latest360Assignment.id);
    
    if (!responses || responses.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No assessment responses found for 360 assessment'
      });
    }
    
    console.log(`Found ${responses.length} responses for 360 assessment`);
    
    // Get the full assignment with report data
    const fullAssignment = await storage.getAssessmentAssignment(latest360Assignment.id);
    
    // Check if we already have cached insights
    // Use 'any' type to access the insights property that might be added dynamically
    if ((fullAssignment?.report?.reportData as any)?.insights) {
      console.log('Using cached 360 assessment insights from report');
      
      return res.json({
        success: true,
        data: (fullAssignment!.report!.reportData as any).insights,
        metadata: {
          assessmentType: '360',
          assessmentTitle: latest360Assignment.assessment?.title || 'Assessment',
          responseCount: responses.length,
          selfAssessmentIncluded: responses.some((r: AssessmentResponse) => r.isSelfAssessment),
          respondentCount: responses.filter((r: AssessmentResponse) => !r.isSelfAssessment).length,
          cached: true
        }
      });
    }
    
    // No cached insights, analyze with OpenAI using the faster implementation
    console.log('No cached 360 insights found, generating new analysis');
    const insights = await fasterAnalyzeAssessmentResponses(responses);
    
    // Cache the insights in the assessment report if it exists
    if (fullAssignment?.report) {
      try {
        // Update the existing report with the new insights
        const reportData = {
          ...fullAssignment.report.reportData,
          insights: insights
        };
        
        // Use the DB interface to update the report
        // Cast to any to avoid TypeScript complaints about the reportData structure
        await db.update(assessmentReports)
          .set({
            reportData: reportData as any,
            updatedAt: new Date()
          })
          .where(eq(assessmentReports.id, fullAssignment.report.id));
          
        console.log('Updated 360 assessment report with cached insights');
      } catch (error) {
        console.error('Error caching 360 assessment insights:', error);
      }
    }
    
    return res.json({
      success: true,
      data: insights,
      metadata: {
        assessmentType: '360',
        assessmentTitle: latest360Assignment.assessment?.title || 'Assessment',
        responseCount: responses.length,
        selfAssessmentIncluded: responses.some((r: AssessmentResponse) => r.isSelfAssessment),
        respondentCount: responses.filter((r: AssessmentResponse) => !r.isSelfAssessment).length,
        cached: false
      }
    });
    
  } catch (error) {
    console.error('Error fetching assessment insights:', error);
    return res.status(500).json({
      success: false,
      error: 'Unable to fetch assessment insights'
    });
  }
});

/**
 * GET /api/user-assessment-insights/:userId/assessment-responses
 * Returns detailed assessment response data for 360 assessments,
 * focusing on questions where there's a difference between self-assessment 
 * and respondent evaluations
 */
router.get('/:userId/assessment-responses', async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid user ID' 
      });
    }
    
    console.log(`Fetching detailed assessment responses for user ${userId}`);
    
    // Get all assessments the user has been assigned
    const userAssignments = await storage.getUserAssessmentAssignments(userId);
    
    if (!userAssignments || userAssignments.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No assessment assignments found for this user'
      });
    }
    
    // Filter for 360-degree assessments only
    const is360Assignments = userAssignments.filter((a) => a.assessment && a.assessment.is360Assessment);
    
    if (is360Assignments.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No 360-degree assessments found for this user'
      });
    }
    
    // Select the most recent 360 assessment
    const latest360Assignment = is360Assignments
      .sort((a, b) => {
        const dateA = a.expiresAt || a.createdAt;
        const dateB = b.expiresAt || b.createdAt;
        return new Date(dateB!).getTime() - new Date(dateA!).getTime();
      })[0];
    
    if (!latest360Assignment || !latest360Assignment.assessment) {
      return res.status(404).json({
        success: false,
        error: 'No valid 360 assessment found for this user'
      });
    }
    
    // Get all responses for this assignment
    const responses = await storage.getAssessmentResponses(latest360Assignment.id);
    
    if (!responses || responses.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No assessment responses found for 360 assessment'
      });
    }
    
    // Separate self-assessment from others' responses
    const selfResponse = responses.find(r => r.isSelfAssessment);
    const otherResponses = responses.filter(r => !r.isSelfAssessment);
    
    if (!selfResponse) {
      return res.status(404).json({
        success: false,
        error: 'Self-assessment response not found'
      });
    }
    
    if (otherResponses.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No respondent evaluations found'
      });
    }
    
    console.log(`Found ${responses.length} responses (${otherResponses.length} from others) for 360 assessment`);

    // Extract competency questions from the assessment
    const assessmentQuestions = latest360Assignment.assessment.questions || [];
    
    // Process the self assessment responses
    const selfAnswers = selfResponse.responseData?.answers || [];
    
    // Initialize maps to collect data
    const questionsWithComments = new Map<number, {
      competency: string,
      category: string,
      comments: string[]
    }>();
    
    // Populate with assessment questions first
    assessmentQuestions.forEach(q => {
      if (q.id) {
        const category = q.category || 'Uncategorized';
        // Get the best available question text or competency name
        const competency = (q as any).competency || q.question || `Question ${q.id}`;
        
        questionsWithComments.set(q.id, {
          competency,
          category,
          comments: []
        });
      }
    });
    
    // Calculate average ratings for each question from other respondents
    // Also collect all comments
    const otherAnswersMap = new Map<number, {
      sum: number, 
      count: number, 
      avg: number,
      comments: string[]
    }>();
    
    otherResponses.forEach(response => {
      const answers = response.responseData?.answers || [];
      
      // Process comments at the response level
      const responseComments = response.responseData?.comments;
      if (responseComments && responseComments.trim()) {
        // For now, we'll associate the comment with the first answered question, if any
        const firstAnswer = answers[0];
        if (firstAnswer && firstAnswer.questionId) {
          // Initialize if not exists
          if (!otherAnswersMap.has(firstAnswer.questionId)) {
            otherAnswersMap.set(firstAnswer.questionId, {
              sum: 0,
              count: 0,
              avg: 0,
              comments: []
            });
          }
          
          // Add the comment to both maps
          otherAnswersMap.get(firstAnswer.questionId)!.comments.push(responseComments.trim());
          
          if (questionsWithComments.has(firstAnswer.questionId)) {
            questionsWithComments.get(firstAnswer.questionId)!.comments.push(responseComments.trim());
          }
        }
      }
      
      // Process numeric answers
      answers.forEach(answer => {
        if (answer.questionId) {
          // Initialize if not exists
          if (!otherAnswersMap.has(answer.questionId)) {
            otherAnswersMap.set(answer.questionId, {
              sum: 0,
              count: 0,
              avg: 0,
              comments: []
            });
          }
          
          const current = otherAnswersMap.get(answer.questionId)!;
          
          // Add numeric rating if available
          if (typeof answer.answer === 'number') {
            current.sum += answer.answer;
            current.count += 1;
            current.avg = current.sum / current.count;
          }
        }
      });
    });
    
    // Calculate gaps between self and others' assessments
    const competencyGaps: CompetencyGap[] = [];
    const highestRatedQuestions: any[] = [];
    const lowestRatedQuestions: any[] = [];
    
    selfAnswers.forEach(selfAnswer => {
      if (typeof selfAnswer.answer === 'number' && selfAnswer.questionId) {
        const otherAnswer = otherAnswersMap.get(selfAnswer.questionId);
        
        if (otherAnswer && otherAnswer.count > 0) {
          // Find the question details from assessment structure
          const question = assessmentQuestions.find(q => q.id === selfAnswer.questionId);
          const category = question?.category || 'Uncategorized';
          // Get the competency name from either the question or the answer
          const questionCompetency = question ? 
            (question as any).competency || question.question : null;
          
          const competency = questionCompetency || 
                            selfAnswer.category || 
                            selfAnswer.question || 
                            `Question ${selfAnswer.questionId}`;
          
          const gap = selfAnswer.answer - otherAnswer.avg;
          
          competencyGaps.push({
            category,
            competency,
            selfRating: selfAnswer.answer,
            othersRating: parseFloat(otherAnswer.avg.toFixed(2)),
            gap: parseFloat(gap.toFixed(2)),
            absoluteGap: parseFloat(Math.abs(gap).toFixed(2)),
            questionId: selfAnswer.questionId
          });
        }
      }
    });
    
    // Sort by absolute gap size (largest first)
    competencyGaps.sort((a, b) => b.absoluteGap - a.absoluteGap);
    
    // Extract questions with highest and lowest ratings
    // Convert the otherAnswersMap to an array and sort
    const ratedQuestions = Array.from(otherAnswersMap.entries())
      .filter(([_, data]) => data.count > 0)
      .map(([questionId, data]) => {
        const question = assessmentQuestions.find(q => q.id === questionId);
        const category = question?.category || 'Uncategorized';
        const competency = question ? 
          (question as any).competency || question.question : `Question ${questionId}`;
        const selfRating = selfAnswers.find(a => a.questionId === questionId)?.answer;
        
        return {
          questionId,
          competency,
          category,
          selfRating: typeof selfRating === 'number' ? selfRating : null,
          othersRating: parseFloat(data.avg.toFixed(2))
        };
      });
    
    // Get top 3 highest rated questions
    const highestRated = [...ratedQuestions].sort((a, b) => b.othersRating - a.othersRating).slice(0, 3);
    
    // Get top 3 lowest rated questions
    const lowestRated = [...ratedQuestions].sort((a, b) => a.othersRating - b.othersRating).slice(0, 3);
    
    // Extract questions with comments
    const commentedQuestions = Array.from(questionsWithComments.entries())
      .filter(([_, data]) => data.comments.length > 0)
      .map(([questionId, data]) => {
        const selfRating = selfAnswers.find(a => a.questionId === questionId)?.answer;
        const othersRating = otherAnswersMap.get(questionId)?.avg || 0;
        
        return {
          questionId,
          competency: data.competency,
          category: data.category,
          selfRating: typeof selfRating === 'number' ? selfRating : null,
          othersRating: parseFloat(othersRating.toFixed(2)),
          comments: data.comments
        };
      });
    
    // Format the data for OpenAI analysis
    const analysisData = {
      assessmentTitle: latest360Assignment.assessment.title,
      assessmentType: latest360Assignment.assessment.type || '360',
      significantGaps: competencyGaps.slice(0, 5), // Top 5 gaps
      highestRatedQuestions: highestRated,
      lowestRatedQuestions: lowestRated,
      questionsWithComments: commentedQuestions,
      metadata: {
        responseCount: responses.length,
        selfAssessmentIncluded: true,
        respondentCount: otherResponses.length
      }
    };
    
    // Send analysis data to OpenAI for processing
    try {
      // Format prompt for OpenAI
      const prompt = `
      Please analyze this 360-degree feedback assessment data and provide a comprehensive summary:
      
      Assessment: ${analysisData.assessmentTitle}
      
      ### Questions with Significant Differences (Self vs Others):
      ${analysisData.significantGaps.map(gap => 
        `- ${gap.competency}: Self rated ${gap.selfRating}, Others rated ${gap.othersRating} (Difference: ${gap.gap > 0 ? '+' : ''}${gap.gap})`
      ).join('\n')}
      
      ### Highest Rated Competencies:
      ${analysisData.highestRatedQuestions.map(q => 
        `- ${q.competency}: ${q.othersRating}/5 (Self: ${q.selfRating || 'N/A'})`
      ).join('\n')}
      
      ### Lowest Rated Competencies:
      ${analysisData.lowestRatedQuestions.map(q => 
        `- ${q.competency}: ${q.othersRating}/5 (Self: ${q.selfRating || 'N/A'})`
      ).join('\n')}
      
      ### Questions with Comments:
      ${analysisData.questionsWithComments.map(q => 
        `- ${q.competency} (Rating: ${q.othersRating}/5):\n  ${q.comments.map(c => `"${c}"`).join('\n  ')}`
      ).join('\n\n')}
      
      Please provide:
      1. A concise executive summary of the overall assessment
      2. 3-5 key strengths identified in this assessment
      3. 3-5 development areas that need attention
      4. Specific insights about self-perception versus others' perceptions
      5. 2-3 practical recommendations for development
      
      Format your response as a JSON object with these fields:
      {
        "summary": "Overall assessment summary",
        "strengths": ["Strength 1", "Strength 2", "Strength 3"],
        "developmentAreas": ["Area 1", "Area 2", "Area 3"],
        "perceptionInsights": "Analysis of self vs. others perception gaps",
        "recommendations": ["Recommendation 1", "Recommendation 2"]
      }
      `;
      
      // Call OpenAI for analysis
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo-1106", // Using a recent model that supports JSON response
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: 
              "You are an expert assessment analyst specializing in 360-degree evaluations. " +
              "Analyze assessment data to identify strengths, development areas, and gaps between self and other perceptions. " +
              "Provide objective, constructive insights based on competency scores. " +
              "Format your response as a JSON object as specified."
          },
          { role: "user", content: prompt }
        ],
        temperature: 0.4,
        max_tokens: 1500
      });
      
      // Parse the response
      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No response content received from OpenAI");
      }
      
      // Parse the JSON response and combine with our data
      const analysisResult = JSON.parse(content);
      
      // Return the combined data
      return res.json({
        success: true,
        data: {
          ...analysisResult,
          rawData: {
            significantGaps: analysisData.significantGaps,
            highestRatedQuestions: analysisData.highestRatedQuestions,
            lowestRatedQuestions: analysisData.lowestRatedQuestions,
            questionsWithComments: analysisData.questionsWithComments
          }
        }
      });
    } catch (error) {
      console.error('Error processing with OpenAI:', error);
      
      // If OpenAI fails, return the raw data
      return res.json({
        success: true,
        data: analysisData
      });
    }
    
  } catch (error) {
    console.error('Error fetching detailed assessment responses:', error);
    return res.status(500).json({
      success: false,
      error: 'Unable to fetch assessment responses'
    });
  }
});

/**
 * POST /api/user-assessment-insights/:userId/analyze-responses
 * Analyzes assessment responses and generates insights using OpenAI
 */
router.post('/:userId/analyze-responses', async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid user ID' 
      });
    }
    
    // Validate request body
    const { assessmentData } = req.body;
    
    if (!assessmentData) {
      return res.status(400).json({
        success: false,
        error: 'Assessment data is required'
      });
    }
    
    console.log('Analyzing assessment data with OpenAI...');
    
    // Create a prompt for OpenAI analysis
    const prompt = `
    Analyze the following 360 assessment data:
    ${JSON.stringify(assessmentData, null, 2)}
    
    Please provide an analysis with:
    1. A concise summary (1-2 paragraphs)
    2. 3-5 key strengths (as strings in an array)
    3. 3-5 key development areas (as strings in an array)
    4. For each development area, provide specific advice on how to improve
    5. 3-5 specific actionable recommendations
    
    Focus particularly on the competency gaps, where there's a difference between self-assessment and respondent evaluations.
    
    Format as JSON with these fields: 
    - summary (string)
    - strengths (array of strings)
    - developmentAreas (array of objects with "competency" and "advice" fields)
    - recommendations (array of strings)
    
    Each strength and development area should be a complete sentence mentioning the competency name and providing context.
    `;
    
    // Check if OpenAI API key is available
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: 'OpenAI API key is not configured'
      });
    }
    
    // Call OpenAI for analysis
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo-1106", // Using a recent model that supports JSON response
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: 
            "You are an expert assessment analyst specializing in 360-degree evaluations. " +
            "Analyze assessment data to identify strengths, development areas, and gaps between self and other perceptions. " +
            "Provide objective, constructive insights based on competency scores. " +
            "Format your response as a JSON object as specified."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.4,
      max_tokens: 1500
    });
    
    // Parse the response
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }
    
    // Parse the JSON response
    const analysisResult = JSON.parse(content);
    
    return res.json({
      success: true,
      data: analysisResult
    });
    
  } catch (error) {
    console.error('Error analyzing assessment responses:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'An unknown error occurred'
    });
  }
});

export const userAssessmentInsightsRouter = router;