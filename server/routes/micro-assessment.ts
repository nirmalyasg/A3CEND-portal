import { Router } from "express";
import { db } from "../db";
import { 
  psychologicalFrameworks, 
  questionnaireTemplates, 
  microAssessmentConfigs,
  microAssessmentAiOutputs 
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { z } from "zod";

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

export { router as microAssessmentRouter };