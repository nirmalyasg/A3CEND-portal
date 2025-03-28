import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { analyzeAssessmentResponses } from '../utils/openai';
import { fasterAnalyzeAssessmentResponses } from '../utils/faster-openai-insights';
import { z } from 'zod';
import { AssessmentAssignment, AssessmentResponse } from '@shared/schema';
import OpenAI from 'openai';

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
      
      // Analyze with OpenAI using the faster implementation
      const insights = await fasterAnalyzeAssessmentResponses(responses);
      
      return res.json({
        success: true,
        data: insights,
        metadata: {
          assessmentType: 'standard',
          assessmentTitle: latestAssignment.assessment?.title || 'Assessment',
          responseCount: responses.length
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
    
    // Analyze with OpenAI using the faster implementation
    const insights = await fasterAnalyzeAssessmentResponses(responses);
    
    return res.json({
      success: true,
      data: insights,
      metadata: {
        assessmentType: '360',
        assessmentTitle: latest360Assignment.assessment?.title || 'Assessment',
        responseCount: responses.length,
        selfAssessmentIncluded: responses.some((r: AssessmentResponse) => r.isSelfAssessment),
        respondentCount: responses.filter((r: AssessmentResponse) => !r.isSelfAssessment).length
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
    
    // Process and average others' responses
    const otherAnswersMap = new Map<number, {sum: number, count: number, avg: number}>();
    
    // Calculate average ratings for each question from other respondents
    otherResponses.forEach(response => {
      const answers = response.responseData?.answers || [];
      answers.forEach(answer => {
        if (typeof answer.answer === 'number' && answer.questionId) {
          const current = otherAnswersMap.get(answer.questionId) || {sum: 0, count: 0, avg: 0};
          current.sum += answer.answer;
          current.count += 1;
          current.avg = current.sum / current.count;
          otherAnswersMap.set(answer.questionId, current);
        }
      });
    });
    
    // Calculate gaps between self and others' assessments
    const competencyGaps: CompetencyGap[] = [];
    
    selfAnswers.forEach(selfAnswer => {
      if (typeof selfAnswer.answer === 'number' && selfAnswer.questionId) {
        const otherAnswer = otherAnswersMap.get(selfAnswer.questionId);
        
        if (otherAnswer) {
          // Find the question details from assessment structure
          const question = assessmentQuestions.find(q => q.id === selfAnswer.questionId);
          const category = question?.category || 'Uncategorized';
          // Get the competency name from either the question or the answer
          // Since the question object doesn't have a competency field in the type definition,
          // we need to use a more generic approach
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
            absoluteGap: parseFloat(Math.abs(gap).toFixed(2))
          });
        }
      }
    });
    
    // Sort by absolute gap size (largest first)
    competencyGaps.sort((a, b) => b.absoluteGap - a.absoluteGap);
    
    // Prepare detailed response data for AI analysis
    const detailedResponseData = {
      assessmentTitle: latest360Assignment.assessment.title,
      assessmentType: latest360Assignment.assessment.type || '360',
      questions: assessmentQuestions,
      selfResponse: selfAnswers,
      otherResponses: otherResponses.map(r => {
        // Get relationship information from the database if available
        let relationship = 'Other';
        if (r.respondentId) {
          // If we had a proper relationship field we would use it here
          // For now we'll just use a generic label
          relationship = 'Colleague';
        }
        return {
          relationship,
          responses: r.responseData?.answers || []
        };
      }),
      competencyGaps: competencyGaps,
      metadata: {
        responseCount: responses.length,
        selfAssessmentIncluded: true,
        respondentCount: otherResponses.length
      }
    };

    return res.json({
      success: true,
      data: detailedResponseData
    });
    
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