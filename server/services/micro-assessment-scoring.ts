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
  console.log(`[MicroAssessmentScoring] Starting scoring for config ${configId} with ${responses.length} responses`);
  if (responses.length > 0) {
    console.log(`[MicroAssessmentScoring] First response sample:`, JSON.stringify(responses[0]));
  }
  
  const [config] = await db
    .select()
    .from(microAssessmentConfigs)
    .where(eq(microAssessmentConfigs.id, configId));

  if (!config) {
    throw new Error(`Micro assessment config ${configId} not found`);
  }

  const questionMappings = await db
    .select()
    .from(microAssessmentQuestions)
    .where(eq(microAssessmentQuestions.configId, configId));
    
  console.log(`[MicroAssessmentScoring] Found ${questionMappings.length} question mappings for config ${configId}`);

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
  const scoringMode = evaluationModel?.scoringMode || 'traditional';
  
  if (evaluationModel?.scoringMode === 'style_preference' || evaluationModel?.scoringMode === 'dimension_mapping' || evaluationModel?.scoringMode === 'likert_sum_with_reverse') {
    // For dimension_mapping and likert_sum_with_reverse modes, we don't set isStylePreferenceAssessment
    // But we still need to fetch all framework dimensions
    if (evaluationModel.scoringMode === 'style_preference') {
      isStylePreferenceAssessment = true;
    }
    
    // Fetch all framework dimensions if explicitly flagged
    const explicitFrameworkId = evaluationModel.frameworkId ?? frameworkId ?? 
      (config.selectedFrameworks && config.selectedFrameworks.length > 0 ? config.selectedFrameworks[0] : null);
    
    if (explicitFrameworkId === null) {
      throw new Error(
        `Assessment config ${configId} with scoringMode "${evaluationModel.scoringMode}" requires a valid frameworkId. ` +
        `Set evaluationModel.frameworkId, selectedFrameworks, or ensure questions have dimensionId mappings.`
      );
    }
    
    const frameworkDimensions = await db
      .select()
      .from(microAssessmentDimensions)
      .where(eq(microAssessmentDimensions.frameworkId, explicitFrameworkId));
    
    if (frameworkDimensions.length === 0) {
      throw new Error(
        `Assessment config ${configId} has frameworkId ${explicitFrameworkId} ` +
        `but no dimensions were found for this framework. Ensure dimensions are seeded.`
      );
    }
    
    dimensions = frameworkDimensions;
    console.log(`[MicroAssessmentScoring] Loaded ${dimensions.length} dimensions for frameworkId ${explicitFrameworkId}: ${dimensions.map(d => `${d.id}=${d.name}`).join(', ')}`);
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

  // Ensure dimension IDs are normalized to numbers for consistent lookups
  // (Database bigint columns may return as strings in some drivers)
  const dimensionMap = new Map(dimensions.map(d => [Number(d.id), d]));
  const questionMap = new Map(questionMappings.map(q => [q.questionIndex, q]));
  
  console.log(`[MicroAssessmentScoring] dimensionMap keys: ${Array.from(dimensionMap.keys()).join(', ')}, scoringMode: ${scoringMode}`);

  const dimensionAggregates: Map<number, { totalWeightedScore: number; totalWeight: number; count: number; name: string; minScore: number; maxScore: number }> = new Map();

  const processedResponses: ScoringResult["responseData"] = [];

  // For style preference assessments, count selections per dimension
  const stylePreferenceCounts: Map<number, number> = new Map();
  // Track total applied weight for proper normalization
  let totalAppliedWeight = 0;

  for (const response of responses) {
    const questionMapping = questionMap.get(response.questionIndex);
    
    console.log(`[MicroAssessmentScoring] Processing response for questionIndex ${response.questionIndex}: response="${response.response}", hasMapping=${!!questionMapping}`);
    
    let scoreValue: number | undefined;
    let selectedDimensionId: number | undefined;
    
    if (questionMapping) {
      if (questionMapping.responseOptions) {
        const options = questionMapping.responseOptions as { options: { value: number | string; label: string; description?: string; dimensionId?: number; score?: number }[] };
        
        // Match by label, value, OR description (some assessments use description as the displayed option text)
        const selectedOption = options.options.find(
          opt => opt.label === response.response || 
                 String(opt.value) === String(response.response) ||
                 opt.description === response.response
        );
        
        console.log(`[MicroAssessmentScoring] Question ${response.questionIndex}: looking for "${response.response}" in options. Found: ${selectedOption ? `label=${selectedOption.label}, value=${selectedOption.value}, score=${selectedOption.score}, dimensionId=${selectedOption.dimensionId}` : 'NO MATCH'}`);
        
        if (selectedOption) {
          // Determine scoreValue with fallbacks:
          // 1. Use explicit 'score' property if available
          // 2. If 'value' is numeric, use that
          // 3. Try to parse 'value' as a number
          // 4. For dimension-mapped options, default to 1 (each selection counts once)
          if (selectedOption.score !== undefined) {
            scoreValue = selectedOption.score;
          } else if (typeof selectedOption.value === 'number') {
            scoreValue = selectedOption.value;
          } else {
            const numericValue = Number(selectedOption.value);
            if (!isNaN(numericValue)) {
              scoreValue = numericValue;
            }
          }
          
          // Check for dimension mapping mode: each option has its own dimensionId
          // Note: dimensionId from JSON may be a string, so coerce to number for Map lookup
          const optionDimensionId = selectedOption.dimensionId !== undefined ? Number(selectedOption.dimensionId) : undefined;
          if (optionDimensionId !== undefined && dimensionMap.has(optionDimensionId)) {
            selectedDimensionId = optionDimensionId;
            // For dimension-mapped options without explicit score, default to 1
            if (scoreValue === undefined) {
              scoreValue = 1;
            }
          }
          // For style preference assessments, the value IS the dimension ID
          else if (isStylePreferenceAssessment && scoreValue !== undefined && dimensionMap.has(scoreValue)) {
            selectedDimensionId = scoreValue;
          }
          console.log(`[MicroAssessmentScoring] Question ${response.questionIndex}: scoreValue=${scoreValue}, selectedDimensionId=${selectedDimensionId}`);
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
        // For likert_sum_with_reverse mode, use 7 - x for 6-point scale
        // Otherwise use dimension-based reversal (maxScore + minScore - x)
        if (scoringMode === 'likert_sum_with_reverse') {
          // 6-point Likert scale: reverse = 7 - original
          scoreValue = 7 - scoreValue;
        } else {
          const dimension = questionMapping.dimensionId ? dimensionMap.get(Number(questionMapping.dimensionId)) : null;
          const maxScore = dimension?.maxScore ?? 5;
          const minScore = dimension?.minScore ?? 1;
          scoreValue = maxScore + minScore - scoreValue;
        }
      }

      // Handle style preference assessment: count how many times each style was selected
      if (isStylePreferenceAssessment && selectedDimensionId !== undefined) {
        const weight = questionMapping.weight ?? 1.0;
        const currentCount = stylePreferenceCounts.get(selectedDimensionId) ?? 0;
        stylePreferenceCounts.set(selectedDimensionId, currentCount + weight);
        totalAppliedWeight += weight;
      } 
      // Handle dimension mapping mode: each response option maps to a dimension with a score value
      else if (scoreValue !== undefined && selectedDimensionId !== undefined && !isStylePreferenceAssessment) {
        const dimension = dimensionMap.get(selectedDimensionId);
        if (dimension) {
          const weight = questionMapping.weight ?? 1.0;
          const dimId = Number(dimension.id);
          
          if (!dimensionAggregates.has(dimId)) {
            dimensionAggregates.set(dimId, {
              totalWeightedScore: 0,
              totalWeight: 0,
              count: 0,
              name: dimension.name,
              minScore: dimension.minScore ?? 0,
              maxScore: dimension.maxScore ?? 10,
            });
          }
          
          const agg = dimensionAggregates.get(dimId)!;
          agg.totalWeightedScore += scoreValue * weight;
          agg.totalWeight += weight;
          agg.count += 1;
        }
      }
      // Handle traditional scoring: aggregate scores to the question's dimension
      else if (scoreValue !== undefined && questionMapping.dimensionId && !isStylePreferenceAssessment) {
        const dimension = dimensionMap.get(Number(questionMapping.dimensionId));
        if (dimension) {
          const weight = questionMapping.weight ?? 1.0;
          const dimId = Number(dimension.id);
          
          if (!dimensionAggregates.has(dimId)) {
            dimensionAggregates.set(dimId, {
              totalWeightedScore: 0,
              totalWeight: 0,
              count: 0,
              name: dimension.name,
              minScore: dimension.minScore ?? 1,
              maxScore: dimension.maxScore ?? 5,
            });
          }
          
          const agg = dimensionAggregates.get(dimId)!;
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
      const dimId = Number(dimension.id);
      const count = stylePreferenceCounts.get(dimId) ?? 0;
      // Set up so rawScore = count and normalization gives percentage of total weight
      dimensionAggregates.set(dimId, {
        totalWeightedScore: count,
        totalWeight: 1,  // So rawScore = count directly
        count: count,
        name: dimension.name,
        minScore: 0,
        maxScore: maxPossibleWeight,
      });
    }
  }
  
  // For dimension_mapping mode, ensure ALL framework dimensions are included
  // (even those with 0 selections) for complete reporting
  if (scoringMode === 'dimension_mapping') {
    for (const dimension of dimensions) {
      const dimId = Number(dimension.id);
      if (!dimensionAggregates.has(dimId)) {
        dimensionAggregates.set(dimId, {
          totalWeightedScore: 0,
          totalWeight: 0,
          count: 0,
          name: dimension.name,
          minScore: 0,
          maxScore: responses.length,
        });
      }
    }
  }

  const dimensionScores: DimensionScore[] = [];
  
  // For dimension_mapping with per-option dimensionIds (like Conflict Mode/Lencioni), 
  // normalize against total responses since we're counting selections per dimension
  const totalResponses = responses.length;
  
  // Detect if this is a "weighted" dimension_mapping (options have varying score values)
  // vs "uniform" dimension_mapping (all options have score=1)
  // We detect this by checking if any dimension has totalWeightedScore != count
  let isWeightedDimensionMapping = false;
  if (scoringMode === 'dimension_mapping') {
    for (const [, agg] of dimensionAggregates) {
      if (agg.count > 0 && Math.abs(agg.totalWeightedScore - agg.count) > 0.01) {
        isWeightedDimensionMapping = true;
        break;
      }
    }
  }
  
  for (const [dimensionId, agg] of dimensionAggregates) {
    // Scoring modes:
    // 1. likert_sum_with_reverse: Sum scores per dimension (Change-Readiness)
    // 2. dimension_mapping (uniform): Count selections per dimension (Conflict Mode - all score=1)
    // 3. dimension_mapping (weighted): Average scores per dimension (Cross-Functional - varying scores)
    // 4. traditional: Weighted average of likert scores per dimension (Five Dysfunctions)
    let rawScore: number;
    let effectiveMin: number;
    let effectiveMax: number;
    
    if (scoringMode === 'likert_sum_with_reverse') {
      // Sum mode: rawScore = totalWeightedScore (sum of item scores per dimension)
      rawScore = agg.totalWeightedScore;
      effectiveMin = agg.minScore;
      effectiveMax = agg.maxScore;
    } else if (scoringMode === 'dimension_mapping' && isWeightedDimensionMapping) {
      // Weighted dimension mapping: Average the score values per dimension
      // e.g., Cross-Functional with options having values 2-9
      rawScore = agg.count > 0 ? agg.totalWeightedScore / agg.count : 0;
      // Use the min/max from options (typically 1-10 or similar)
      effectiveMin = agg.minScore;
      effectiveMax = agg.maxScore;
    } else if (scoringMode === 'dimension_mapping') {
      // Uniform dimension mapping: Count selections per dimension
      // e.g., Conflict Mode where all options have score=1
      rawScore = agg.count;
      effectiveMin = 0;
      effectiveMax = totalResponses;
    } else {
      // Traditional: weighted average (likert scales)
      rawScore = agg.totalWeight > 0 ? agg.totalWeightedScore / agg.totalWeight : 0;
      effectiveMin = agg.minScore;
      effectiveMax = agg.maxScore;
    }
    const range = effectiveMax - effectiveMin;
    const normalizedScore = range > 0 ? ((rawScore - effectiveMin) / range) * 100 : 0;
    
    // Interpretation bands depend on the scoring mode:
    // - dimension_mapping (Lencioni): 0-30% Low, 30-70% Moderate, 70-100% High (0-10 scale: 0-3, 4-6, 7-10)
    // - likert_sum_with_reverse: 5-21 Low, 22-26 Medium (optimal), 27-30 High (5-30 scale)
    //   Normalized: Low < 68% (rawScore < 22), Medium 68-84%, High > 84% (rawScore > 26)
    // - traditional (1-5 scale): 0-33% Low, 33-67% Moderate, 67-100% High
    // - style_preference: use 33/67 thresholds (percentage-based)
    let interpretation: "low" | "medium" | "high";
    let lowThreshold = 33.33;
    let highThreshold = 66.67;
    
    // Use Lencioni-specific thresholds for dimension_mapping mode
    if (scoringMode === 'dimension_mapping') {
      lowThreshold = 30;
      highThreshold = 70;
    }
    // Use Change-Readiness thresholds for likert_sum_with_reverse mode
    // Optimal range: 22-26 out of 5-30 = normalized 68-84%
    else if (scoringMode === 'likert_sum_with_reverse') {
      lowThreshold = 68;  // Below 22/25 normalized
      highThreshold = 84; // Above 26/25 normalized
    }
    
    if (normalizedScore < lowThreshold) {
      interpretation = "low";
    } else if (normalizedScore < highThreshold) {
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
