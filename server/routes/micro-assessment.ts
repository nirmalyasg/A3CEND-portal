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
import { generateOpenAIAnalysis, createMicroAssessmentFormatter } from "../utils/openai";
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
// IMPORT FROM TEMPLATE ROUTES
// ===========================================

// POST /api/micro-assessment/import-template - Import a complete micro assessment from JSON template
router.post("/import-template", requireAuth, async (req, res) => {
  try {
    const templateSchema = z.object({
      framework: z.object({
        name: z.string().min(1),
        description: z.string().min(1),
        category: z.string().min(1),
        keyDimensions: z.array(z.string()),
        referenceSource: z.string().optional(),
        scoringGuidelines: z.any().optional(),
      }),
      dimensions: z.array(z.object({
        name: z.string().min(1),
        shortCode: z.string().optional(),
        description: z.string().optional(),
        displayOrder: z.number().optional(),
        minScore: z.number().optional(),
        maxScore: z.number().optional(),
        interpretationGuidelines: z.any().optional(),
      })).min(1, "At least one dimension is required"),
      assessment: z.object({
        title: z.string().min(1),
        description: z.string().min(1),
        type: z.string().optional(),
        timeEstimate: z.string().optional(),
        questionCount: z.number().optional(),
      }),
      config: z.object({
        title: z.string().min(1),
        evaluationModel: z.object({
          scoringMode: z.enum(["traditional", "style_preference", "dimension_mapping"]).optional(),
        }).optional(),
        autoAnalyze: z.boolean().optional(),
        analysisPromptTemplate: z.string().min(1),
      }),
      questions: z.array(z.object({
        questionIndex: z.number(),
        text: z.string().min(1),
        type: z.string().optional(),
        dimensionId: z.string().optional(),
        weight: z.number().optional(),
        isReverseCoded: z.boolean().optional(),
        scenarioContext: z.string().optional(),
        responseOptions: z.any(),
      })).min(1, "At least one question is required"),
    });

    const template = templateSchema.parse(req.body);
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: "User authentication required",
      });
    }

    // Build dimension shortCode set for validation
    const validDimensionCodes = new Set<string>();
    for (const dim of template.dimensions) {
      const code = dim.shortCode || dim.name;
      validDimensionCodes.add(code);
    }
    
    // Validate all dimension references in questions before import
    const invalidRefs: string[] = [];
    for (const q of template.questions) {
      if (q.dimensionId && !validDimensionCodes.has(q.dimensionId)) {
        invalidRefs.push(`Question ${q.questionIndex}: dimensionId "${q.dimensionId}"`);
      }
      if (q.responseOptions?.options && Array.isArray(q.responseOptions.options)) {
        for (const opt of q.responseOptions.options) {
          if (opt.dimensionId && !validDimensionCodes.has(opt.dimensionId)) {
            invalidRefs.push(`Question ${q.questionIndex} option "${opt.label}": dimensionId "${opt.dimensionId}"`);
          }
        }
      }
    }
    
    if (invalidRefs.length > 0) {
      return res.status(400).json({
        success: false,
        error: "Invalid dimension references found in questions",
        details: invalidRefs,
        validDimensionCodes: Array.from(validDimensionCodes),
      });
    }

    // Use transaction to ensure atomicity - all or nothing
    const result = await db.transaction(async (tx) => {
      // Step 1: Create the psychological framework
      const [newFramework] = await tx
        .insert(psychologicalFrameworks)
        .values({
          name: template.framework.name,
          description: template.framework.description,
          category: template.framework.category,
          keyDimensions: template.framework.keyDimensions,
          referenceSource: template.framework.referenceSource || null,
          scoringGuidelines: template.framework.scoringGuidelines || null,
          isActive: true,
          createdAt: new Date(),
        })
        .returning();
      
      console.log(`[ImportTemplate] Created framework: ${newFramework.name} (ID: ${newFramework.id})`);

      // Step 2: Create dimensions and build shortCode -> dimensionId map
      const dimensionMap = new Map<string, number>();
      const createdDimensions = [];
      
      for (const dim of template.dimensions) {
        const shortCode = dim.shortCode || dim.name;
        const [newDimension] = await tx
          .insert(microAssessmentDimensions)
          .values({
            frameworkId: newFramework.id,
            name: dim.name,
            shortCode: dim.shortCode || dim.name.substring(0, 5).toUpperCase(),
            description: dim.description || null,
            displayOrder: dim.displayOrder || 0,
            minScore: dim.minScore ?? 1,
            maxScore: dim.maxScore ?? 5,
            interpretationGuidelines: dim.interpretationGuidelines || null,
            isActive: true,
            createdAt: new Date(),
          })
          .returning();
        
        createdDimensions.push(newDimension);
        dimensionMap.set(shortCode, newDimension.id);
        console.log(`[ImportTemplate] Created dimension: ${newDimension.name} (ID: ${newDimension.id})`);
      }

      // Step 3: Create the assessment
      const [newAssessment] = await tx
        .insert(assessments)
        .values({
          title: template.assessment.title,
          description: template.assessment.description,
          type: "micro-assessment",
          createdBy: userId,
          status: "published",
          isTemplate: false,
          questions: template.questions.map((q, idx) => {
            let questionType = q.type || "multiple_choice";
            if (!q.type && q.responseOptions?.type === "likert_5") {
              questionType = "likert";
            } else if (!q.type && q.responseOptions?.type === "dimension_mapped") {
              questionType = "scenario";
            }
            return {
              id: idx,
              text: q.text,
              type: questionType,
              options: q.responseOptions?.options?.map((opt: any) => opt.label) || [],
              required: true,
            };
          }),
          settings: {
            timeEstimate: template.assessment.timeEstimate || "5-10 minutes",
            questionCount: template.questions.length,
          },
          createdAt: new Date(),
        })
        .returning();
      
      console.log(`[ImportTemplate] Created assessment: ${newAssessment.title} (ID: ${newAssessment.id})`);

      // Step 4: Create the micro assessment config
      const [newConfig] = await tx
        .insert(microAssessmentConfigs)
        .values({
          assessmentId: newAssessment.id,
          title: template.config.title,
          selectedFrameworks: [newFramework.id],
          analysisPromptTemplate: template.config.analysisPromptTemplate,
          autoAnalyze: template.config.autoAnalyze ?? true,
          evaluationModel: {
            scoringMode: template.config.evaluationModel?.scoringMode || "dimension_mapping",
            frameworkId: newFramework.id,
          },
          status: "active",
          createdAt: new Date(),
        })
        .returning();
      
      console.log(`[ImportTemplate] Created config: ${newConfig.title} (ID: ${newConfig.id})`);

      // Step 5: Create question mappings
      const createdQuestions = [];
      for (const q of template.questions) {
        const dimensionId = q.dimensionId ? dimensionMap.get(q.dimensionId) : null;
        
        // Process response options to map dimensionId shortCodes to actual IDs
        let processedOptions = q.responseOptions;
        if (q.responseOptions?.options && Array.isArray(q.responseOptions.options)) {
          processedOptions = {
            ...q.responseOptions,
            options: q.responseOptions.options.map((opt: any) => ({
              ...opt,
              dimensionId: opt.dimensionId ? dimensionMap.get(opt.dimensionId) : undefined,
            })),
          };
        }

        const [newQuestion] = await tx
          .insert(microAssessmentQuestions)
          .values({
            configId: newConfig.id,
            questionIndex: q.questionIndex,
            dimensionId: dimensionId || null,
            weight: q.weight ?? 1.0,
            isReverseCoded: q.isReverseCoded ?? false,
            scenarioContext: q.scenarioContext || null,
            responseOptions: processedOptions,
            createdAt: new Date(),
          })
          .returning();
        
        createdQuestions.push(newQuestion);
      }
      
      console.log(`[ImportTemplate] Created ${createdQuestions.length} question mappings`);

      return {
        framework: newFramework,
        dimensions: createdDimensions,
        assessment: newAssessment,
        config: newConfig,
        questions: createdQuestions,
      };
    });

    res.status(201).json({
      success: true,
      message: `Successfully imported micro assessment: ${template.assessment.title}`,
      data: {
        frameworkId: result.framework.id,
        assessmentId: result.assessment.id,
        configId: result.config.id,
        dimensionCount: result.dimensions.length,
        questionCount: result.questions.length,
      },
    });
  } catch (error) {
    console.error("Error importing template:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid template format",
        details: error.errors,
      });
    }
    res.status(500).json({
      success: false,
      error: "Failed to import template",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// GET /api/micro-assessment/available-templates - List available JSON templates
router.get("/available-templates", requireAuth, async (req, res) => {
  try {
    const fs = await import("fs").then(m => m.promises);
    const path = await import("path");
    
    const templatesDir = path.join(process.cwd(), "server", "templates");
    const files = await fs.readdir(templatesDir);
    
    const templates = [];
    for (const file of files) {
      if (file.endsWith(".json") && file !== "micro-assessment-template.json") {
        try {
          const content = await fs.readFile(path.join(templatesDir, file), "utf-8");
          const template = JSON.parse(content);
          templates.push({
            filename: file,
            name: template.framework?.name || template.assessment?.title || file,
            description: template.framework?.description || "",
            category: template.framework?.category || "unknown",
            dimensionCount: template.dimensions?.length || 0,
            questionCount: template.questions?.length || 0,
          });
        } catch (parseError) {
          console.error(`Error parsing template ${file}:`, parseError);
        }
      }
    }
    
    res.json({ success: true, data: templates });
  } catch (error) {
    console.error("Error listing templates:", error);
    res.status(500).json({
      success: false,
      error: "Failed to list available templates",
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
      assessmentId: z.coerce.number(),
      responses: z.array(z.object({
        questionId: z.coerce.number(),
        questionIndex: z.preprocess(
          (val) => val === undefined || val === null || val === '' ? undefined : Number(val),
          z.number().optional()
        ),
        response: z.string(),
        rating: z.preprocess(
          (val) => {
            if (val === undefined || val === null || val === '') return undefined;
            const num = Number(val);
            return isNaN(num) ? undefined : num;
          },
          z.number().optional()
        ),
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

        // Get user's display name for personalized analysis
        const [currentUser] = await db
          .select({ displayName: users.displayName, username: users.username })
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);
        
        const userName = currentUser?.displayName || currentUser?.username || 'the participant';

        // Prepare analysis data - now includes dimension scores for better AI insights
        const analysisData = {
          assessmentTitle: assessment.title,
          userName: userName,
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
        const rawAnalysisResult = await generateOpenAIAnalysis(
          config.analysisPromptTemplate,
          analysisData
        );

        // Post-process the analysis to replace any remaining placeholders with actual dimension names
        // Use stateful formatter to ensure different dimensions are used for different items
        const dimensionScoresForFormatting = scoringResult?.dimensionScores || [];
        const formatter = createMicroAssessmentFormatter(dimensionScoresForFormatting, userName);
        let analysisResult: any = rawAnalysisResult;
        
        if (typeof rawAnalysisResult === 'string') {
          // Format string-based analysis
          analysisResult = formatter(rawAnalysisResult);
        } else if (typeof rawAnalysisResult === 'object' && rawAnalysisResult) {
          // Format each text field in object-based analysis with context hints
          analysisResult = { ...rawAnalysisResult };
          
          if (analysisResult.summary) {
            analysisResult.summary = formatter(String(analysisResult.summary), 'general');
          }
          
          if (Array.isArray(analysisResult.strengths)) {
            // Use 'strength' context to ensure high-scoring dimensions are used
            analysisResult.strengths = analysisResult.strengths.map((item: any) => {
              if (typeof item === 'string') {
                return formatter(item, 'strength');
              } else if (typeof item === 'object' && item !== null) {
                // Handle object format: format text fields, preserve structure
                const formatted = { ...item };
                if (formatted.text) formatted.text = formatter(String(formatted.text), 'strength');
                if (formatted.description) formatted.description = formatter(String(formatted.description), 'strength');
                if (formatted.title) formatted.title = formatter(String(formatted.title), 'strength');
                return formatted;
              }
              return item;
            });
          }
          
          if (Array.isArray(analysisResult.growthAreas)) {
            // Use 'development' context to ensure low-scoring dimensions are used
            analysisResult.growthAreas = analysisResult.growthAreas.map((item: any) => {
              if (typeof item === 'string') {
                return formatter(item, 'development');
              } else if (typeof item === 'object' && item !== null) {
                const formatted = { ...item };
                if (formatted.text) formatted.text = formatter(String(formatted.text), 'development');
                if (formatted.description) formatted.description = formatter(String(formatted.description), 'development');
                if (formatted.title) formatted.title = formatter(String(formatted.title), 'development');
                return formatted;
              }
              return item;
            });
          }
          
          if (Array.isArray(analysisResult.recommendations)) {
            analysisResult.recommendations = analysisResult.recommendations.map((item: any) => {
              if (typeof item === 'string') {
                return formatter(item, 'general');
              } else if (typeof item === 'object' && item !== null) {
                const formatted = { ...item };
                if (formatted.text) formatted.text = formatter(String(formatted.text), 'general');
                if (formatted.description) formatted.description = formatter(String(formatted.description), 'general');
                return formatted;
              }
              return item;
            });
          }
          
          if (analysisResult.overallProfile) {
            analysisResult.overallProfile = formatter(String(analysisResult.overallProfile), 'general');
          }
        }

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

        // Update assignment status to completed
        await db
          .update(assessmentAssignments)
          .set({ status: "completed", completedAt: new Date() })
          .where(eq(assessmentAssignments.id, assignment.id));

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
        
        // Update assignment status to completed even if AI failed
        await db
          .update(assessmentAssignments)
          .set({ status: "completed", completedAt: new Date() })
          .where(eq(assessmentAssignments.id, assignment.id));
        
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
      // No auto-analysis - still update assignment status to completed
      const [assignment] = await db
        .select()
        .from(assessmentAssignments)
        .where(and(
          eq(assessmentAssignments.assessmentId, validatedData.assessmentId),
          eq(assessmentAssignments.assignedToUserId, userId)
        ))
        .orderBy(desc(assessmentAssignments.createdAt))
        .limit(1);

      if (assignment) {
        await db
          .update(assessmentAssignments)
          .set({ status: "completed", completedAt: new Date() })
          .where(eq(assessmentAssignments.id, assignment.id));
      }
      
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

    // Post-process analysis to replace any remaining placeholders with actual dimension names
    // This handles legacy data that was saved before server-side formatting was implemented
    let formattedAnalysis = { ...aiOutput };
    const dimensionScoresData = (dimensionResult?.dimensionScores || []) as Array<{
      dimensionName: string;
      normalizedScore: number;
      interpretation: string;
    }>;
    
    // Check if analysis contains placeholder tokens that need formatting
    const hasPlaceholders = (text: any): boolean => {
      if (typeof text === 'string') {
        return /\[Trait Name\]/i.test(text) || /\{\{userName\}\}/i.test(text) || /\{userName\}/i.test(text);
      }
      return false;
    };
    
    const analysisNeedsFormatting = 
      hasPlaceholders(formattedAnalysis.insightsSummary) ||
      (Array.isArray(formattedAnalysis.strengths) && formattedAnalysis.strengths.some(hasPlaceholders)) ||
      (Array.isArray(formattedAnalysis.growthAreas) && formattedAnalysis.growthAreas.some(hasPlaceholders)) ||
      (Array.isArray(formattedAnalysis.recommendations) && formattedAnalysis.recommendations.some(hasPlaceholders)) ||
      (typeof formattedAnalysis.analysisResult === 'string' && hasPlaceholders(formattedAnalysis.analysisResult)) ||
      (typeof formattedAnalysis.analysisResult === 'object' && formattedAnalysis.analysisResult && (
        hasPlaceholders(formattedAnalysis.analysisResult.summary) ||
        (Array.isArray(formattedAnalysis.analysisResult.strengths) && formattedAnalysis.analysisResult.strengths.some(hasPlaceholders)) ||
        (Array.isArray(formattedAnalysis.analysisResult.growthAreas) && formattedAnalysis.analysisResult.growthAreas.some(hasPlaceholders))
      ));
    
    if (analysisNeedsFormatting && dimensionScoresData.length > 0) {
      // Get user name for formatting
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      const userName = user?.firstName || user?.fullName || user?.email?.split('@')[0] || 'the participant';
      
      // Create stateful formatter for consistent dimension cycling
      const formatter = createMicroAssessmentFormatter(dimensionScoresData, userName);
      
      // Format top-level fields
      if (hasPlaceholders(formattedAnalysis.insightsSummary)) {
        formattedAnalysis.insightsSummary = formatter(formattedAnalysis.insightsSummary as string, 'general');
      }
      
      if (Array.isArray(formattedAnalysis.strengths)) {
        formattedAnalysis.strengths = formattedAnalysis.strengths.map((item: any) => {
          if (typeof item === 'string' && hasPlaceholders(item)) {
            return formatter(item, 'strength');
          }
          return item;
        });
      }
      
      if (Array.isArray(formattedAnalysis.growthAreas)) {
        formattedAnalysis.growthAreas = formattedAnalysis.growthAreas.map((item: any) => {
          if (typeof item === 'string' && hasPlaceholders(item)) {
            return formatter(item, 'development');
          }
          return item;
        });
      }
      
      if (Array.isArray(formattedAnalysis.recommendations)) {
        formattedAnalysis.recommendations = formattedAnalysis.recommendations.map((item: any) => {
          if (typeof item === 'string' && hasPlaceholders(item)) {
            return formatter(item, 'general');
          }
          return item;
        });
      }
      
      // Format string-based analysisResult (full markdown text)
      if (typeof formattedAnalysis.analysisResult === 'string' && hasPlaceholders(formattedAnalysis.analysisResult)) {
        // For markdown strings, we need to process the entire text with context-aware formatting
        let formattedText = formattedAnalysis.analysisResult as string;
        
        // Replace username placeholders
        formattedText = formattedText.replace(/\{\{userName\}\}/gi, userName);
        formattedText = formattedText.replace(/\{userName\}/gi, userName);
        
        // Prepare dimension lists for context-aware replacement using RELATIVE rankings
        // Sort by score and split: top half for strengths, bottom half for development areas
        const sortedByScoreDesc = [...dimensionScoresData].sort((a, b) => b.normalizedScore - a.normalizedScore);
        const sortedByScoreAsc = [...dimensionScoresData].sort((a, b) => a.normalizedScore - b.normalizedScore);
        
        // Use top 3 dimensions for strengths (or half if fewer)
        const strengthCount = Math.max(3, Math.ceil(sortedByScoreDesc.length / 2));
        const highDims = sortedByScoreDesc.slice(0, strengthCount);
        
        // Use bottom 3 dimensions for development areas (or half if fewer)
        const developmentCount = Math.max(3, Math.ceil(sortedByScoreAsc.length / 2));
        const lowDims = sortedByScoreAsc.slice(0, developmentCount);
        
        // Track indices to cycle through dimensions without repetition
        let strengthIdx = 0;
        let developmentIdx = 0;
        let generalIdx = 0;
        let currentSection = 'general'; // Track which section we're in
        
        // Process line-by-line for [Trait Name] with context awareness
        const lines = formattedText.split('\n');
        const processedLines = lines.map(line => {
          // Detect section headers to determine context
          if (/##\s*key strength/i.test(line)) {
            currentSection = 'strength';
          } else if (/##\s*development/i.test(line) || /##\s*growth/i.test(line)) {
            currentSection = 'development';
          } else if (/##\s*recommendation/i.test(line) || /##\s*overall/i.test(line)) {
            currentSection = 'general';
          }
          
          // Replace [Trait Name] with appropriate dimension based on context
          return line.replace(/\*?\*?\[Trait Name\]\*?\*?:?/gi, () => {
            let dimensionName = 'This dimension';
            
            if (currentSection === 'strength' && highDims.length > 0) {
              dimensionName = highDims[strengthIdx % highDims.length]?.dimensionName || dimensionName;
              strengthIdx++;
            } else if (currentSection === 'development' && lowDims.length > 0) {
              dimensionName = lowDims[developmentIdx % lowDims.length]?.dimensionName || dimensionName;
              developmentIdx++;
            } else if (dimensionScoresData.length > 0) {
              dimensionName = dimensionScoresData[generalIdx % dimensionScoresData.length]?.dimensionName || dimensionName;
              generalIdx++;
            }
            
            return `**${dimensionName}**:`;
          });
        });
        
        formattedText = processedLines.join('\n');
        
        // Replace [trait-specific behavior] with generic text
        formattedText = formattedText.replace(/\[trait-specific behavior\]/gi, 'performance in this area');
        
        formattedAnalysis.analysisResult = formattedText;
      }
      
      // Format nested object analysisResult if present
      if (typeof formattedAnalysis.analysisResult === 'object' && formattedAnalysis.analysisResult) {
        const ar = { ...formattedAnalysis.analysisResult };
        
        if (hasPlaceholders(ar.summary)) {
          ar.summary = formatter(String(ar.summary), 'general');
        }
        
        if (Array.isArray(ar.strengths)) {
          ar.strengths = ar.strengths.map((item: any) => {
            if (typeof item === 'string' && hasPlaceholders(item)) {
              return formatter(item, 'strength');
            }
            return item;
          });
        }
        
        if (Array.isArray(ar.growthAreas)) {
          ar.growthAreas = ar.growthAreas.map((item: any) => {
            if (typeof item === 'string' && hasPlaceholders(item)) {
              return formatter(item, 'development');
            }
            return item;
          });
        }
        
        if (Array.isArray(ar.recommendations)) {
          ar.recommendations = ar.recommendations.map((item: any) => {
            if (typeof item === 'string' && hasPlaceholders(item)) {
              return formatter(item, 'general');
            }
            return item;
          });
        }
        
        formattedAnalysis.analysisResult = ar;
      }
    }

    res.json({
      success: true,
      data: {
        assessment,
        config,
        analysis: formattedAnalysis,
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