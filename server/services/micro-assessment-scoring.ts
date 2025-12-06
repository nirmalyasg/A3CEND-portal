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

  const dimensionIds = [...new Set(questionMappings.map(q => q.dimensionId).filter(Boolean))];
  
  let dimensions: MicroAssessmentDimension[] = [];
  if (dimensionIds.length > 0) {
    dimensions = await db
      .select()
      .from(microAssessmentDimensions)
      .where(inArray(microAssessmentDimensions.id, dimensionIds as number[]));
  }

  const dimensionMap = new Map(dimensions.map(d => [d.id, d]));
  const questionMap = new Map(questionMappings.map(q => [q.questionIndex, q]));

  const dimensionAggregates: Map<number, { totalWeightedScore: number; totalWeight: number; count: number; name: string; minScore: number; maxScore: number }> = new Map();

  const processedResponses: ScoringResult["responseData"] = [];

  for (const response of responses) {
    const questionMapping = questionMap.get(response.questionIndex);
    
    let scoreValue: number | undefined;
    
    if (questionMapping) {
      if (questionMapping.responseOptions) {
        const options = questionMapping.responseOptions as { options: { value: number; label: string }[] };
        const selectedOption = options.options.find(
          opt => opt.label === response.response || opt.value === Number(response.response)
        );
        if (selectedOption) {
          scoreValue = selectedOption.value;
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

      if (scoreValue !== undefined && questionMapping.dimensionId) {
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
      dimensionId: questionMapping?.dimensionId ?? undefined,
      scoreValue,
    });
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
