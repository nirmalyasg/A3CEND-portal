import { Router, Request, Response } from 'express';
import { db } from '../db';
import { assessmentReports, assessmentResponses, assessmentAssignments, assessments } from '@shared/schema';
import { desc, eq, and, or, sql, asc } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';
import { openai, analyzeAssessmentResponses } from '../utils/openai';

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

    // Find the most recent assessment for the user (completed or in-progress)
    const recentAssessments = await db.query.assessmentAssignments.findMany({
      where: and(
        eq(assessmentAssignments.assignedToUserId, userId),
        or(
          eq(assessmentAssignments.status, 'completed'),
          eq(assessmentAssignments.status, 'in_progress')
        )
      ),
      orderBy: [
        // Order by status to prioritize completed assessments first
        asc(assessmentAssignments.status),
        // Then by completedAt date (for completed assessments)
        desc(assessmentAssignments.completedAt),
        // And finally by updatedAt for in-progress ones
        desc(assessmentAssignments.updatedAt)
      ],
      limit: 1,
      with: {
        assessment: true,
        report: true
      }
    });

    // Check if we have any assessments
    if (!recentAssessments.length) {
      return res.status(404).json({
        success: false,
        message: 'No assessment data found for this user'
      });
    }
    
    // For in-progress assessments without a report, provide partial insights
    if (!recentAssessments[0].report?.reportData) {
      // If it's in-progress, return partial insights using the responses collected so far
      if (recentAssessments[0].status === 'in_progress') {
        // Fetch any existing responses for this assessment assignment
        return await generatePartialInsightsFromResponses(recentAssessments[0].id, userId, res);
      } else {
        return res.status(404).json({
          success: false,
          message: 'No assessment report data found for this user'
        });
      }
    }

    const mostRecentAssessment = recentAssessments[0];
    const reportData = mostRecentAssessment.report.reportData;

    // Get all responses for this assessment assignment directly from the database
    const responses = await db.query.assessmentResponses.findMany({
      where: eq(assessmentResponses.assessmentAssignmentId, mostRecentAssessment.id)
    });
    
    // Get the assessment details
    const assessmentDetails = await db.query.assessments.findFirst({
      where: eq(assessments.id, mostRecentAssessment.assessmentId)
    });
    
    if (!assessmentDetails) {
      return res.status(404).json({
        success: false,
        message: 'Assessment details not found'
      });
    }

    // Check if we have sufficient response data
    const selfResponse = responses.find(response => response.isSelfAssessment);
    const otherResponses = responses.filter(response => !response.isSelfAssessment);
    
    // Log what we found for debugging
    console.log(`[DEBUG] Found ${responses.length} total responses:
    - Self assessment: ${selfResponse ? 'Yes' : 'No'}
    - Other responses: ${otherResponses.length}
    - Assessment ID: ${mostRecentAssessment.id}
    - User ID: ${userId}`);
    
    // More lenient check - allow analysis even with just self-assessment
    if (!responses.length) {
      return res.status(404).json({
        success: false,
        message: 'No assessment response data found'
      });
    }

    console.log(`[DEBUG] Using direct response analysis for user ${userId} with ${responses.length} total responses`);
    
    // Use our new analyzeAssessmentResponses function to directly analyze the responses
    // This will generate insights directly from the responses using OpenAI
    let analysisResult;
    let topGaps: Array<{
      category: string;
      competency: string;
      selfRating: number;
      othersRating: number;
      gap: number;
    }> = [];
    let insights = {
      strengths: [] as string[],
      developmentAreas: [] as string[],
      blindSpots: [] as string[],
      hiddenStrengths: [] as string[]
    };
    let aiAnalysis = {
      summary: "Assessment analysis in progress.",
      strengthAnalysis: "Strengths will be identified as assessment responses are collected.",
      developmentAnalysis: "Development areas will be identified as assessment responses are collected.",
      gapAnalysis: "Perception gaps will be analyzed once more responses are collected.",
      recommendations: [
        "Complete your self-assessment if you haven't already",
        "Invite more colleagues to provide feedback",
        "Check back when more responses are collected for deeper insights"
      ]
    };

    try {
      analysisResult = await analyzeAssessmentResponses(responses);
      
      console.log(`[DEBUG] Successfully analyzed responses with OpenAI, found: 
      - ${analysisResult.strengths.length} strengths
      - ${analysisResult.developmentAreas.length} development areas
      - ${analysisResult.blindSpots.length} blind spots
      - ${analysisResult.hiddenStrengths.length} hidden strengths
      - ${analysisResult.recommendations.length} recommendations`);
      
      // Extract top gaps for display
      // Calculate the top gaps (biggest differences between self and other ratings)
      const competencyGaps: Array<{
        category: string;
        competency: string;
        selfRating: number;
        othersRating: number;
        gap: number;
      }> = [];
      
      // Process the response data to extract gap information
      if (selfResponse?.responseData?.answers) {
        const selfAnswers = selfResponse.responseData.answers;
        
        // Create a map to aggregate others' ratings
        const otherAnswersMap = new Map<string, { total: number; count: number; category: string; question: string }>();
        
        otherResponses.forEach(response => {
          if (response.responseData?.answers) {
            response.responseData.answers.forEach((answer: any) => {
              if (typeof answer.answer === 'number') {
                const key = `${answer.category}-${answer.questionId}-${answer.question}`;
                if (!otherAnswersMap.has(key)) {
                  otherAnswersMap.set(key, {
                    total: 0,
                    count: 0,
                    category: answer.category,
                    question: answer.question
                  });
                }
                const item = otherAnswersMap.get(key)!;
                item.total += answer.answer;
                item.count += 1;
              }
            });
          }
        });
        
        // Calculate gaps for each question
        selfAnswers.forEach((selfAnswer: any) => {
          if (typeof selfAnswer.answer === 'number') {
            const key = `${selfAnswer.category}-${selfAnswer.questionId}-${selfAnswer.question}`;
            if (otherAnswersMap.has(key)) {
              const otherData = otherAnswersMap.get(key)!;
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
      }
      
      // Take the top 5 gaps
      topGaps = competencyGaps.slice(0, 5);
      
      // Format insights from our OpenAI analysis
      insights = {
        strengths: analysisResult.strengths,
        developmentAreas: analysisResult.developmentAreas,
        blindSpots: analysisResult.blindSpots,
        hiddenStrengths: analysisResult.hiddenStrengths
      };
      
      // Format AI analysis using our new insights
      aiAnalysis = {
        summary: analysisResult.summary,
        strengthAnalysis: `Your top strengths include ${insights.strengths.join(', ')}. Continue leveraging these abilities in your professional development.`,
        developmentAnalysis: `Areas for improvement include ${insights.developmentAreas.join(', ')}. Focus on these competencies to enhance your overall effectiveness.`,
        gapAnalysis: `${insights.blindSpots.length > 0 ? `You may overestimate your abilities in ${insights.blindSpots.join(', ')}. ` : ''}${insights.hiddenStrengths.length > 0 ? `Others recognize your strengths in ${insights.hiddenStrengths.join(', ')} more than you do.` : ''}`,
        recommendations: analysisResult.recommendations
      };
    } catch (error) {
      console.error('Error using OpenAI to analyze responses:', error);
      console.log('[DEBUG] Falling back to basic analysis');
      
      // Basic gap analysis if OpenAI fails
      if (selfResponse?.responseData?.answers) {
        // Similar manual calculation as in the generatePartialInsightsFromResponses function
        // Calculate gaps between self and others' ratings
        
        // Get the assessment data and questions to extract categories
        const assessmentData = assessmentDetails || {};
        const questions = assessmentData.questions as any[] || [];
        
        // Create a map of question ID to question data for easier lookup
        const questionMap = new Map();
        questions.forEach(q => {
          questionMap.set(q.id, {
            id: q.id,
            question: q.question,
            category: q.category,
            competency: q.competency
          });
        });
        
        const selfAnswers = selfResponse.responseData.answers;
        const categoryScores: Record<string, { selfTotal: number; selfCount: number; }> = {};
        
        // Calculate category scores from self assessment
        selfAnswers.forEach((answer: any) => {
          if (typeof answer.answer === 'number') {
            const questionId = answer.questionId;
            const questionData = questionMap.get(questionId);
            
            if (!questionData) return;
            
            const category = questionData.category;
            
            if (!categoryScores[category]) {
              categoryScores[category] = { selfTotal: 0, selfCount: 0 };
            }
            
            categoryScores[category].selfTotal += answer.answer;
            categoryScores[category].selfCount += 1;
          }
        });
        
        // Calculate average scores and sort
        const categoryAverages = Object.entries(categoryScores)
          .filter(([_, data]) => data.selfCount > 0)
          .map(([category, data]) => ({
            category,
            score: data.selfTotal / data.selfCount
          }));
        
        // Sort by score (highest first)
        const sortedByStrength = [...categoryAverages].sort((a, b) => b.score - a.score);
        
        // Extract top strengths and development areas
        insights.strengths = sortedByStrength.slice(0, 3).map(item => item.category);
        insights.developmentAreas = [...sortedByStrength].reverse().slice(0, 3).map(item => item.category);
        
        // Create basic AI analysis
        aiAnalysis = {
          summary: "Based on your assessment responses, we've identified key patterns in your professional competencies.",
          strengthAnalysis: `Your self-assessment indicates strengths in ${insights.strengths.join(', ')}.`,
          developmentAnalysis: `Consider focusing on development in ${insights.developmentAreas.join(', ')}.`,
          gapAnalysis: "A more detailed analysis of perception gaps will be available with more responses.",
          recommendations: [
            `Leverage your strength in ${insights.strengths[0] || 'your top areas'}`,
            `Create a development plan for ${insights.developmentAreas[0] || 'areas needing growth'}`,
            "Collect more feedback from different perspectives to gain deeper insights"
          ]
        };
      }
    }
    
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

// Generate partial insights for in-progress assessments
async function generatePartialInsightsFromResponses(assessmentAssignmentId: number, userId: number, res: Response) {
  try {
    // First, get the assessment assignment to fetch the assessment details
    const assignmentData = await db.query.assessmentAssignments.findFirst({
      where: eq(assessmentAssignments.id, assessmentAssignmentId),
      with: {
        assessment: true
      }
    });
    
    if (!assignmentData || !assignmentData.assessment) {
      return res.status(404).json({
        success: false,
        message: 'Assessment not found'
      });
    }
    
    const assessmentData = assignmentData.assessment;
    console.log(`[DEBUG] Assessment data retrieved: ${assessmentData.title}`);
    
    // Fetch all existing responses for this assessment assignment
    const responses = await db.query.assessmentResponses.findMany({
      where: eq(assessmentResponses.assessmentAssignmentId, assessmentAssignmentId)
    });
    
    // If there are no responses yet, return a more specific message
    if (!responses.length) {
      return res.status(200).json({
        success: true,
        data: {
          topGaps: [],
          insights: {
            strengths: [],
            developmentAreas: [],
            blindSpots: [],
            hiddenStrengths: []
          },
          aiAnalysis: {
            summary: "Your assessment is in progress. No responses have been collected yet.",
            strengthAnalysis: "Complete your self-assessment and invite others to respond to start seeing insights.",
            developmentAnalysis: "Development areas will be identified once responses are received.",
            gapAnalysis: "Gaps between self and others' perceptions will be analyzed once more responses are collected.",
            recommendations: [
              "Complete your self-assessment if you haven't already",
              "Invite colleagues, managers, and direct reports to provide feedback",
              "Check back once more responses have been collected"
            ]
          }
        }
      });
    }
    
    // Check if the user has completed their self-assessment
    const selfResponse = responses.find(response => response.isSelfAssessment);
    const otherResponses = responses.filter(response => !response.isSelfAssessment);
    
    console.log(`[DEBUG] Found ${responses.length} total responses, ${otherResponses.length} from others`);
    
    // Use our new analyzeAssessmentResponses function to generate insights
    console.log(`[DEBUG] Using direct response analysis for partial insights with ${responses.length} responses`);
    
    let topGaps: Array<{
      category: string;
      competency: string;
      selfRating: number;
      othersRating: number;
      gap: number;
    }> = [];
    
    let insights = {
      strengths: [] as string[],
      developmentAreas: [] as string[],
      blindSpots: [] as string[],
      hiddenStrengths: [] as string[]
    };
    
    let aiAnalysis = {
      summary: "Your assessment is in progress. As more responses are collected, we'll provide deeper insights.",
      strengthAnalysis: "Strengths will be identified as assessment responses are collected.",
      developmentAnalysis: "Development areas will be identified as assessment responses are collected.",
      gapAnalysis: "Perception gaps will be analyzed once more responses are collected.",
      recommendations: [
        "Complete your self-assessment if you haven't already",
        "Invite more colleagues to provide feedback",
        "Check back when more responses are collected for deeper insights"
      ]
    };
    
    // If we have both self and others' responses, use OpenAI to analyze them
    if (selfResponse?.responseData?.answers && otherResponses.length > 0) {
      try {
        // Use OpenAI to analyze the response data
        const analysisResult = await analyzeAssessmentResponses(responses);
        
        console.log(`[DEBUG] Successfully analyzed partial responses with OpenAI, found: 
        - ${analysisResult.strengths.length} strengths
        - ${analysisResult.developmentAreas.length} development areas
        - ${analysisResult.blindSpots.length} blind spots
        - ${analysisResult.hiddenStrengths.length} hidden strengths
        - ${analysisResult.recommendations.length} recommendations`);
        
        // Update insights with the analysis results
        insights = {
          strengths: analysisResult.strengths,
          developmentAreas: analysisResult.developmentAreas,
          blindSpots: analysisResult.blindSpots,
          hiddenStrengths: analysisResult.hiddenStrengths
        };
        
        // Update AI analysis with the OpenAI results
        aiAnalysis = {
          summary: analysisResult.summary,
          strengthAnalysis: `Your top strengths include ${insights.strengths.join(', ')}. Continue leveraging these abilities in your professional development.`,
          developmentAnalysis: `Areas for improvement include ${insights.developmentAreas.join(', ')}. Focus on these competencies to enhance your overall effectiveness.`,
          gapAnalysis: `${insights.blindSpots.length > 0 ? `You may overestimate your abilities in ${insights.blindSpots.join(', ')}. ` : ''}${insights.hiddenStrengths.length > 0 ? `Others recognize your strengths in ${insights.hiddenStrengths.join(', ')} more than you do.` : ''}`,
          recommendations: analysisResult.recommendations
        };
        
        // Get the assessment questions to extract categories
        const questions = assessmentData.questions as any[] || [];
        
        // Create a map of question ID to question data for easier lookup
        const questionMap = new Map();
        questions.forEach(q => {
          questionMap.set(q.id, {
            id: q.id,
            question: q.question,
            category: q.category,
            competency: q.competency
          });
        });
        
        // Process the self-assessment
        const selfAnswers = selfResponse.responseData.answers;
        
        // Create a map to aggregate others' ratings
        const otherAnswersMap = new Map<string, { total: number; count: number; category: string; question: string }>();
        
        otherResponses.forEach(response => {
          if (response.responseData?.answers) {
            response.responseData.answers.forEach((answer: any) => {
              if (typeof answer.answer === 'number') {
                const questionId = answer.questionId;
                const questionData = questionMap.get(questionId);
                
                if (!questionData) return;
                
                const key = `${questionData.category}-${questionId}-${questionData.question}`;
                if (!otherAnswersMap.has(key)) {
                  otherAnswersMap.set(key, {
                    total: 0,
                    count: 0,
                    category: questionData.category,
                    question: questionData.question
                  });
                }
                const item = otherAnswersMap.get(key)!;
                item.total += answer.answer;
                item.count += 1;
              }
            });
          }
        });
        
        // Calculate gaps between self and others' ratings
        const competencyGaps: Array<{
          category: string;
          competency: string;
          selfRating: number;
          othersRating: number;
          gap: number;
        }> = [];
        
        selfAnswers.forEach((selfAnswer: any) => {
          if (typeof selfAnswer.answer === 'number') {
            const questionId = selfAnswer.questionId;
            const questionData = questionMap.get(questionId);
            
            if (!questionData) return;
            
            const key = `${questionData.category}-${questionId}-${questionData.question}`;
            if (otherAnswersMap.has(key)) {
              const otherData = otherAnswersMap.get(key)!;
              const othersAvg = otherData.total / otherData.count;
              const gap = selfAnswer.answer - othersAvg;
              
              competencyGaps.push({
                category: questionData.category,
                competency: questionData.question,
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
        topGaps = competencyGaps.slice(0, 5);
        
      } catch (error) {
        console.error('Error analyzing assessment responses with OpenAI:', error);
        // Fall back to basic analysis for self-assessment only
        if (selfResponse?.responseData?.answers) {
          const selfAnswers = selfResponse.responseData.answers;
          
          // Map questions by category
          const categoryCounts: Record<string, { total: number; count: number }> = {};
          
          selfAnswers.forEach((answer: any) => {
            if (typeof answer.answer === 'number' && answer.category) {
              const category = answer.category;
              
              if (!categoryCounts[category]) {
                categoryCounts[category] = { total: 0, count: 0 };
              }
              
              categoryCounts[category].total += answer.answer;
              categoryCounts[category].count += 1;
            }
          });
          
          // Calculate average scores by category
          const categoryAverages = Object.entries(categoryCounts).map(([category, data]) => ({
            category,
            score: data.total / data.count
          }));
          
          // Sort by score for strengths and development areas
          const sortedByScore = [...categoryAverages].sort((a, b) => b.score - a.score);
          
          // Extract top 3 strengths (highest self-ratings)
          insights.strengths = sortedByScore.slice(0, 3).map(item => item.category);
          
          // Extract bottom 3 for development areas (lowest self-ratings)
          insights.developmentAreas = sortedByScore.slice(-3).map(item => item.category);
          
          aiAnalysis = {
            summary: "Based on your self-assessment, we've identified preliminary strengths and development areas.",
            strengthAnalysis: `You rated yourself highest in: ${insights.strengths.join(', ')}.`,
            developmentAnalysis: `Areas you rated lower include: ${insights.developmentAreas.join(', ')}.`,
            gapAnalysis: "We need feedback from others to identify perception gaps.",
            recommendations: [
              `Continue to leverage your strengths in ${insights.strengths[0]}`,
              `Consider focusing development efforts on ${insights.developmentAreas[0]}`,
              "Invite more colleagues to complete the assessment for comprehensive insights"
            ]
          };
        }
      }
    } else if (selfResponse?.responseData?.answers) {
      // Basic analysis for self-assessment only
      const selfAnswers = selfResponse.responseData.answers;
      
      // Map questions by category
      const categoryCounts: Record<string, { total: number; count: number }> = {};
      
      selfAnswers.forEach((answer: any) => {
        if (typeof answer.answer === 'number' && answer.category) {
          const category = answer.category;
          
          if (!categoryCounts[category]) {
            categoryCounts[category] = { total: 0, count: 0 };
          }
          
          categoryCounts[category].total += answer.answer;
          categoryCounts[category].count += 1;
        }
      });
      
      // Calculate average scores by category
      const categoryAverages = Object.entries(categoryCounts).map(([category, data]) => ({
        category,
        score: data.total / data.count
      }));
      
      // Sort by score for strengths and development areas
      const sortedByScore = [...categoryAverages].sort((a, b) => b.score - a.score);
      
      // Extract top 3 strengths (highest self-ratings)
      insights.strengths = sortedByScore.slice(0, 3).map(item => item.category);
      
      // Extract bottom 3 for development areas (lowest self-ratings)
      insights.developmentAreas = sortedByScore.slice(-3).map(item => item.category);
      
      aiAnalysis = {
        summary: "Based on your self-assessment, we've identified preliminary strengths and development areas.",
        strengthAnalysis: `You rated yourself highest in: ${insights.strengths.join(', ')}.`,
        developmentAnalysis: `Areas you rated lower include: ${insights.developmentAreas.join(', ')}.`,
        gapAnalysis: "We need feedback from others to identify perception gaps.",
        recommendations: [
          `Continue to leverage your strengths in ${insights.strengths[0]}`,
          `Consider focusing development efforts on ${insights.developmentAreas[0]}`,
          "Invite colleagues to complete the assessment for comprehensive insights"
        ]
      };
    }
    
    console.log(`[DEBUG] Final insights: Strengths=${insights.strengths.length}, Dev=${insights.developmentAreas.length}, Blind=${insights.blindSpots.length}, Hidden=${insights.hiddenStrengths.length}`);
    
    // Return the partial insights
    return res.json({
      success: true,
      data: {
        topGaps,
        insights,
        aiAnalysis,
        isPartial: true
      }
    });
    
  } catch (error) {
    console.error('Error generating partial insights:', error);
    return res.status(500).json({
      success: false,
      message: 'Error generating assessment insights',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Generate AI analysis of the assessment data using OpenAI
async function generateAIAnalysis(reportData: any) {
  try {
    // Log what data we're sending to OpenAI
    console.log(`[DEBUG] Generating AI analysis with data:
      - Strengths: ${reportData?.insights?.strengths?.length || 0} items
      - Development Areas: ${reportData?.insights?.developmentAreas?.length || 0} items
      - Blind Spots: ${reportData?.insights?.blindSpots?.length || 0} items
      - Hidden Strengths: ${reportData?.insights?.hiddenStrengths?.length || 0} items
      - Top Gaps: ${reportData?.topGaps?.length || 0} items`);
    
    // Prepare the data for analysis
    const strengths = reportData?.insights?.strengths || [];
    const developmentAreas = reportData?.insights?.developmentAreas || [];
    const blindSpots = reportData?.insights?.blindSpots || [];
    const hiddenStrengths = reportData?.insights?.hiddenStrengths || [];
    const topGaps = reportData?.topGaps || [];
    
    // Extract the necessary data from the report
    const prompt = `
    You are an expert executive coach analyzing 360-degree feedback data. 
    Provide detailed, personalized analysis based on this 360 assessment report data:
    
    Strengths: ${JSON.stringify(strengths)}
    Development Areas: ${JSON.stringify(developmentAreas)}
    Blind Spots (areas where self-rating exceeds others' rating): ${JSON.stringify(blindSpots)}
    Hidden Strengths (areas where others' rating exceeds self-rating): ${JSON.stringify(hiddenStrengths)}
    
    Top Perception Gaps: ${JSON.stringify(topGaps)}
    
    For the analysis, provide:
    1. A brief summary of the overall assessment results, including patterns across strengths and development areas
    2. Analysis of strengths and what they indicate about the person's leadership style and effectiveness
    3. Analysis of development opportunities and how focusing on these areas could enhance effectiveness
    4. Analysis of blind spots and hidden strengths, and what these perception gaps reveal
    5. 3-5 specific, actionable recommendations for development
    
    Format your response as a JSON object with the following structure:
    {
      "summary": "Overall assessment analysis",
      "strengthAnalysis": "Analysis of strengths",
      "developmentAnalysis": "Analysis of development areas",
      "gapAnalysis": "Analysis of perception gaps (blind spots and hidden strengths)",
      "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"]
    }
    
    Be specific, insightful, and constructive in your analysis. Focus on patterns and themes.
    If any sections of the data are empty or incomplete, acknowledge this and provide general guidance.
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
      console.log(`[DEBUG] Successfully parsed OpenAI response`);
    } catch (err) {
      console.error('Error parsing OpenAI response:', err);
      console.log(`[DEBUG] Raw OpenAI response: ${aiResponse.substring(0, 200)}...`);
      
      // Fallback to a structured default if parsing fails
      parsedResponse = {
        summary: "Based on your assessment data, we've identified patterns in your strengths and development areas that can guide your professional growth.",
        strengthAnalysis: strengths.length 
          ? `Your top strengths are in ${strengths.join(', ')}. These areas demonstrate your current capabilities and should be leveraged in your role.` 
          : "Your strengths will be analyzed once more assessment data is available.",
        developmentAnalysis: developmentAreas.length 
          ? `Areas that may benefit from additional focus include ${developmentAreas.join(', ')}. Developing these competencies could enhance your overall effectiveness.` 
          : "Development areas will be identified once more assessment data is collected.",
        gapAnalysis: blindSpots.length || hiddenStrengths.length 
          ? `There are perception gaps between your self-assessment and others' feedback. ${blindSpots.length ? `You may overestimate your abilities in ${blindSpots.join(', ')}.` : ''} ${hiddenStrengths.length ? `Others see strengths in ${hiddenStrengths.join(', ')} that you may not fully recognize.` : ''}` 
          : "Perception gaps will be analyzed once more responses are collected.",
        recommendations: [
          "Continue to gather more feedback to get a comprehensive view",
          "Focus on leveraging your identified strengths",
          "Create development plans for your growth areas",
          "Reflect on any perception gaps and seek to understand different perspectives"
        ]
      };
    }
    
    return parsedResponse;
  } catch (error) {
    console.error('Error generating AI analysis:', error);
    
    // Prepare fallback response based on available data
    const strengths = reportData?.insights?.strengths || [];
    const developmentAreas = reportData?.insights?.developmentAreas || [];
    
    return {
      summary: "We encountered an issue analyzing your assessment data, but we can still provide some insights based on the available information.",
      strengthAnalysis: strengths.length 
        ? `Your assessment indicates strengths in ${strengths.join(', ')}. Continue to leverage these capabilities.` 
        : "Strengths will be identified as more assessment data becomes available.",
      developmentAnalysis: developmentAreas.length 
        ? `Consider focusing on developing your capabilities in ${developmentAreas.join(', ')}.` 
        : "Development areas will be identified as more assessment data is collected.",
      gapAnalysis: "To identify gaps between self-perception and others' views, ensure both you and others complete the assessment.",
      recommendations: [
        "Review your assessment results in detail",
        "Focus on developing one area at a time",
        "Continue to collect feedback from peers, managers, and direct reports",
        "Consider working with a coach for more personalized guidance"
      ]
    };
  }
}