import { db } from "../db";
import { eq, and, inArray } from "drizzle-orm";
import {
  microAssessmentDimensions,
  microAssessmentQuestions,
  microAssessmentResults,
  microAssessmentConfigs,
  assessments,
  type MicroAssessmentDimension,
  type MicroAssessmentQuestion,
  type MicroAssessmentResult,
} from "@shared/schema";

interface ResponseData {
  questionIndex: number;
  response: string | number;
  rating?: number;
}

interface DimensionScore {
  dimensionId: number;
  dimensionName: string;
  rawScore: number;
  normalizedScore: number;
  percentile?: number;
  interpretation: "low" | "medium" | "high";
  questionsAnswered: number;
}

interface ScoringResult {
  dimensionScores: DimensionScore[];
  overallScore: number;
  responseData: {
    questionIndex: number;
    response: string | number;
    dimensionId?: number;
    scoreValue?: number;
  }[];
}

export async function calculateMicroAssessmentScores(
  configId: number,
  responses: ResponseData[]
): Promise<ScoringResult> {
  console.log(`[Scoring] Starting calculation for configId=${configId}, responses count=${responses.length}`);
  console.log(`[Scoring] Sample responses:`, responses.slice(0, 3));
  
  const [config] = await db
    .select()
    .from(microAssessmentConfigs)
    .where(eq(microAssessmentConfigs.id, configId));

  if (!config) {
    throw new Error(`Micro assessment config ${configId} not found`);
  }
  
  console.log(`[Scoring] Config found:`, {
    id: config.id,
    evaluationModel: config.evaluationModel,
    selectedFrameworks: config.selectedFrameworks,
  });

  const questionMappings = await db
    .select()
    .from(microAssessmentQuestions)
    .where(eq(microAssessmentQuestions.configId, configId));

  // Get dimension IDs from question mappings
  const mappedDimensionIds = [...new Set(questionMappings.map(q => q.dimensionId).filter(Boolean))] as number[];
  
  // First, fetch dimensions that are directly mapped to questions
  let dimensions: MicroAssessmentDimension[] = [];
  if (mappedDimensionIds.length > 0) {
    dimensions = await db
      .select()
      .from(microAssessmentDimensions)
      .where(inArray(microAssessmentDimensions.id, mappedDimensionIds));
  }
  
  // Determine the framework ID from the mapped dimensions
  const frameworkId = dimensions.length > 0 ? dimensions[0].frameworkId : null;

  // Check for style preference pattern using explicit config flag or description matching
  // This ensures only intentionally designed style assessments use style-preference scoring
  let isStylePreferenceAssessment = false;
  
  // Method 1: Explicit config flag in evaluation_model
  const evaluationModel = config.evaluationModel as { scoringMode?: string; frameworkId?: number } | null;
  console.log(`[Scoring] evaluationModel:`, evaluationModel);
  
  if (evaluationModel?.scoringMode === 'style_preference') {
    isStylePreferenceAssessment = true;
    console.log(`[Scoring] Detected style_preference assessment via explicit config flag`);
    
    // Fetch all framework dimensions if explicitly flagged
    const explicitFrameworkId = evaluationModel.frameworkId ?? frameworkId ?? 
      (config.selectedFrameworks && config.selectedFrameworks.length > 0 ? config.selectedFrameworks[0] : null);
    
    if (explicitFrameworkId === null) {
      throw new Error(
        `Style preference assessment config ${configId} requires a valid frameworkId. ` +
        `Set evaluationModel.frameworkId, selectedFrameworks, or ensure questions have dimensionId mappings.`
      );
    }
    
    const frameworkDimensions = await db
      .select()
      .from(microAssessmentDimensions)
      .where(eq(microAssessmentDimensions.frameworkId, explicitFrameworkId));
    
    if (frameworkDimensions.length === 0) {
      throw new Error(
        `Style preference assessment config ${configId} has frameworkId ${explicitFrameworkId} ` +
        `but no dimensions were found for this framework. Ensure dimensions are seeded.`
      );
    }
    
    dimensions = frameworkDimensions;
  }
  
  // Method 2: Detect via response option descriptions that explicitly reference dimension names
  // This is a fallback for configs that haven't been explicitly flagged
  if (!isStylePreferenceAssessment && frameworkId !== null && questionMappings.length > 0) {
    // Get all dimensions from this framework
    const frameworkDimensions = await db
      .select()
      .from(microAssessmentDimensions)
      .where(eq(microAssessmentDimensions.frameworkId, frameworkId));
    
    if (frameworkDimensions.length >= 3) {
      const dimensionNames = frameworkDimensions.map(d => d.name.toLowerCase());
      
      // Check if response option descriptions reference multiple dimension names
      let matchedDimensionCount = 0;
      const matchedDimensionIds = new Set<number>();
      
      for (const q of questionMappings) {
        if (q.responseOptions) {
          const options = q.responseOptions as { options: { value: number; description?: string }[] };
          for (const opt of options.options || []) {
            const desc = (opt.description || '').toLowerCase();
            for (const dim of frameworkDimensions) {
              // Check if description explicitly references the dimension
              const dimNameLower = dim.name.toLowerCase();
              const shortName = dimNameLower.replace(' style', '');
              if (desc.includes(shortName) && !matchedDimensionIds.has(dim.id)) {
                matchedDimensionIds.add(dim.id);
                matchedDimensionCount++;
              }
            }
          }
        }
      }
      
      // Style preference mode: descriptions reference at least 3 different dimensions
      if (matchedDimensionCount >= 3) {
        isStylePreferenceAssessment = true;
        dimensions = frameworkDimensions;
      }
    }
  }

  const dimensionMap = new Map(dimensions.map(d => [d.id, d]));
  const questionMap = new Map(questionMappings.map(q => [q.questionIndex, q]));
  
  console.log(`[Scoring] dimensionMap size=${dimensionMap.size}, questionMap size=${questionMap.size}`);
  console.log(`[Scoring] isStylePreferenceAssessment=${isStylePreferenceAssessment}`);
  console.log(`[Scoring] dimensions:`, dimensions.map(d => ({ id: d.id, name: d.name })));

  const dimensionAggregates: Map<number, { totalWeightedScore: number; totalWeight: number; count: number; name: string; minScore: number; maxScore: number }> = new Map();

  const processedResponses: ScoringResult["responseData"] = [];

  // For style preference assessments, count selections per dimension
  const stylePreferenceCounts: Map<number, number> = new Map();
  // Track total applied weight for proper normalization
  let totalAppliedWeight = 0;

  for (const response of responses) {
    const questionMapping = questionMap.get(response.questionIndex);
    console.log(`[Scoring] Processing response: questionIndex=${response.questionIndex}, response="${response.response}", hasMapping=${!!questionMapping}`);
    
    let scoreValue: number | undefined;
    let selectedDimensionId: number | undefined;
    
    if (questionMapping) {
      if (questionMapping.responseOptions) {
        const options = questionMapping.responseOptions as { options: { value: number; label: string }[] };
        console.log(`[Scoring] Question ${response.questionIndex} has ${options.options?.length || 0} options`);
        
        const selectedOption = options.options.find(
          opt => opt.label === response.response || opt.value === Number(response.response)
        );
        
        if (selectedOption) {
          scoreValue = selectedOption.value;
          console.log(`[Scoring] Matched option: label="${selectedOption.label}", value=${selectedOption.value}, scoreValue=${scoreValue}`);
          // For style preference assessments, the value IS the dimension ID
          if (isStylePreferenceAssessment && dimensionMap.has(scoreValue)) {
            selectedDimensionId = scoreValue;
            console.log(`[Scoring] Style preference: selectedDimensionId=${selectedDimensionId}`);
          }
        } else {
          console.log(`[Scoring] No option matched for response="${response.response}"`);
        }
      } else if (response.rating !== undefined) {
        scoreValue = response.rating;
      } else if (typeof response.response === 'number') {
        scoreValue = response.response;
      } else {
        const numericResponse = parseInt(response.response as string, 10);
        if (!isNaN(numericResponse)) {
          scoreValue = numericResponse;
        }
      }

      if (scoreValue !== undefined && questionMapping.isReverseCoded) {
        const dimension = questionMapping.dimensionId ? dimensionMap.get(questionMapping.dimensionId) : null;
        const maxScore = dimension?.maxScore ?? 5;
        const minScore = dimension?.minScore ?? 1;
        scoreValue = maxScore + minScore - scoreValue;
      }

      // Handle style preference assessment: count how many times each style was selected
      if (isStylePreferenceAssessment && selectedDimensionId !== undefined) {
        const weight = questionMapping.weight ?? 1.0;
        const currentCount = stylePreferenceCounts.get(selectedDimensionId) ?? 0;
        stylePreferenceCounts.set(selectedDimensionId, currentCount + weight);
        totalAppliedWeight += weight;
      } 
      // Handle traditional scoring: aggregate scores to the question's dimension
      else if (scoreValue !== undefined && questionMapping.dimensionId && !isStylePreferenceAssessment) {
        const dimension = dimensionMap.get(questionMapping.dimensionId);
        if (dimension) {
          const weight = questionMapping.weight ?? 1.0;
          
          if (!dimensionAggregates.has(dimension.id)) {
            dimensionAggregates.set(dimension.id, {
              totalWeightedScore: 0,
              totalWeight: 0,
              count: 0,
              name: dimension.name,
              minScore: dimension.minScore ?? 1,
              maxScore: dimension.maxScore ?? 5,
            });
          }
          
          const agg = dimensionAggregates.get(dimension.id)!;
          agg.totalWeightedScore += scoreValue * weight;
          agg.totalWeight += weight;
          agg.count += 1;
        }
      }
    }

    processedResponses.push({
      questionIndex: response.questionIndex,
      response: response.response,
      dimensionId: selectedDimensionId ?? questionMapping?.dimensionId ?? undefined,
      scoreValue,
    });
  }

  // For style preference assessments, convert counts to normalized scores
  if (isStylePreferenceAssessment) {
    // Use total applied weight for proper normalization with weighted questions
    // Falls back to responses.length if no weights were tracked (shouldn't happen)
    const maxPossibleWeight = totalAppliedWeight > 0 ? totalAppliedWeight : responses.length;
    for (const dimension of dimensions) {
      const count = stylePreferenceCounts.get(dimension.id) ?? 0;
      // Set up so rawScore = count and normalization gives percentage of total weight
      dimensionAggregates.set(dimension.id, {
        totalWeightedScore: count,
        totalWeight: 1,  // So rawScore = count directly
        count: count,
        name: dimension.name,
        minScore: 0,
        maxScore: maxPossibleWeight,
      });
    }
  }

  const dimensionScores: DimensionScore[] = [];
  
  for (const [dimensionId, agg] of dimensionAggregates) {
    const rawScore = agg.totalWeight > 0 ? agg.totalWeightedScore / agg.totalWeight : 0;
    const range = agg.maxScore - agg.minScore;
    const normalizedScore = range > 0 ? ((rawScore - agg.minScore) / range) * 100 : 0;
    
    let interpretation: "low" | "medium" | "high";
    if (normalizedScore < 33.33) {
      interpretation = "low";
    } else if (normalizedScore < 66.67) {
      interpretation = "medium";
    } else {
      interpretation = "high";
    }

    dimensionScores.push({
      dimensionId,
      dimensionName: agg.name,
      rawScore: Math.round(rawScore * 100) / 100,
      normalizedScore: Math.round(normalizedScore * 100) / 100,
      interpretation,
      questionsAnswered: agg.count,
    });
  }

  const overallScore = dimensionScores.length > 0
    ? dimensionScores.reduce((sum, d) => sum + d.normalizedScore, 0) / dimensionScores.length
    : 0;

  console.log(`[Scoring] Final result: processedResponses.length=${processedResponses.length}, dimensionScores.length=${dimensionScores.length}, overallScore=${Math.round(overallScore * 100) / 100}`);
  console.log(`[Scoring] Sample processedResponses:`, processedResponses.slice(0, 3));
  
  return {
    dimensionScores,
    overallScore: Math.round(overallScore * 100) / 100,
    responseData: processedResponses,
  };
}

export async function saveMicroAssessmentResult(
  userId: number,
  configId: number,
  scoringResult: ScoringResult,
  assessmentAssignmentId?: number,
  aiOutputId?: number
): Promise<MicroAssessmentResult> {
  const [result] = await db
    .insert(microAssessmentResults)
    .values({
      userId,
      configId,
      assessmentAssignmentId,
      aiOutputId,
      dimensionScores: scoringResult.dimensionScores,
      overallScore: scoringResult.overallScore,
      responseData: scoringResult.responseData,
      completedAt: new Date(),
      processingStatus: "completed",
    })
    .returning();

  return result;
}

export async function getMicroAssessmentResultByUser(
  userId: number,
  configId: number
): Promise<MicroAssessmentResult | null> {
  const [result] = await db
    .select()
    .from(microAssessmentResults)
    .where(
      and(
        eq(microAssessmentResults.userId, userId),
        eq(microAssessmentResults.configId, configId)
      )
    )
    .orderBy(microAssessmentResults.createdAt)
    .limit(1);

  return result ?? null;
}

export async function getConfigDimensions(configId: number): Promise<MicroAssessmentDimension[]> {
  const questionMappings = await db
    .select()
    .from(microAssessmentQuestions)
    .where(eq(microAssessmentQuestions.configId, configId));

  const dimensionIds = [...new Set(questionMappings.map(q => q.dimensionId).filter(Boolean))];
  
  if (dimensionIds.length === 0) {
    return [];
  }

  return db
    .select()
    .from(microAssessmentDimensions)
    .where(inArray(microAssessmentDimensions.id, dimensionIds as number[]));
}

export async function getQuestionMappings(configId: number): Promise<MicroAssessmentQuestion[]> {
  return db
    .select()
    .from(microAssessmentQuestions)
    .where(eq(microAssessmentQuestions.configId, configId));
}
