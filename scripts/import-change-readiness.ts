import { db } from "../server/db";
import { psychologicalFrameworks, microAssessmentDimensions, assessments, microAssessmentConfigs, microAssessmentQuestions } from "../shared/schema";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function importChangeReadinessAssessment() {
  console.log("Starting Change-Readiness Assessment import...\n");
  
  const templatePath = path.resolve(__dirname, "../server/templates/change-readiness-template.json");
  const templateContent = fs.readFileSync(templatePath, "utf-8");
  const template = JSON.parse(templateContent);

  try {
    const result = await db.transaction(async (tx) => {
      console.log("Step 1: Creating psychological framework...");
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
      
      console.log(`Created framework: ${newFramework.name} (ID: ${newFramework.id})\n`);

      console.log("Step 2: Creating dimensions...");
      const dimensionMap = new Map<string, number>();
      const createdDimensions = [];
      
      for (const dim of template.dimensions) {
        const shortCode = dim.shortCode || dim.name;
        const [newDimension] = await tx
          .insert(microAssessmentDimensions)
          .values({
            frameworkId: newFramework.id,
            name: dim.name,
            shortCode: shortCode,
            description: dim.description || null,
            displayOrder: dim.displayOrder || 0,
            minScore: dim.minScore ?? 5,
            maxScore: dim.maxScore ?? 30,
            interpretationGuidelines: dim.interpretationGuidelines || null,
            isActive: true,
            createdAt: new Date(),
          })
          .returning();
        
        createdDimensions.push(newDimension);
        dimensionMap.set(shortCode, newDimension.id);
        console.log(`  - ${newDimension.name} (${shortCode}): ID ${newDimension.id}`);
      }
      console.log(`Created ${createdDimensions.length} dimensions\n`);

      console.log("Step 3: Creating assessment...");
      const [newAssessment] = await tx
        .insert(assessments)
        .values({
          title: template.assessment.title,
          description: template.assessment.description,
          type: "micro-assessment",
          createdBy: 1,
          status: "published",
          isTemplate: false,
          questions: template.questions.map((q: any, idx: number) => {
            let questionType = q.type || "likert";
            return {
              id: idx + 1,
              text: q.text,
              type: questionType,
              options: q.responseOptions?.options?.map((opt: any) => ({
                value: opt.value,
                label: opt.label,
              })) || [],
            };
          }),
          createdAt: new Date(),
        })
        .returning();
      
      console.log(`Created assessment: ${newAssessment.title} (ID: ${newAssessment.id})\n`);

      console.log("Step 4: Creating assessment config...");
      const [newConfig] = await tx
        .insert(microAssessmentConfigs)
        .values({
          assessmentId: newAssessment.id,
          frameworkId: newFramework.id,
          title: template.config.title || template.assessment.title,
          evaluationModel: {
            scoringMode: "likert_sum_with_reverse",
            ...(template.config.evaluationModel || {}),
          },
          autoAnalyze: template.config.autoAnalyze ?? true,
          analysisPromptTemplate: template.config.analysisPromptTemplate,
          createdAt: new Date(),
        })
        .returning();
      
      console.log(`Created config ID: ${newConfig.id}\n`);

      console.log("Step 5: Creating question mappings...");
      const createdQuestions = [];
      
      for (const q of template.questions) {
        const dimensionId = q.dimensionId ? dimensionMap.get(q.dimensionId) : null;
        
        const [newQuestion] = await tx
          .insert(microAssessmentQuestions)
          .values({
            configId: newConfig.id,
            questionIndex: q.questionIndex,
            dimensionId: dimensionId || null,
            weight: q.weight ?? 1.0,
            isReverseCoded: q.reverseScored ?? false,
            scenarioContext: q.scenarioContext || null,
            responseOptions: q.responseOptions || null,
            createdAt: new Date(),
          })
          .returning();
        
        createdQuestions.push(newQuestion);
      }
      console.log(`Created ${createdQuestions.length} questions\n`);

      return {
        framework: newFramework,
        dimensions: createdDimensions,
        assessment: newAssessment,
        config: newConfig,
        questionsCount: createdQuestions.length,
      };
    });

    console.log("=".repeat(60));
    console.log("IMPORT SUCCESSFUL!");
    console.log("=".repeat(60));
    console.log(`\nFramework ID: ${result.framework.id}`);
    console.log(`Framework: ${result.framework.name}`);
    console.log(`Assessment ID: ${result.assessment.id}`);
    console.log(`Assessment: ${result.assessment.title}`);
    console.log(`Dimensions: ${result.dimensions.length}`);
    console.log(`Questions: ${result.questionsCount}`);
    console.log("\nThe assessment is now ready to use!");
    
    process.exit(0);
  } catch (error) {
    console.error("\nERROR during import:", error);
    process.exit(1);
  }
}

importChangeReadinessAssessment();
