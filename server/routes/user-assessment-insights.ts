import { Router, Request, Response } from 'express';
import { db } from '../db';
import { assessmentReports, assessmentResponses, assessmentAssignments } from '@shared/schema';
import { desc, eq, and, or, sql, asc } from 'drizzle-orm';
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
    
    // Calculate insights based on available data
    let topGaps: any[] = [];
    let insights = {
      strengths: [] as string[],
      developmentAreas: [] as string[],
      blindSpots: [] as string[],
      hiddenStrengths: [] as string[]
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
    
    console.log(`[DEBUG] Mapped ${questionMap.size} questions from assessment`);
    
    // If we have both self and others' responses, calculate gaps
    if (selfResponse?.responseData?.answers && otherResponses.length > 0) {
      // Format the data for analysis (similar logic to the complete assessment analysis)
      const selfAnswers = selfResponse.responseData.answers;
      
      // Aggregate responses from others
      const otherAnswersMap = new Map();
      
      otherResponses.forEach(response => {
        if (response.responseData?.answers) {
          response.responseData.answers.forEach(answer => {
            if (typeof answer.answer === 'number') {
              const questionId = answer.questionId;
              const questionData = questionMap.get(questionId);
              
              // Skip if we don't have the question data
              if (!questionData) return;
              
              const key = `${questionData.category}-${questionId}-${questionData.question}`;
              if (!otherAnswersMap.has(key)) {
                otherAnswersMap.set(key, {
                  count: 0,
                  total: 0,
                  category: questionData.category,
                  competency: questionData.competency,
                  questionId: questionId,
                  question: questionData.question
                });
              }
              const item = otherAnswersMap.get(key);
              item.total += answer.answer;
              item.count += 1;
            }
          });
        }
      });
      
      console.log(`[DEBUG] Aggregated responses for ${otherAnswersMap.size} questions`);
      
      // Calculate gaps
      const competencyGaps: any[] = [];
      const categoryScores: {[key: string]: {selfTotal: number, selfCount: number, othersTotal: number, othersCount: number}} = {};
      
      selfAnswers.forEach(selfAnswer => {
        if (typeof selfAnswer.answer === 'number') {
          const questionId = selfAnswer.questionId;
          const questionData = questionMap.get(questionId);
          
          // Skip if we don't have the question data
          if (!questionData) return;
          
          const category = questionData.category;
          
          // Track category scores
          if (!categoryScores[category]) {
            categoryScores[category] = {
              selfTotal: 0,
              selfCount: 0,
              othersTotal: 0,
              othersCount: 0
            };
          }
          
          categoryScores[category].selfTotal += selfAnswer.answer;
          categoryScores[category].selfCount += 1;
          
          const key = `${category}-${questionId}-${questionData.question}`;
          if (otherAnswersMap.has(key)) {
            const otherData = otherAnswersMap.get(key);
            const othersAvg = otherData.total / otherData.count;
            const gap = selfAnswer.answer - othersAvg;
            
            // Also track others' scores by category
            categoryScores[category].othersTotal += otherData.total;
            categoryScores[category].othersCount += otherData.count;
            
            competencyGaps.push({
              category: category,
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
      
      // Take the top gaps
      topGaps = competencyGaps.slice(0, 5);
      
      console.log(`[DEBUG] Found ${competencyGaps.length} gaps, took top ${topGaps.length}`);
      
      // Convert category scores into averages
      const categoryAverages: {category: string, selfScore: number, othersScore: number, gap: number}[] = [];
      
      for (const [category, scores] of Object.entries(categoryScores)) {
        if (scores.selfCount > 0 && scores.othersCount > 0) {
          const selfAvg = scores.selfTotal / scores.selfCount;
          const othersAvg = scores.othersTotal / scores.othersCount;
          categoryAverages.push({
            category,
            selfScore: selfAvg,
            othersScore: othersAvg,
            gap: selfAvg - othersAvg
          });
        }
      }
      
      // Sort categories by self-score (highest first) for strengths
      const sortedByStrength = [...categoryAverages].sort((a, b) => b.selfScore - a.selfScore);
      insights.strengths = sortedByStrength.slice(0, 3).map(item => item.category);
      
      // Sort categories by self-score (lowest first) for development areas
      const sortedByDevelopment = [...categoryAverages].sort((a, b) => a.selfScore - b.selfScore);
      insights.developmentAreas = sortedByDevelopment.slice(0, 3).map(item => item.category);
      
      // Find blind spots (areas where self-rating is higher than others)
      const sortedByBlindSpots = [...categoryAverages].sort((a, b) => b.gap - a.gap);
      insights.blindSpots = sortedByBlindSpots
        .filter(item => item.gap > 0.5)
        .slice(0, 3)
        .map(item => item.category);
      
      // Find hidden strengths (areas where others rate higher than self)
      const sortedByHiddenStrengths = [...categoryAverages].sort((a, b) => a.gap - b.gap);
      insights.hiddenStrengths = sortedByHiddenStrengths
        .filter(item => item.gap < -0.5)
        .slice(0, 3)
        .map(item => item.category);
    } else if (selfResponse?.responseData?.answers) {
      // If we only have self-assessment data
      const selfAnswers = selfResponse.responseData.answers;
      
      // Track category averages
      const categoryScores: {[key: string]: {total: number, count: number}} = {};
      
      selfAnswers.forEach(answer => {
        if (typeof answer.answer === 'number') {
          const questionId = answer.questionId;
          const questionData = questionMap.get(questionId);
          
          // Skip if we don't have the question data
          if (!questionData) return;
          
          const category = questionData.category;
          
          if (!categoryScores[category]) {
            categoryScores[category] = { total: 0, count: 0 };
          }
          
          categoryScores[category].total += answer.answer;
          categoryScores[category].count += 1;
        }
      });
      
      // Convert to average scores
      const categoryAverages: {category: string, score: number}[] = [];
      
      for (const [category, scores] of Object.entries(categoryScores)) {
        if (scores.count > 0) {
          categoryAverages.push({
            category,
            score: scores.total / scores.count
          });
        }
      }
      
      console.log(`[DEBUG] Calculated averages for ${categoryAverages.length} categories`);
      
      // Extract top strengths from self-assessment (highest self-ratings)
      const sortedByStrength = [...categoryAverages].sort((a, b) => b.score - a.score);
      insights.strengths = sortedByStrength.slice(0, 3).map(item => item.category);
      
      // Find development areas (lowest self-ratings)
      const sortedByDevelopment = [...categoryAverages].sort((a, b) => a.score - b.score);
      insights.developmentAreas = sortedByDevelopment.slice(0, 3).map(item => item.category);
    }
    
    console.log(`[DEBUG] Final insights: Strengths=${insights.strengths.length}, Dev=${insights.developmentAreas.length}, Blind=${insights.blindSpots.length}, Hidden=${insights.hiddenStrengths.length}`);
    
    // Generate a preliminary AI analysis based on available data
    let aiAnalysis = {
      summary: "Your assessment is still in progress. The insights shown here are preliminary based on the responses collected so far.",
      strengthAnalysis: `Based on your self-assessment, your top strengths are in ${insights.strengths.join(', ')}. These areas demonstrate your current capabilities and what others recognize in your performance.`,
      developmentAnalysis: `Areas that may benefit from additional focus include ${insights.developmentAreas.join(', ')}. Developing these competencies could enhance your overall effectiveness.`,
      gapAnalysis: insights.blindSpots.length > 0 
        ? `There may be perception gaps in how you view yourself versus how others see you, particularly in ${insights.blindSpots.join(', ')}.` 
        : "As you gather more responses, we'll identify any gaps between your self-perception and others' views.",
      recommendations: [
        "Continue to invite colleagues to provide feedback",
        "Reflect on the preliminary insights and consider how they align with your self-perception",
        "Focus on leveraging your strengths while addressing development areas",
        "Check back regularly as more responses are collected"
      ]
    };
    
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