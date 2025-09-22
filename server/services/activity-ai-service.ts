import { storage } from "../storage";
import { openai } from "../utils/openai-client";
import { 
  userActivities, 
  developmentGoals, 
  goalActivityMappings,
  activityAIProcessingQueue 
} from "@shared/schema";
import type { InsertGoalActivityMapping } from "@shared/schema";

/**
 * AI Service for analyzing user activities and mapping them to development goals
 * This service processes activities from the queue and intelligently determines
 * which development goals they contribute to and how much progress they represent.
 */

interface ActivityGoalAnalysis {
  goalId: number;
  goalTitle: string;
  relevanceScore: number; // 0-100, how relevant this activity is to the goal
  progressContribution: number; // 0-100, how much progress this activity represents
  reasoning: string;
  suggestedMilestone?: string;
}

interface AIAnalysisResult {
  activityId: number;
  recommendedMappings: ActivityGoalAnalysis[];
  overallInsights: string;
  confidenceScore: number; // 0-100, confidence in the analysis
}

/**
 * Analyzes a user activity against their development goals using AI
 */
export async function analyzeActivityForGoalMapping(
  userId: number,
  activityId: number
): Promise<AIAnalysisResult> {
  try {
    console.log(`[AI Service] Starting analysis for user ${userId}, activity ${activityId}`);

    // Get the activity details
    const activity = await storage.getUserActivityById(activityId);
    if (!activity) {
      throw new Error(`Activity ${activityId} not found`);
    }

    // SECURITY: Verify activity ownership before processing
    if (activity.userId !== userId) {
      throw new Error(`Access denied: Activity ${activityId} does not belong to user ${userId}`);
    }

    // Get user's development plans and flatten goals
    const userPlans = await storage.getDevelopmentPlansByUserId(userId);
    const userGoals = userPlans.flatMap(plan => plan.goals || []);
    
    if (!userGoals || userGoals.length === 0) {
      console.log(`[AI Service] No development goals found for user ${userId}`);
      return {
        activityId,
        recommendedMappings: [],
        overallInsights: "No development goals found for this user.",
        confidenceScore: 0
      };
    }

    // Prepare the prompt for OpenAI analysis
    const analysisPrompt = buildActivityAnalysisPrompt(activity, userGoals);
    
    console.log(`[AI Service] Sending analysis request to OpenAI for activity: ${activity.activityType}`);

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are an expert learning and development analyst. Your task is to analyze user activities and determine how they relate to their development goals. 
          
          Analyze the provided activity and development goals, then recommend which goals this activity should be mapped to and how much progress it represents.
          
          Consider factors like:
          - Direct skill development (courses, assessments)
          - Practical application (coaching sessions, projects)
          - Knowledge building (reading, research)
          - Milestone achievement
          - Learning engagement and consistency
          
          Be specific about the relevance and progress contribution. Return your analysis as a JSON object.`
        },
        { role: "user", content: analysisPrompt }
      ],
      temperature: 0.3, // Lower temperature for more consistent analysis
      max_tokens: 2000
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response received from OpenAI");
    }

    // Parse the AI response
    const aiResult = JSON.parse(content);
    
    console.log(`[AI Service] AI analysis completed with ${aiResult.recommendedMappings?.length || 0} mappings`);

    return {
      activityId,
      recommendedMappings: aiResult.recommendedMappings || [],
      overallInsights: aiResult.overallInsights || "Analysis completed",
      confidenceScore: aiResult.confidenceScore || 75
    };

  } catch (error) {
    console.error(`[AI Service] Error analyzing activity ${activityId}:`, error);
    return {
      activityId,
      recommendedMappings: [],
      overallInsights: `Error analyzing activity: ${error instanceof Error ? error.message : 'Unknown error'}`,
      confidenceScore: 0
    };
  }
}

/**
 * Processes activities from the AI processing queue
 */
export async function processActivityQueue(limit: number = 10): Promise<{
  processed: number;
  errors: number;
  results: AIAnalysisResult[];
}> {
  let processed = 0;
  let errors = 0;
  const results: AIAnalysisResult[] = [];

  try {
    console.log(`[AI Service] Processing activity queue (limit: ${limit})`);

    // Get activities to process
    const queueItems = await storage.getNextActivitiesForAIProcessing(limit);
    
    console.log(`[AI Service] Found ${queueItems.length} activities to process`);

    for (const queueItem of queueItems) {
      try {
        // Mark as processing
        await storage.updateAIProcessingQueueStatus(queueItem.id, 'processing');

        // SECURITY: Double-check activity ownership before processing
        const activity = await storage.getUserActivityById(queueItem.activityId);
        if (!activity || activity.userId !== queueItem.userId) {
          throw new Error(`Queue item ${queueItem.id} has mismatched activity ownership`);
        }

        // Analyze the activity
        const analysis = await analyzeActivityForGoalMapping(
          queueItem.userId, 
          queueItem.activityId
        );

        // Create goal mappings for high-relevance recommendations
        // SECURITY: Validate ownership before creating mappings
        const userPlans = await storage.getDevelopmentPlansByUserId(queueItem.userId);
        const userGoalIds = new Set(userPlans.flatMap(plan => plan.goals || []).map(goal => goal.id));
        
        const createdMappings: InsertGoalActivityMapping[] = [];
        const validMappings: ActivityGoalAnalysis[] = [];
        
        for (const mapping of analysis.recommendedMappings) {
          // Verify goal ownership before proceeding
          if (!userGoalIds.has(mapping.goalId)) {
            console.warn(`[AI Service] Skipping mapping to goal ${mapping.goalId} - not owned by user ${queueItem.userId}`);
            continue;
          }
          
          if (mapping.relevanceScore >= 70) { // Only create mappings for high relevance
            const goalMapping: InsertGoalActivityMapping = {
              goalId: mapping.goalId,
              activityId: queueItem.activityId,
              relevanceScore: mapping.relevanceScore,
              progressContribution: mapping.progressContribution,
              aiInsights: mapping.reasoning,
              mappingSource: 'ai_generated',
              createdAt: new Date(),
              isActive: true
            };

            await storage.createGoalActivityMapping(goalMapping);
            createdMappings.push(goalMapping);
            validMappings.push(mapping);
          }
        }

        // Update goal progress only for validated mappings
        await updateGoalProgressFromMappings(validMappings, queueItem.userId);

        // Mark as completed with insights
        await storage.markActivityAsAIProcessed(queueItem.activityId, analysis.overallInsights);
        await storage.updateAIProcessingQueueStatus(queueItem.id, 'completed');

        results.push(analysis);
        processed++;

        console.log(`[AI Service] Successfully processed activity ${queueItem.activityId} - created ${createdMappings.length} mappings`);

      } catch (error) {
        console.error(`[AI Service] Error processing queue item ${queueItem.id}:`, error);
        
        // Mark as failed
        await storage.updateAIProcessingQueueStatus(
          queueItem.id, 
          'failed', 
          error instanceof Error ? error.message : 'Unknown error'
        );
        errors++;
      }
    }

    console.log(`[AI Service] Queue processing completed: ${processed} processed, ${errors} errors`);

    return { processed, errors, results };

  } catch (error) {
    console.error('[AI Service] Fatal error in queue processing:', error);
    return { processed, errors: errors + 1, results };
  }
}

/**
 * Updates development goal progress based on new activity mappings
 * SECURITY: Validates goal ownership before updating progress
 */
async function updateGoalProgressFromMappings(mappings: ActivityGoalAnalysis[], userId: number): Promise<void> {
  // Get user's goals for ownership validation
  const userPlans = await storage.getDevelopmentPlansByUserId(userId);
  const userGoalIds = new Set(userPlans.flatMap(plan => plan.goals || []).map(goal => goal.id));
  
  for (const mapping of mappings) {
    try {
      // SECURITY: Verify goal ownership before updating
      if (!userGoalIds.has(mapping.goalId)) {
        console.warn(`[AI Service] Skipping progress update for goal ${mapping.goalId} - not owned by user ${userId}`);
        continue;
      }
      
      // Get current goal details
      const goal = await storage.getDevelopmentGoalById(mapping.goalId);
      if (!goal) continue;

      // Calculate new progress
      const progressIncrease = Math.min(mapping.progressContribution / 100, 0.20); // Max 20% increase per activity
      const newProgress = Math.min((goal.progress || 0) + progressIncrease, 1.0); // Cap at 100%

      // Update goal progress
      await storage.updateDevelopmentGoalProgress(mapping.goalId, newProgress);

      // Check if goal is now completed
      if (newProgress >= 1.0 && goal.status !== 'completed') {
        await storage.updateDevelopmentGoalStatus(mapping.goalId, 'completed');
        console.log(`[AI Service] Goal ${mapping.goalId} marked as completed!`);
      }

    } catch (error) {
      console.error(`[AI Service] Error updating progress for goal ${mapping.goalId}:`, error);
    }
  }
}

/**
 * Builds the prompt for AI activity analysis
 */
function buildActivityAnalysisPrompt(activity: any, userGoals: any[]): string {
  const activityDetails = {
    type: activity.activityType,
    description: activity.description,
    metadata: activity.metadata,
    duration: activity.duration,
    timestamp: activity.createdAt
  };

  const goalsContext = userGoals.map(goal => ({
    id: goal.id,
    title: goal.title,
    description: goal.description,
    targetDate: goal.targetDate,
    priority: goal.priority,
    currentProgress: Math.round((goal.progress || 0) * 100),
    status: goal.status,
    focusAreas: goal.focusAreas
  }));

  return `
Analyze this user activity and determine how it relates to their development goals:

ACTIVITY TO ANALYZE:
${JSON.stringify(activityDetails, null, 2)}

USER'S DEVELOPMENT GOALS:
${JSON.stringify(goalsContext, null, 2)}

Please analyze this activity and provide recommendations in the following JSON format:

{
  "recommendedMappings": [
    {
      "goalId": 123,
      "goalTitle": "Goal Title",
      "relevanceScore": 85,
      "progressContribution": 15,
      "reasoning": "Detailed explanation of why this activity relates to this goal and how it contributes to progress",
      "suggestedMilestone": "Optional milestone description"
    }
  ],
  "overallInsights": "Overall analysis of how this activity fits into the user's development journey",
  "confidenceScore": 85
}

ANALYSIS GUIDELINES:
- relevanceScore (0-100): How relevant is this activity to the goal?
- progressContribution (0-100): How much progress does this activity represent toward goal completion?
- Only include mappings with relevanceScore >= 50
- Be conservative with progressContribution - most single activities should be 5-25%
- Consider the goal's current progress and priority
- Focus on actionable insights and specific connections
- If no strong connections exist, return empty mappings array

Consider these activity types and their typical contributions:
- Course completion: High relevance to skill goals (15-25% progress)
- Assessment taking: Moderate relevance to knowledge goals (10-20% progress)
- Coaching sessions: High relevance to behavioral goals (10-30% progress)
- Reading/Research: Moderate relevance to learning goals (5-15% progress)
- Project work: High relevance to application goals (20-40% progress)
- Goal updates: Direct relevance to planning goals (10-25% progress)
`;
}

/**
 * Processes a single activity immediately (for real-time updates)
 */
export async function processActivityImmediate(
  userId: number, 
  activityId: number
): Promise<AIAnalysisResult> {
  try {
    console.log(`[AI Service] Processing activity ${activityId} immediately for user ${userId}`);
    
    const result = await analyzeActivityForGoalMapping(userId, activityId);
    
    // SECURITY: Validate ownership before creating mappings
    const userPlans = await storage.getDevelopmentPlansByUserId(userId);
    const userGoalIds = new Set(userPlans.flatMap(plan => plan.goals || []).map(goal => goal.id));
    
    const createdMappings: InsertGoalActivityMapping[] = [];
    const validMappings: ActivityGoalAnalysis[] = [];
    
    // Create mappings for high-relevance recommendations
    for (const mapping of result.recommendedMappings) {
      // Verify goal ownership before proceeding
      if (!userGoalIds.has(mapping.goalId)) {
        console.warn(`[AI Service] Skipping mapping to goal ${mapping.goalId} - not owned by user ${userId}`);
        continue;
      }
      
      if (mapping.relevanceScore >= 70) {
        const goalMapping: InsertGoalActivityMapping = {
          goalId: mapping.goalId,
          activityId: activityId,
          relevanceScore: mapping.relevanceScore,
          progressContribution: mapping.progressContribution,
          aiInsights: mapping.reasoning,
          mappingSource: 'ai_generated',
          createdAt: new Date(),
          isActive: true
        };

        await storage.createGoalActivityMapping(goalMapping);
        createdMappings.push(goalMapping);
        validMappings.push(mapping);
      }
    }

    // Update goal progress only for validated mappings
    await updateGoalProgressFromMappings(validMappings, userId);

    // Mark activity as AI processed
    await storage.markActivityAsAIProcessed(activityId, result.overallInsights);
    
    console.log(`[AI Service] Successfully processed activity ${activityId} immediately - created ${createdMappings.length} mappings`);

    return result;
    
  } catch (error) {
    console.error(`[AI Service] Error processing activity ${activityId} immediately:`, error);
    throw error;
  }
}

/**
 * Gets AI insights for a specific goal's activities
 */
export async function getGoalActivityInsights(goalId: number): Promise<{
  totalActivities: number;
  recentActivities: any[];
  progressSummary: string;
  recommendations: string[];
}> {
  try {
    // Get goal activities with mappings
    const goalMappings = await storage.getGoalActivityMappings(goalId);
    
    if (!goalMappings.length) {
      return {
        totalActivities: 0,
        recentActivities: [],
        progressSummary: "No activities mapped to this goal yet.",
        recommendations: ["Start tracking relevant activities to see progress insights."]
      };
    }

    // Get recent activity details
    const recentActivities = goalMappings
      .slice(0, 5)
      .map(mapping => ({
        activityType: mapping.activityType,
        description: mapping.description,
        relevanceScore: mapping.relevanceScore,
        progressContribution: mapping.progressContribution,
        aiInsights: mapping.aiInsights,
        createdAt: mapping.createdAt
      }));

    // Generate AI insights summary
    const insightsPrompt = `
Analyze these goal-related activities and provide insights:

GOAL ACTIVITIES:
${JSON.stringify(recentActivities, null, 2)}

Provide a JSON response with:
{
  "progressSummary": "Brief summary of progress patterns and trends",
  "recommendations": ["3-5 specific recommendations for improving progress"]
}
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are a development coach analyzing learning progress. Provide actionable insights and recommendations."
        },
        { role: "user", content: insightsPrompt }
      ],
      temperature: 0.4,
      max_tokens: 1000
    });

    const insights = JSON.parse(response.choices[0]?.message?.content || '{}');

    return {
      totalActivities: goalMappings.length,
      recentActivities,
      progressSummary: insights.progressSummary || "Progress analysis unavailable",
      recommendations: insights.recommendations || []
    };

  } catch (error) {
    console.error(`[AI Service] Error generating goal insights for ${goalId}:`, error);
    return {
      totalActivities: 0,
      recentActivities: [],
      progressSummary: "Unable to analyze goal progress at this time.",
      recommendations: []
    };
  }
}