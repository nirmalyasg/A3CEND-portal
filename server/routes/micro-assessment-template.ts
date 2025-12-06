import { Router } from "express";
import * as XLSX from "xlsx";
import { db } from "../db";
import { 
  psychologicalFrameworks, 
  questionnaireTemplates, 
  microAssessmentConfigs,
  assessments
} from "@shared/schema";
import { requireAuth } from "../middleware/auth";
import { z } from "zod";

const router = Router();

// Template sheet structure
const TEMPLATE_SHEETS = {
  ASSESSMENT_INFO: "Assessment Info",
  DIMENSIONS: "Dimensions",
  QUESTIONS: "Questions",
  SCORING_LOGIC: "Scoring Logic",
  PROFILE_ARCHETYPES: "Profile Archetypes",
  AI_PROMPT: "AI Prompt Template"
};

// GET /api/micro-assessment-template/download - Generate blank template
router.get("/download", requireAuth, async (req, res) => {
  try {
    const workbook = XLSX.utils.book_new();

    // Sheet 1: Assessment Info
    const assessmentInfoData = [
      ["Field", "Value", "Description"],
      ["Title", "", "Name of the self-assessment (e.g., Resilience & Adaptability Profile)"],
      ["Description", "", "Brief description of what this assessment measures"],
      ["Framework Name", "", "Name of the psychological framework (e.g., PsyCap, Big Five)"],
      ["Category", "", "Category: leadership, wellness, communication, emotional-intelligence, etc."],
      ["Reference Source", "", "Academic or reference source (optional)"],
    ];
    const wsInfo = XLSX.utils.aoa_to_sheet(assessmentInfoData);
    wsInfo["!cols"] = [{ wch: 20 }, { wch: 50 }, { wch: 60 }];
    XLSX.utils.book_append_sheet(workbook, wsInfo, TEMPLATE_SHEETS.ASSESSMENT_INFO);

    // Sheet 2: Dimensions
    const dimensionsData = [
      ["Dimension ID", "Name", "Description", "Weight (0-1)", "Instructions"],
      ["D1", "Example: Hope", "Goal-directed energy and pathways thinking", "0.25", "Weight should sum to 1.0 across all dimensions"],
      ["D2", "Example: Efficacy", "Confidence in one's ability to take on challenges", "0.25", ""],
      ["D3", "Example: Resilience", "Ability to bounce back from adversity", "0.25", ""],
      ["D4", "Example: Optimism", "Positive attribution about future success", "0.25", ""],
    ];
    const wsDimensions = XLSX.utils.aoa_to_sheet(dimensionsData);
    wsDimensions["!cols"] = [{ wch: 15 }, { wch: 25 }, { wch: 50 }, { wch: 15 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(workbook, wsDimensions, TEMPLATE_SHEETS.DIMENSIONS);

    // Sheet 3: Questions
    const questionsData = [
      ["Q#", "Question Text", "Type", "Dimension ID", "Options (for scenario/choice)", "Reverse Scored", "Instructions"],
      ["1", "I approach goals with determination", "likert_5", "D1", "", "No", "Types: likert_5, likert_7, scenario, multiple_choice, open_ended"],
      ["2", "When I face setbacks, I find new paths forward", "likert_5", "D1", "", "No", "Reverse Scored: Yes if lower score = better"],
      ["3", "I feel confident handling unexpected challenges", "likert_5", "D2", "", "No", ""],
      ["4", "Difficult tasks make me want to give up", "likert_5", "D2", "", "Yes", "This is reverse scored example"],
      ["5", "I recover quickly from difficult situations", "likert_5", "D3", "", "No", ""],
      ["6", "When something goes wrong, I see it as a learning opportunity", "scenario", "D4", "A=I dwell on the mistake, B=I try to learn from it, C=I move on without reflection", "No", "For scenarios, list options with scores"],
    ];
    const wsQuestions = XLSX.utils.aoa_to_sheet(questionsData);
    wsQuestions["!cols"] = [{ wch: 5 }, { wch: 50 }, { wch: 15 }, { wch: 15 }, { wch: 60 }, { wch: 15 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(workbook, wsQuestions, TEMPLATE_SHEETS.QUESTIONS);

    // Sheet 4: Scoring Logic
    const scoringData = [
      ["Dimension ID", "Score Min", "Score Max", "Level", "Interpretation", "Instructions"],
      ["D1", "1", "2", "Low", "Needs development in goal-setting and pathway thinking", "Define score ranges and their meanings"],
      ["D1", "2.1", "3.5", "Moderate", "Has basic goal-directed energy but room for growth", ""],
      ["D1", "3.6", "5", "High", "Strong hope and goal orientation", ""],
      ["D2", "1", "2", "Low", "Limited confidence in facing challenges", ""],
      ["D2", "2.1", "3.5", "Moderate", "Developing self-efficacy", ""],
      ["D2", "3.6", "5", "High", "Strong confidence in abilities", ""],
    ];
    const wsScoring = XLSX.utils.aoa_to_sheet(scoringData);
    wsScoring["!cols"] = [{ wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 60 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(workbook, wsScoring, TEMPLATE_SHEETS.SCORING_LOGIC);

    // Sheet 5: Profile Archetypes
    const profilesData = [
      ["Profile Name", "Condition", "Description", "Icon (optional)", "Instructions"],
      ["Resilient Leader", "D3 >= 4 AND D2 >= 4", "Strong in bouncing back and confidence. Natural leader in adversity.", "shield", "Use dimension IDs in conditions with >=, <=, >, <, AND, OR"],
      ["Growth Seeker", "AVG < 3", "Room for development across multiple dimensions. Open to learning.", "sprout", "AVG = average of all dimensions"],
      ["Balanced Achiever", "ALL >= 3", "Well-rounded psychological capital across all dimensions.", "star", "ALL = all dimensions meet condition"],
      ["Optimistic Innovator", "D4 >= 4 AND D1 >= 4", "Combines positive outlook with strong goal orientation.", "lightbulb", ""],
    ];
    const wsProfiles = XLSX.utils.aoa_to_sheet(profilesData);
    wsProfiles["!cols"] = [{ wch: 20 }, { wch: 30 }, { wch: 60 }, { wch: 15 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(workbook, wsProfiles, TEMPLATE_SHEETS.PROFILE_ARCHETYPES);

    // Sheet 6: AI Prompt Template
    const promptData = [
      ["Field", "Content", "Instructions"],
      ["System Context", "You are an expert psychological assessment analyst specializing in {framework_name}. Analyze the respondent's answers using the provided scoring logic and dimensions.", "Use {framework_name}, {dimensions}, {scoring_logic} as placeholders"],
      ["Analysis Instructions", "Based on the responses provided, calculate dimension scores and determine the respondent's profile archetype. Provide actionable insights and development recommendations.", ""],
      ["Output Format Instructions", "Return your analysis as a JSON object with the following structure: { dimensionScores: { [dimensionId]: { score: number, level: string, interpretation: string } }, profileArchetype: { name: string, description: string }, insights: string[], strengths: string[], growthAreas: string[], recommendations: string[] }", "This ensures structured output for visualization"],
      ["Focus Areas (optional)", "", "Any specific areas to emphasize in analysis"],
    ];
    const wsPrompt = XLSX.utils.aoa_to_sheet(promptData);
    wsPrompt["!cols"] = [{ wch: 25 }, { wch: 100 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(workbook, wsPrompt, TEMPLATE_SHEETS.AI_PROMPT);

    // Generate buffer
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    res.setHeader("Content-Disposition", "attachment; filename=micro_assessment_template.xlsx");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (error) {
    console.error("Error generating template:", error);
    res.status(500).json({ success: false, error: "Failed to generate template" });
  }
});

// POST /api/micro-assessment-template/parse - Parse uploaded template (preview only)
router.post("/parse", requireAuth, async (req, res) => {
  try {
    console.log("[Template Parse] Starting template parse...");
    if (!req.body || !req.body.fileData) {
      console.log("[Template Parse] No file data provided");
      return res.status(400).json({ success: false, error: "No file data provided" });
    }

    console.log("[Template Parse] File data length:", req.body.fileData.length);
    const buffer = Buffer.from(req.body.fileData, "base64");
    console.log("[Template Parse] Buffer size:", buffer.length);
    const workbook = XLSX.read(buffer, { type: "buffer" });
    console.log("[Template Parse] Sheet names:", workbook.SheetNames);

    // Parse Assessment Info
    const infoSheet = workbook.Sheets[TEMPLATE_SHEETS.ASSESSMENT_INFO];
    if (!infoSheet) {
      return res.status(400).json({ success: false, error: "Assessment Info sheet not found" });
    }
    const infoData = XLSX.utils.sheet_to_json(infoSheet, { header: 1 }) as any[][];
    
    const assessmentInfo = {
      title: infoData[1]?.[1] || "",
      description: infoData[2]?.[1] || "",
      frameworkName: infoData[3]?.[1] || "",
      category: infoData[4]?.[1] || "",
      referenceSource: infoData[5]?.[1] || "",
    };

    // Parse Dimensions
    const dimSheet = workbook.Sheets[TEMPLATE_SHEETS.DIMENSIONS];
    const dimData = dimSheet ? XLSX.utils.sheet_to_json(dimSheet, { header: 1 }) as any[][] : [];
    const dimensions = dimData.slice(1).filter(row => row[0] && row[1]).map(row => ({
      id: String(row[0]),
      name: String(row[1]),
      description: String(row[2] || ""),
      weight: parseFloat(row[3]) || 0.25,
    }));

    // Parse Questions
    const qSheet = workbook.Sheets[TEMPLATE_SHEETS.QUESTIONS];
    const qData = qSheet ? XLSX.utils.sheet_to_json(qSheet, { header: 1 }) as any[][] : [];
    const questions = qData.slice(1).filter(row => row[0] && row[1]).map(row => ({
      id: parseInt(row[0]) || 0,
      question: String(row[1]),
      type: String(row[2] || "likert_5"),
      dimensionId: String(row[3] || ""),
      options: row[4] ? String(row[4]).split(",").map(o => o.trim()) : undefined,
      reverseScored: String(row[5]).toLowerCase() === "yes",
    }));

    // Parse Scoring Logic
    const scoreSheet = workbook.Sheets[TEMPLATE_SHEETS.SCORING_LOGIC];
    const scoreData = scoreSheet ? XLSX.utils.sheet_to_json(scoreSheet, { header: 1 }) as any[][] : [];
    const scoringLogic = scoreData.slice(1).filter(row => row[0] && row[1] !== undefined).map(row => ({
      dimensionId: String(row[0]),
      scoreRange: { min: parseFloat(row[1]) || 0, max: parseFloat(row[2]) || 5 },
      level: String(row[3] || ""),
      interpretation: String(row[4] || ""),
    }));

    // Parse Profile Archetypes
    const profileSheet = workbook.Sheets[TEMPLATE_SHEETS.PROFILE_ARCHETYPES];
    const profileData = profileSheet ? XLSX.utils.sheet_to_json(profileSheet, { header: 1 }) as any[][] : [];
    const profileArchetypes = profileData.slice(1).filter(row => row[0] && row[1]).map(row => ({
      name: String(row[0]),
      condition: String(row[1]),
      description: String(row[2] || ""),
      icon: row[3] ? String(row[3]) : undefined,
    }));

    // Parse AI Prompt Template
    const promptSheet = workbook.Sheets[TEMPLATE_SHEETS.AI_PROMPT];
    const promptData = promptSheet ? XLSX.utils.sheet_to_json(promptSheet, { header: 1 }) as any[][] : [];
    const aiPrompt = {
      systemContext: promptData[1]?.[1] || "",
      analysisInstructions: promptData[2]?.[1] || "",
      outputFormatInstructions: promptData[3]?.[1] || "",
      focusAreas: promptData[4]?.[1] || "",
    };

    // Build the combined AI prompt template
    const aiPromptTemplate = `${aiPrompt.systemContext}

${aiPrompt.analysisInstructions}

${aiPrompt.outputFormatInstructions}

${aiPrompt.focusAreas ? `Focus Areas: ${aiPrompt.focusAreas}` : ""}`.trim();

    res.json({
      success: true,
      data: {
        assessmentInfo,
        dimensions,
        questions,
        scoringLogic,
        profileArchetypes,
        aiPromptTemplate,
        validation: {
          hasTitle: !!assessmentInfo.title,
          hasFramework: !!assessmentInfo.frameworkName,
          dimensionCount: dimensions.length,
          questionCount: questions.length,
          scoringRulesCount: scoringLogic.length,
          profileCount: profileArchetypes.length,
          hasAiPrompt: !!aiPromptTemplate,
        }
      }
    });
  } catch (error) {
    console.error("Error parsing template:", error);
    res.status(500).json({ success: false, error: "Failed to parse template" });
  }
});

// POST /api/micro-assessment-template/create - Create assessment from parsed template
router.post("/create", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    
    const createSchema = z.object({
      assessmentInfo: z.object({
        title: z.string().min(1, "Title is required"),
        description: z.string().min(1, "Description is required"),
        frameworkName: z.string().min(1, "Framework name is required"),
        category: z.string().min(1, "Category is required"),
        referenceSource: z.string().optional(),
      }),
      dimensions: z.array(z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        weight: z.number(),
      })),
      questions: z.array(z.object({
        id: z.number(),
        question: z.string(),
        type: z.string(),
        dimensionId: z.string(),
        options: z.array(z.string()).optional(),
        reverseScored: z.boolean().optional(),
      })),
      scoringLogic: z.array(z.object({
        dimensionId: z.string(),
        scoreRange: z.object({ min: z.number(), max: z.number() }),
        level: z.string(),
        interpretation: z.string(),
      })),
      profileArchetypes: z.array(z.object({
        name: z.string(),
        condition: z.string(),
        description: z.string(),
        icon: z.string().optional(),
      })),
      aiPromptTemplate: z.string(),
    });

    const validatedData = createSchema.parse(req.body);

    // 1. Create Psychological Framework
    const [framework] = await db
      .insert(psychologicalFrameworks)
      .values({
        name: validatedData.assessmentInfo.frameworkName,
        description: validatedData.assessmentInfo.description,
        category: validatedData.assessmentInfo.category,
        keyDimensions: validatedData.dimensions.map(d => d.name),
        dimensions: validatedData.dimensions,
        scoringLogic: validatedData.scoringLogic,
        profileArchetypes: validatedData.profileArchetypes,
        evaluationCriteria: {
          questionType: "likert_5",
          scaleMin: 1,
          scaleMax: 5,
        },
        aiPromptTemplate: validatedData.aiPromptTemplate,
        referenceSource: validatedData.assessmentInfo.referenceSource || null,
        isActive: true,
        createdAt: new Date(),
      })
      .returning();

    // 2. Create Questionnaire Template
    const [template] = await db
      .insert(questionnaireTemplates)
      .values({
        name: `${validatedData.assessmentInfo.title} - Questions`,
        description: `Questions for ${validatedData.assessmentInfo.title}`,
        category: validatedData.assessmentInfo.category,
        questionStructure: {
          questionTypes: [...new Set(validatedData.questions.map(q => q.type))],
          scaleOptions: ["1", "2", "3", "4", "5"],
          categories: validatedData.dimensions.map(d => d.name),
        },
        defaultFrameworks: [framework.id],
        sampleQuestions: validatedData.questions.map(q => ({
          id: q.id,
          question: q.question,
          type: q.type,
          options: q.options,
          category: validatedData.dimensions.find(d => d.id === q.dimensionId)?.name,
          dimensionId: q.dimensionId,
          reverseScored: q.reverseScored,
        })),
        isSystemTemplate: false,
        createdByUserId: userId,
        isActive: true,
        createdAt: new Date(),
      })
      .returning();

    // 3. Create Assessment
    const [assessment] = await db
      .insert(assessments)
      .values({
        title: validatedData.assessmentInfo.title,
        description: validatedData.assessmentInfo.description,
        type: "micro-assessment",
        skillIds: [],
        duration: validatedData.questions.length * 2, // Estimate 2 minutes per question
        questions: validatedData.questions.map(q => ({
          id: q.id,
          question: q.question,
          type: q.type === "likert_5" ? "likert-scale" : 
                q.type === "likert_7" ? "likert-scale" : 
                q.type === "scenario" ? "multiple-choice" : 
                q.type === "open_ended" ? "open-ended" : "multiple-choice",
          options: q.options || (q.type.includes("likert") ? ["1", "2", "3", "4", "5"] : undefined),
          points: 1,
          category: validatedData.dimensions.find(d => d.id === q.dimensionId)?.name,
        })),
        isActive: true,
        assessmentVariant: "micro",
        createdAt: new Date(),
      })
      .returning();

    // 4. Create Micro Assessment Config
    const [config] = await db
      .insert(microAssessmentConfigs)
      .values({
        assessmentId: assessment.id,
        title: validatedData.assessmentInfo.title,
        selectedFrameworks: [framework.id],
        promptVariables: {
          focusArea: validatedData.assessmentInfo.category,
          context: "self-assessment",
          analysisDepth: "comprehensive",
        },
        analysisPromptTemplate: validatedData.aiPromptTemplate,
        expectedOutputSchema: {
          required: ["dimensionScores", "profileArchetype", "insights"],
          properties: {
            dimensionScores: { type: "object" },
            profileArchetype: { type: "object" },
            insights: { type: "array" },
            strengths: { type: "array" },
            growthAreas: { type: "array" },
            recommendations: { type: "array" },
          },
        },
        autoAnalyze: true,
        status: "active",
        createdAt: new Date(),
      })
      .returning();

    res.status(201).json({
      success: true,
      data: {
        framework,
        template,
        assessment,
        config,
        message: "Self-assessment created successfully from template",
      }
    });
  } catch (error) {
    console.error("Error creating from template:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid template data",
        details: error.errors
      });
    }
    res.status(500).json({ success: false, error: "Failed to create assessment from template" });
  }
});

export default router;
