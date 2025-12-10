import { Router } from "express";
import { db } from "../db";
import { 
  psychologicalFrameworks, 
  questionnaireTemplates, 
  microAssessmentConfigs,
  microAssessmentAiOutputs,
  microAssessmentDimensions,
  microAssessmentQuestions,
  microAssessmentResults,
  assessments,
  assessmentAssignments,
  users
} from "@shared/schema";
import { eq, desc, and, inArray } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { z } from "zod";
import { generateOpenAIAnalysis } from "../utils/openai";
import {
  calculateMicroAssessmentScores,
  saveMicroAssessmentResult,
  getConfigDimensions,
  getQuestionMappings,
} from "../services/micro-assessment-scoring";

const router = Router();

// ===========================================
// PSYCHOLOGICAL FRAMEWORKS ROUTES
// ===========================================

// GET /api/micro-assessment/frameworks - Get all psychological frameworks
router.get("/frameworks", requireAuth, async (req, res) => {
  try {
    const frameworks = await db
      .select()
      .from(psychologicalFrameworks)
      .where(eq(psychologicalFrameworks.isActive, true))
      .orderBy(desc(psychologicalFrameworks.createdAt));

    res.json({ success: true, data: frameworks });
  } catch (error) {
    console.error("Error fetching psychological frameworks:", error);
    res.status(500).json({ 
      success: false, 
      error: "Failed to fetch psychological frameworks" 
    });
  }
});

// GET /api/micro-assessment/frameworks/:id - Get single framework
router.get("/frameworks/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const [framework] = await db
      .select()
      .from(psychologicalFrameworks)
      .where(eq(psychologicalFrameworks.id, parseInt(id)));

    if (!framework) {
      return res.status(404).json({
        success: false,
        error: "Psychological framework not found"
      });
    }

    res.json({ success: true, data: framework });
  } catch (error) {
    console.error("Error fetching psychological framework:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch psychological framework"
    });
  }
});

// POST /api/micro-assessment/frameworks - Create new framework
router.post("/frameworks", requireAuth, async (req, res) => {
  try {
    const frameworkSchema = z.object({
      name: z.string().min(1, "Name is required"),
      description: z.string().min(1, "Description is required"),
      category: z.string().min(1, "Category is required"),
      keyDimensions: z.array(z.string()).optional().default([]),
      scoringGuidelines: z.any().optional(),
      referenceSource: z.string().optional(),
    });

    const validatedData = frameworkSchema.parse(req.body);

    const [newFramework] = await db
      .insert(psychologicalFrameworks)
      .values({
        name: validatedData.name,
        description: validatedData.description,
        category: validatedData.category,
        keyDimensions: validatedData.keyDimensions,
        scoringGuidelines: validatedData.scoringGuidelines || null,
        referenceSource: validatedData.referenceSource || null,
        isActive: true,
        createdAt: new Date(),
      })
      .returning();

    res.status(201).json({ success: true, data: newFramework });
  } catch (error) {
    console.error("Error creating psychological framework:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to create psychological framework"
    });
  }
});

// PUT /api/micro-assessment/frameworks/:id - Update framework
router.put("/frameworks/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const updateSchema = z.object({
      name: z.string().min(1).optional(),
      description: z.string().min(1).optional(),
      category: z.string().min(1).optional(),
      keyDimensions: z.array(z.string()).optional(),
      scoringGuidelines: z.any().optional(),
      referenceSource: z.string().optional(),
      isActive: z.boolean().optional(),
    });

    const validatedData = updateSchema.parse(req.body);

    const [updatedFramework] = await db
      .update(psychologicalFrameworks)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(psychologicalFrameworks.id, parseInt(id)))
      .returning();

    if (!updatedFramework) {
      return res.status(404).json({
        success: false,
        error: "Psychological framework not found"
      });
    }

    res.json({ success: true, data: updatedFramework });
  } catch (error) {
    console.error("Error updating psychological framework:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to update psychological framework"
    });
  }
});

// DELETE /api/micro-assessment/frameworks/:id - Soft delete framework
router.delete("/frameworks/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const [updatedFramework] = await db
      .update(psychologicalFrameworks)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(psychologicalFrameworks.id, parseInt(id)))
      .returning();

    if (!updatedFramework) {
      return res.status(404).json({
        success: false,
        error: "Psychological framework not found"
      });
    }

    res.json({ success: true, message: "Framework deactivated successfully" });
  } catch (error) {
    console.error("Error deactivating psychological framework:", error);
    res.status(500).json({
      success: false,
      error: "Failed to deactivate psychological framework"
    });
  }
});

// ===========================================
// QUESTIONNAIRE TEMPLATES ROUTES
// ===========================================

// GET /api/micro-assessment/templates - Get all questionnaire templates
router.get("/templates", requireAuth, async (req, res) => {
  try {
    const templates = await db
      .select()
      .from(questionnaireTemplates)
      .where(eq(questionnaireTemplates.isActive, true))
      .orderBy(desc(questionnaireTemplates.createdAt));

    res.json({ success: true, data: templates });
  } catch (error) {
    console.error("Error fetching questionnaire templates:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch questionnaire templates"
    });
  }
});

// GET /api/micro-assessment/templates/:id - Get single template
router.get("/templates/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const [template] = await db
      .select()
      .from(questionnaireTemplates)
      .where(eq(questionnaireTemplates.id, parseInt(id)));

    if (!template) {
      return res.status(404).json({
        success: false,
        error: "Questionnaire template not found"
      });
    }

    res.json({ success: true, data: template });
  } catch (error) {
    console.error("Error fetching questionnaire template:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch questionnaire template"
    });
  }
});

// POST /api/micro-assessment/templates - Create new template
router.post("/templates", requireAuth, async (req, res) => {
  try {
    const templateSchema = z.object({
      name: z.string().min(1, "Name is required"),
      description: z.string().min(1, "Description is required"),
      category: z.string().min(1, "Category is required"),
      questionStructure: z.any().optional(),
      defaultFrameworks: z.array(z.number()).optional().default([]),
      sampleQuestions: z.any().optional(),
      isSystemTemplate: z.boolean().optional().default(false),
    });

    const validatedData = templateSchema.parse(req.body);
    const userId = req.user?.id;

    const [newTemplate] = await db
      .insert(questionnaireTemplates)
      .values({
        name: validatedData.name,
        description: validatedData.description,
        category: validatedData.category,
        questionStructure: validatedData.questionStructure || null,
        defaultFrameworks: validatedData.defaultFrameworks,
        sampleQuestions: validatedData.sampleQuestions || null,
        isSystemTemplate: validatedData.isSystemTemplate,
        createdByUserId: userId || null,
        isActive: true,
        createdAt: new Date(),
      })
      .returning();

    res.status(201).json({ success: true, data: newTemplate });
  } catch (error) {
    console.error("Error creating questionnaire template:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to create questionnaire template"
    });
  }
});

// PUT /api/micro-assessment/templates/:id - Update template
router.put("/templates/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const updateSchema = z.object({
      name: z.string().min(1).optional(),
      description: z.string().min(1).optional(),
      category: z.string().min(1).optional(),
      questionStructure: z.any().optional(),
      defaultFrameworks: z.array(z.number()).optional(),
      sampleQuestions: z.any().optional(),
      isActive: z.boolean().optional(),
    });

    const validatedData = updateSchema.parse(req.body);

    const [updatedTemplate] = await db
      .update(questionnaireTemplates)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(questionnaireTemplates.id, parseInt(id)))
      .returning();

    if (!updatedTemplate) {
      return res.status(404).json({
        success: false,
        error: "Questionnaire template not found"
      });
    }

    res.json({ success: true, data: updatedTemplate });
  } catch (error) {
    console.error("Error updating questionnaire template:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to update questionnaire template"
    });
  }
});

// DELETE /api/micro-assessment/templates/:id - Soft delete template
router.delete("/templates/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const [updatedTemplate] = await db
      .update(questionnaireTemplates)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(questionnaireTemplates.id, parseInt(id)))
      .returning();

    if (!updatedTemplate) {
      return res.status(404).json({
        success: false,
        error: "Questionnaire template not found"
      });
    }

    res.json({ success: true, message: "Template deactivated successfully" });
  } catch (error) {
    console.error("Error deactivating questionnaire template:", error);
    res.status(500).json({
      success: false,
      error: "Failed to deactivate questionnaire template"
    });
  }
});

// ===========================================
// MICRO ASSESSMENT CONFIGS ROUTES
// ===========================================

// GET /api/micro-assessment/configs - Get all micro assessment configs
router.get("/configs", requireAuth, async (req, res) => {
  try {
    const configs = await db
      .select()
      .from(microAssessmentConfigs)
      .orderBy(desc(microAssessmentConfigs.createdAt));

    res.json({ success: true, data: configs });
  } catch (error) {
    console.error("Error fetching micro assessment configs:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch micro assessment configs"
    });
  }
});

// GET /api/micro-assessment/configs/assessment/:assessmentId - Get config by assessment ID
router.get("/configs/assessment/:assessmentId", requireAuth, async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const [config] = await db
      .select()
      .from(microAssessmentConfigs)
      .where(eq(microAssessmentConfigs.assessmentId, parseInt(assessmentId)));

    if (!config) {
      return res.status(404).json({
        success: false,
        error: "Micro assessment config not found"
      });
    }

    res.json({ success: true, data: config });
  } catch (error) {
    console.error("Error fetching micro assessment config:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch micro assessment config"
    });
  }
});

// POST /api/micro-assessment/configs - Create new config
router.post("/configs", requireAuth, async (req, res) => {
  try {
    const configSchema = z.object({
      assessmentId: z.number().min(1, "Assessment ID is required"),
      title: z.string().min(1, "Title is required"),
      selectedFrameworks: z.array(z.number()).optional().default([]),
      promptVariables: z.any().optional(),
      analysisPromptTemplate: z.string().min(1, "Analysis prompt template is required"),
      expectedOutputSchema: z.any().optional(),
      autoAnalyze: z.boolean().optional().default(true),
    });

    const validatedData = configSchema.parse(req.body);

    const [newConfig] = await db
      .insert(microAssessmentConfigs)
      .values({
        assessmentId: validatedData.assessmentId,
        title: validatedData.title,
        selectedFrameworks: validatedData.selectedFrameworks,
        promptVariables: validatedData.promptVariables || null,
        analysisPromptTemplate: validatedData.analysisPromptTemplate,
        expectedOutputSchema: validatedData.expectedOutputSchema || null,
        autoAnalyze: validatedData.autoAnalyze,
        status: "active",
        createdAt: new Date(),
      })
      .returning();

    res.status(201).json({ success: true, data: newConfig });
  } catch (error) {
    console.error("Error creating micro assessment config:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to create micro assessment config"
    });
  }
});

// PUT /api/micro-assessment/configs/:id - Update config
router.put("/configs/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const updateSchema = z.object({
      title: z.string().min(1).optional(),
      selectedFrameworks: z.array(z.number()).optional(),
      promptVariables: z.any().optional(),
      analysisPromptTemplate: z.string().min(1).optional(),
      expectedOutputSchema: z.any().optional(),
      autoAnalyze: z.boolean().optional(),
      status: z.enum(["active", "inactive"]).optional(),
    });

    const validatedData = updateSchema.parse(req.body);

    const [updatedConfig] = await db
      .update(microAssessmentConfigs)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(microAssessmentConfigs.id, parseInt(id)))
      .returning();

    if (!updatedConfig) {
      return res.status(404).json({
        success: false,
        error: "Micro assessment config not found"
      });
    }

    res.json({ success: true, data: updatedConfig });
  } catch (error) {
    console.error("Error updating micro assessment config:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to update micro assessment config"
    });
  }
});

// DELETE /api/micro-assessment/configs/:id - Delete config
router.delete("/configs/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const [updatedConfig] = await db
      .update(microAssessmentConfigs)
      .set({
        status: "inactive",
        updatedAt: new Date(),
      })
      .where(eq(microAssessmentConfigs.id, parseInt(id)))
      .returning();

    if (!updatedConfig) {
      return res.status(404).json({
        success: false,
        error: "Micro assessment config not found"
      });
    }

    res.json({ success: true, message: "Config deactivated successfully" });
  } catch (error) {
    console.error("Error deactivating micro assessment config:", error);
    res.status(500).json({
      success: false,
      error: "Failed to deactivate micro assessment config"
    });
  }
});

// ===========================================
// MICRO ASSESSMENT TAKING ROUTES
// ===========================================

// GET /api/micro-assessment/take/:id - Get micro assessment for taking
router.get("/take/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;

    // Get the assessment
    const [assessment] = await db
      .select()
      .from(assessments)
      .where(and(
        eq(assessments.id, parseInt(id)),
        eq(assessments.type, "micro-assessment")
      ));

    if (!assessment) {
      return res.status(404).json({
        success: false,
        error: "Micro assessment not found"
      });
    }

    // Get the micro assessment configuration
    const [config] = await db
      .select()
      .from(microAssessmentConfigs)
      .where(eq(microAssessmentConfigs.assessmentId, parseInt(id)));

    // Get associated frameworks if config exists
    let frameworks: any[] = [];
    let dimensions: any[] = [];
    let questionMappings: any[] = [];
    
    if (config) {
      frameworks = await db
        .select()
        .from(psychologicalFrameworks)
        .where(eq(psychologicalFrameworks.isActive, true));

      // Get dimension metadata for enhanced scoring
      dimensions = await getConfigDimensions(config.id);
      
      // Get question-to-dimension mappings with response options
      questionMappings = await getQuestionMappings(config.id);
    }

    // Check for existing completed result for this user
    let existingResult = null;
    let existingAiOutput = null;
    
    if (config) {
      const [result] = await db
        .select()
        .from(microAssessmentResults)
        .where(and(
          eq(microAssessmentResults.configId, config.id),
          eq(microAssessmentResults.userId, userId)
        ))
        .orderBy(desc(microAssessmentResults.createdAt))
        .limit(1);
      
      if (result) {
        existingResult = result;
        
        // Get AI output if available
        if (result.aiOutputId) {
          const [aiOutput] = await db
            .select()
            .from(microAssessmentAiOutputs)
            .where(eq(microAssessmentAiOutputs.id, result.aiOutputId));
          existingAiOutput = aiOutput;
        }
      }
    }

    // Normalize question structure - some assessments use 'text' instead of 'question'
    // and may not have 'id' fields
    const rawQuestions = assessment.questions as any[] || [];
    const normalizedQuestions = rawQuestions.map((q: any, index: number) => ({
      id: q.id ?? index, // Use index as fallback ID if not present
      question: q.question ?? q.text ?? '', // Support both 'question' and 'text' fields
      type: q.type || 'text',
      options: q.options || [],
      points: q.points,
      category: q.category,
      styleMapping: q.styleMapping,
    }));
    
    // Create a copy of the assessment with normalized questions
    const normalizedAssessment = {
      ...assessment,
      questions: normalizedQuestions,
    };

    res.json({ 
      success: true, 
      data: {
        assessment: normalizedAssessment,
        config,
        frameworks: config?.selectedFrameworks 
          ? frameworks.filter(f => config.selectedFrameworks.includes(f.id))
          : [],
        // Enhanced micro assessment data
        dimensions,
        questionMappings,
        // Existing result data if completed
        existingResult,
        existingAiOutput,
        isCompleted: !!existingResult,
      }
    });
  } catch (error) {
    console.error("Error fetching micro assessment:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch micro assessment"
    });
  }
});

// POST /api/micro-assessment/responses - Submit micro assessment responses
router.post("/responses", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    
    const responseSchema = z.object({
      assessmentId: z.number(),
      responses: z.array(z.object({
        questionId: z.number(),
        questionIndex: z.number().optional(),
        response: z.string(),
        rating: z.number().optional(),
      })),
    });

    const validatedData = responseSchema.parse(req.body);

    // Get the assessment and config
    const [assessment] = await db
      .select()
      .from(assessments)
      .where(eq(assessments.id, validatedData.assessmentId));

    if (!assessment) {
      return res.status(404).json({
        success: false,
        error: "Assessment not found"
      });
    }

    const [config] = await db
      .select()
      .from(microAssessmentConfigs)
      .where(eq(microAssessmentConfigs.assessmentId, validatedData.assessmentId));

    // Calculate dimension scores if config exists
    let scoringResult = null;
    let savedResult = null;
    
    if (config) {
      try {
        // Get the questions from assessment to map question IDs to indices
        const questions = assessment.questions as any[] || [];
        
        // Build a map from question ID to index
        // For questions with explicit IDs, use those; otherwise the ID is the index itself
        const questionIdToIndex = new Map<number, number>();
        questions.forEach((q, idx) => {
          const qId = q.id ?? idx; // If no id, the frontend uses index as id
          questionIdToIndex.set(qId, idx);
        });
        
        console.log(`[Micro Assessment] Processing ${validatedData.responses.length} responses for config ${config.id}`);
        
        // Transform responses for scoring service - use proper question index
        const scoringResponses = validatedData.responses.map((r, idx) => {
          // The questionId from frontend is either the actual ID or the index (for assessments without IDs)
          const mappedIndex = questionIdToIndex.get(r.questionId);
          // Priority: mapped index from questionId, then explicit questionIndex from frontend, then array position
          const questionIndex = mappedIndex !== undefined ? mappedIndex : (r.questionIndex !== undefined ? r.questionIndex : idx);
          
          console.log(`[Micro Assessment] Response ${idx}: questionId=${r.questionId} -> questionIndex=${questionIndex}, response="${r.response}", rating=${r.rating}`);
          
          return {
            questionIndex,
            response: r.response,
            rating: r.rating,
          };
        });
        
        scoringResult = await calculateMicroAssessmentScores(config.id, scoringResponses);
        
        // Save the structured result
        savedResult = await saveMicroAssessmentResult(
          userId,
          config.id,
          scoringResult,
          undefined, // assessmentAssignmentId - could be added if tracking assignments
          undefined  // aiOutputId - will be linked after AI analysis
        );
        
        console.log(`[Micro Assessment] Calculated scores for user ${userId}:`, {
          configId: config.id,
          overallScore: scoringResult.overallScore,
          dimensionCount: scoringResult.dimensionScores.length,
        });
      } catch (scoringError) {
        console.error("Error calculating dimension scores:", scoringError);
        // Continue with AI analysis even if scoring fails
      }
    }

    // If auto-analyze is enabled and config exists, trigger AI analysis
    if (config && config.autoAnalyze) {
      try {
        // Get the user's assignment for this assessment
        const [assignment] = await db
          .select()
          .from(assessmentAssignments)
          .where(and(
            eq(assessmentAssignments.assessmentId, validatedData.assessmentId),
            eq(assessmentAssignments.assignedToUserId, userId)
          ))
          .orderBy(desc(assessmentAssignments.createdAt))
          .limit(1);

        if (!assignment) {
          console.error(`No assignment found for user ${userId} and assessment ${validatedData.assessmentId}`);
          return res.status(404).json({
            success: false,
            error: "Assessment assignment not found. Please ensure you have been assigned this assessment."
          });
        }

        // Get frameworks for analysis
        const frameworks = await db
          .select()
          .from(psychologicalFrameworks)
          .where(eq(psychologicalFrameworks.isActive, true));

        const selectedFrameworks = frameworks.filter(f => 
          config.selectedFrameworks.includes(f.id)
        );

        // Extract skill areas from assessment questions
        const questions = assessment.questions as any[] || [];
        const skillAreas = [...new Set(
          questions
            .map(q => q.skillArea || q.category || q.competency)
            .filter(Boolean)
        )];

        // Map responses with question context
        const responsesWithContext = validatedData.responses.map((r, index) => {
          const question = questions.find(q => q.id === r.questionId) || questions[index];
          return {
            ...r,
            questionText: question?.question || `Question ${r.questionId}`,
            skillArea: question?.skillArea || question?.category || 'General',
            selectedOption: r.response
          };
        });

        // Prepare analysis data - now includes dimension scores for better AI insights
        const analysisData = {
          assessmentTitle: assessment.title,
          skillAreas: skillAreas.join(', '),
          frameworks: selectedFrameworks.map(f => ({
            name: f.name,
            description: f.description,
            category: f.category,
            keyDimensions: f.keyDimensions
          })),
          responses: responsesWithContext,
          promptVariables: config.promptVariables || {},
          // Enhanced: Include computed dimension scores for AI context
          dimensionScores: scoringResult?.dimensionScores || [],
          overallScore: scoringResult?.overallScore || null,
        };

        // Generate AI analysis
        const analysisResult = await generateOpenAIAnalysis(
          config.analysisPromptTemplate,
          analysisData
        );

        // Store AI output with correct column names matching schema
        const [aiOutput] = await db
          .insert(microAssessmentAiOutputs)
          .values({
            assessmentAssignmentId: assignment.id,
            microAssessmentConfigId: config.id,
            frameworksUsed: config.selectedFrameworks || [],
            promptVariablesUsed: config.promptVariables || {},
            llmModel: "gpt-4o",
            processingStatus: "completed",
            analysisResult: analysisResult,
            insightsSummary: typeof analysisResult === 'object' && analysisResult?.summary 
              ? String(analysisResult.summary) 
              : null,
            strengths: typeof analysisResult === 'object' && Array.isArray(analysisResult?.strengths) 
              ? analysisResult.strengths 
              : null,
            growthAreas: typeof analysisResult === 'object' && Array.isArray(analysisResult?.growthAreas) 
              ? analysisResult.growthAreas 
              : null,
            recommendations: typeof analysisResult === 'object' && analysisResult?.recommendations 
              ? analysisResult.recommendations 
              : null,
            confidenceScore: 0.85,
          })
          .returning();

        // Link AI output to saved result if exists
        if (savedResult) {
          await db
            .update(microAssessmentResults)
            .set({ aiOutputId: aiOutput.id, updatedAt: new Date() })
            .where(eq(microAssessmentResults.id, savedResult.id));
        }

        res.json({
          success: true,
          data: {
            message: "Assessment completed successfully",
            analysisId: aiOutput.id,
            resultId: savedResult?.id,
            hasAnalysis: true,
            hasDimensionScores: (scoringResult?.dimensionScores?.length || 0) > 0,
            dimensionScores: scoringResult?.dimensionScores || [],
            overallScore: scoringResult?.overallScore,
          }
        });

      } catch (analysisError) {
        console.error("Error generating AI analysis:", analysisError);
        
        // Still return dimension scores even if AI analysis fails
        res.json({
          success: true,
          data: {
            message: "Assessment completed successfully",
            resultId: savedResult?.id,
            hasAnalysis: false,
            hasDimensionScores: (scoringResult?.dimensionScores?.length || 0) > 0,
            dimensionScores: scoringResult?.dimensionScores || [],
            overallScore: scoringResult?.overallScore,
            error: "AI analysis failed but responses and scores were saved"
          }
        });
      }
    } else {
      // No auto-analysis, return dimension scores only
      res.json({
        success: true,
        data: {
          message: "Assessment completed successfully",
          resultId: savedResult?.id,
          hasAnalysis: false,
          hasDimensionScores: (scoringResult?.dimensionScores?.length || 0) > 0,
          dimensionScores: scoringResult?.dimensionScores || [],
          overallScore: scoringResult?.overallScore,
        }
      });
    }

  } catch (error) {
    console.error("Error submitting micro assessment responses:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to submit assessment responses"
    });
  }
});

// GET /api/micro-assessment/results/:assessmentId - Get AI analysis results
router.get("/results/:assessmentId", requireAuth, async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const userId = (req as any).user.id;

    // Get the assessment config
    const [config] = await db
      .select()
      .from(microAssessmentConfigs)
      .where(eq(microAssessmentConfigs.assessmentId, parseInt(assessmentId)));

    if (!config) {
      return res.status(404).json({
        success: false,
        error: "Micro assessment configuration not found"
      });
    }

    // Get the user's assignment for this assessment
    const [assignment] = await db
      .select()
      .from(assessmentAssignments)
      .where(and(
        eq(assessmentAssignments.assessmentId, parseInt(assessmentId)),
        eq(assessmentAssignments.assignedToUserId, userId)
      ))
      .orderBy(desc(assessmentAssignments.createdAt))
      .limit(1);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        error: "No assessment assignment found"
      });
    }

    // Get the latest AI output for this assignment and config
    const [aiOutput] = await db
      .select()
      .from(microAssessmentAiOutputs)
      .where(and(
        eq(microAssessmentAiOutputs.microAssessmentConfigId, config.id),
        eq(microAssessmentAiOutputs.assessmentAssignmentId, assignment.id)
      ))
      .orderBy(desc(microAssessmentAiOutputs.createdAt))
      .limit(1);

    if (!aiOutput) {
      return res.status(404).json({
        success: false,
        error: "No analysis results found for this assessment"
      });
    }

    // Get the assessment info
    const [assessment] = await db
      .select()
      .from(assessments)
      .where(eq(assessments.id, parseInt(assessmentId)));

    // Get the dimension scores from micro_assessment_results
    // First try to find result linked to this specific AI output
    let [dimensionResult] = await db
      .select()
      .from(microAssessmentResults)
      .where(eq(microAssessmentResults.aiOutputId, aiOutput.id))
      .limit(1);
    
    // Fallback: if no result linked to AI output, get the most recent for this config/user
    if (!dimensionResult) {
      [dimensionResult] = await db
        .select()
        .from(microAssessmentResults)
        .where(and(
          eq(microAssessmentResults.configId, config.id),
          eq(microAssessmentResults.userId, userId)
        ))
        .orderBy(desc(microAssessmentResults.createdAt))
        .limit(1);
    }

    // Get the assessment questions for displaying user responses
    // Transform questions to have consistent property names (some use 'text', frontend expects 'question')
    let assessmentQuestions: any[] = [];
    if (assessment?.questions && Array.isArray(assessment.questions)) {
      assessmentQuestions = (assessment.questions as any[]).map((q: any, index: number) => ({
        id: q.id ?? index,
        question: q.question || q.text || `Question ${index + 1}`,
        type: q.type || 'text',
        options: q.options || [],
      }));
    }

    res.json({
      success: true,
      data: {
        assessment,
        config,
        analysis: aiOutput,
        dimensionResult: dimensionResult ? {
          dimensionScores: dimensionResult.dimensionScores || [],
          overallScore: dimensionResult.overallScore ?? 0,
          completedAt: dimensionResult.completedAt,
          responseData: dimensionResult.responseData || [],
        } : null,
        questions: assessmentQuestions,
        generatedAt: aiOutput.createdAt
      }
    });

  } catch (error) {
    console.error("Error fetching micro assessment results:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch assessment results"
    });
  }
});

// ===========================================
// DIMENSION MANAGEMENT ROUTES (Admin)
// ===========================================

// GET /api/micro-assessment/dimensions - List all dimensions
router.get("/dimensions", requireAuth, async (req, res) => {
  try {
    const dimensions = await db
      .select()
      .from(microAssessmentDimensions)
      .where(eq(microAssessmentDimensions.isActive, true))
      .orderBy(microAssessmentDimensions.displayOrder);

    res.json({ success: true, data: dimensions });
  } catch (error) {
    console.error("Error fetching dimensions:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch dimensions"
    });
  }
});

// GET /api/micro-assessment/dimensions/:id - Get single dimension
router.get("/dimensions/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const [dimension] = await db
      .select()
      .from(microAssessmentDimensions)
      .where(eq(microAssessmentDimensions.id, parseInt(id)));

    if (!dimension) {
      return res.status(404).json({
        success: false,
        error: "Dimension not found"
      });
    }

    res.json({ success: true, data: dimension });
  } catch (error) {
    console.error("Error fetching dimension:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch dimension"
    });
  }
});

// POST /api/micro-assessment/dimensions - Create new dimension
router.post("/dimensions", requireAuth, async (req, res) => {
  try {
    const dimensionSchema = z.object({
      frameworkId: z.number().optional(),
      name: z.string().min(1, "Name is required"),
      description: z.string().optional(),
      shortCode: z.string().optional(),
      displayOrder: z.number().optional().default(0),
      minScore: z.number().optional().default(1),
      maxScore: z.number().optional().default(5),
      interpretationGuidelines: z.object({
        low: z.object({
          range: z.tuple([z.number(), z.number()]),
          description: z.string(),
          recommendations: z.array(z.string())
        }),
        medium: z.object({
          range: z.tuple([z.number(), z.number()]),
          description: z.string(),
          recommendations: z.array(z.string())
        }),
        high: z.object({
          range: z.tuple([z.number(), z.number()]),
          description: z.string(),
          recommendations: z.array(z.string())
        })
      }).optional(),
    });

    const validatedData = dimensionSchema.parse(req.body);

    const [newDimension] = await db
      .insert(microAssessmentDimensions)
      .values({
        frameworkId: validatedData.frameworkId || null,
        name: validatedData.name,
        description: validatedData.description || null,
        shortCode: validatedData.shortCode || null,
        displayOrder: validatedData.displayOrder,
        minScore: validatedData.minScore,
        maxScore: validatedData.maxScore,
        interpretationGuidelines: validatedData.interpretationGuidelines || null,
        isActive: true,
        createdAt: new Date(),
      })
      .returning();

    res.status(201).json({ success: true, data: newDimension });
  } catch (error) {
    console.error("Error creating dimension:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to create dimension"
    });
  }
});

// PUT /api/micro-assessment/dimensions/:id - Update dimension
router.put("/dimensions/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const updateSchema = z.object({
      frameworkId: z.number().optional(),
      name: z.string().min(1).optional(),
      description: z.string().optional(),
      shortCode: z.string().optional(),
      displayOrder: z.number().optional(),
      minScore: z.number().optional(),
      maxScore: z.number().optional(),
      interpretationGuidelines: z.object({
        low: z.object({
          range: z.tuple([z.number(), z.number()]),
          description: z.string(),
          recommendations: z.array(z.string())
        }),
        medium: z.object({
          range: z.tuple([z.number(), z.number()]),
          description: z.string(),
          recommendations: z.array(z.string())
        }),
        high: z.object({
          range: z.tuple([z.number(), z.number()]),
          description: z.string(),
          recommendations: z.array(z.string())
        })
      }).optional(),
      isActive: z.boolean().optional(),
    });

    const validatedData = updateSchema.parse(req.body);

    const [updatedDimension] = await db
      .update(microAssessmentDimensions)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(microAssessmentDimensions.id, parseInt(id)))
      .returning();

    if (!updatedDimension) {
      return res.status(404).json({
        success: false,
        error: "Dimension not found"
      });
    }

    res.json({ success: true, data: updatedDimension });
  } catch (error) {
    console.error("Error updating dimension:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to update dimension"
    });
  }
});

// DELETE /api/micro-assessment/dimensions/:id - Soft delete dimension
router.delete("/dimensions/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const [updatedDimension] = await db
      .update(microAssessmentDimensions)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(microAssessmentDimensions.id, parseInt(id)))
      .returning();

    if (!updatedDimension) {
      return res.status(404).json({
        success: false,
        error: "Dimension not found"
      });
    }

    res.json({ success: true, message: "Dimension deactivated successfully" });
  } catch (error) {
    console.error("Error deactivating dimension:", error);
    res.status(500).json({
      success: false,
      error: "Failed to deactivate dimension"
    });
  }
});

// ===========================================
// QUESTION-DIMENSION MAPPING ROUTES (Admin)
// ===========================================

// GET /api/micro-assessment/configs/:id/questions - Get question mappings for a config
router.get("/configs/:id/questions", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify config exists
    const [config] = await db
      .select()
      .from(microAssessmentConfigs)
      .where(eq(microAssessmentConfigs.id, parseInt(id)));

    if (!config) {
      return res.status(404).json({
        success: false,
        error: "Micro assessment config not found"
      });
    }

    // Get all question mappings for this config
    const questionMappings = await db
      .select()
      .from(microAssessmentQuestions)
      .where(eq(microAssessmentQuestions.configId, parseInt(id)))
      .orderBy(microAssessmentQuestions.questionIndex);

    // Get associated dimensions
    const dimensionIds = [...new Set(questionMappings.map(q => q.dimensionId).filter(Boolean))];
    let dimensions: any[] = [];
    if (dimensionIds.length > 0) {
      dimensions = await db
        .select()
        .from(microAssessmentDimensions)
        .where(inArray(microAssessmentDimensions.id, dimensionIds as number[]));
    }

    res.json({
      success: true,
      data: {
        config,
        questionMappings,
        dimensions,
      }
    });
  } catch (error) {
    console.error("Error fetching question mappings:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch question mappings"
    });
  }
});

// POST /api/micro-assessment/configs/:id/questions - Create/update question-dimension mappings
router.post("/configs/:id/questions", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify config exists
    const [config] = await db
      .select()
      .from(microAssessmentConfigs)
      .where(eq(microAssessmentConfigs.id, parseInt(id)));

    if (!config) {
      return res.status(404).json({
        success: false,
        error: "Micro assessment config not found"
      });
    }

    const mappingSchema = z.object({
      mappings: z.array(z.object({
        questionIndex: z.number(),
        dimensionId: z.number().optional().nullable(),
        weight: z.number().optional().default(1.0),
        isReverseCoded: z.boolean().optional().default(false),
        scenarioContext: z.string().optional(),
        responseOptions: z.object({
          type: z.enum(["likert", "multiple-choice", "ranking"]),
          options: z.array(z.object({
            value: z.number(),
            label: z.string(),
            description: z.string().optional()
          }))
        }).optional(),
      })),
      replaceExisting: z.boolean().optional().default(false),
    });

    const validatedData = mappingSchema.parse(req.body);

    // If replaceExisting is true, delete existing mappings for this config
    if (validatedData.replaceExisting) {
      await db
        .delete(microAssessmentQuestions)
        .where(eq(microAssessmentQuestions.configId, parseInt(id)));
    }

    const results: any[] = [];

    for (const mapping of validatedData.mappings) {
      // Check if mapping already exists for this question index
      const [existing] = await db
        .select()
        .from(microAssessmentQuestions)
        .where(and(
          eq(microAssessmentQuestions.configId, parseInt(id)),
          eq(microAssessmentQuestions.questionIndex, mapping.questionIndex)
        ));

      if (existing && !validatedData.replaceExisting) {
        // Update existing mapping
        const [updated] = await db
          .update(microAssessmentQuestions)
          .set({
            dimensionId: mapping.dimensionId ?? null,
            weight: mapping.weight,
            isReverseCoded: mapping.isReverseCoded,
            scenarioContext: mapping.scenarioContext ?? null,
            responseOptions: mapping.responseOptions ?? null,
            updatedAt: new Date(),
          })
          .where(eq(microAssessmentQuestions.id, existing.id))
          .returning();
        results.push(updated);
      } else if (!existing) {
        // Create new mapping
        const [created] = await db
          .insert(microAssessmentQuestions)
          .values({
            configId: parseInt(id),
            questionIndex: mapping.questionIndex,
            dimensionId: mapping.dimensionId ?? null,
            weight: mapping.weight,
            isReverseCoded: mapping.isReverseCoded,
            scenarioContext: mapping.scenarioContext ?? null,
            responseOptions: mapping.responseOptions ?? null,
            createdAt: new Date(),
          })
          .returning();
        results.push(created);
      }
    }

    res.status(201).json({
      success: true,
      data: results,
      message: `${results.length} question mappings created/updated`
    });
  } catch (error) {
    console.error("Error creating question mappings:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to create question mappings"
    });
  }
});

// DELETE /api/micro-assessment/configs/:id/questions/:questionIndex - Delete a specific question mapping
router.delete("/configs/:id/questions/:questionIndex", requireAuth, async (req, res) => {
  try {
    const { id, questionIndex } = req.params;

    const [deleted] = await db
      .delete(microAssessmentQuestions)
      .where(and(
        eq(microAssessmentQuestions.configId, parseInt(id)),
        eq(microAssessmentQuestions.questionIndex, parseInt(questionIndex))
      ))
      .returning();

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Question mapping not found"
      });
    }

    res.json({ success: true, message: "Question mapping deleted successfully" });
  } catch (error) {
    console.error("Error deleting question mapping:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete question mapping"
    });
  }
});

export { router as microAssessmentRouter };