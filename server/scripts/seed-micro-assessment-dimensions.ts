import { db } from "../db";
import { 
  microAssessmentDimensions, 
  microAssessmentQuestions,
  microAssessmentConfigs,
  psychologicalFrameworks,
  assessments
} from "@shared/schema";
import { eq } from "drizzle-orm";

interface FrameworkDimension {
  id: string;
  name: string;
  weight: number;
  description: string;
}

interface ScoringGuidelines {
  dimensions?: FrameworkDimension[];
  profiles?: Array<{
    name: string;
    condition: string;
    description: string;
  }>;
}

async function seedMicroAssessmentDimensions() {
  console.log("Starting micro assessment dimensions seed...");

  const configs = await db.select().from(microAssessmentConfigs);
  
  for (const config of configs) {
    console.log(`\nProcessing config: ${config.title} (ID: ${config.id})`);

    if (!config.selectedFrameworks || config.selectedFrameworks.length === 0) {
      console.log("  No frameworks selected, skipping...");
      continue;
    }

    const frameworks = await db
      .select()
      .from(psychologicalFrameworks)
      .where(eq(psychologicalFrameworks.id, config.selectedFrameworks[0]));

    if (frameworks.length === 0) {
      console.log("  Framework not found, skipping...");
      continue;
    }

    const framework = frameworks[0];
    const scoringGuidelines = framework.scoringGuidelines as ScoringGuidelines | null;
    
    if (!scoringGuidelines?.dimensions) {
      console.log("  No dimensions in scoring guidelines, skipping...");
      continue;
    }

    const [assessment] = await db
      .select()
      .from(assessments)
      .where(eq(assessments.id, config.assessmentId));

    if (!assessment) {
      console.log("  Assessment not found, skipping...");
      continue;
    }

    const questions = assessment.questions as Array<{
      id: number;
      question: string;
      type: string;
      options: string[];
      styleMapping: Record<string, string>;
    }> | null;

    if (!questions) {
      console.log("  No questions in assessment, skipping...");
      continue;
    }

    const dimensionIdMap: Record<string, number> = {};
    
    for (let i = 0; i < scoringGuidelines.dimensions.length; i++) {
      const dim = scoringGuidelines.dimensions[i];
      
      const existing = await db
        .select()
        .from(microAssessmentDimensions)
        .where(eq(microAssessmentDimensions.shortCode, dim.id));

      if (existing.length > 0) {
        console.log(`  Dimension ${dim.name} already exists (ID: ${existing[0].id})`);
        dimensionIdMap[dim.name] = existing[0].id;
        const shortName = dim.name.replace(/ Style$/, "");
        dimensionIdMap[shortName] = existing[0].id;
        continue;
      }

      const interpretationGuidelines = {
        low: {
          range: [1, 2.5] as [number, number],
          description: `Low ${dim.name} tendency - this style is rarely used in negotiations`,
          recommendations: [`Consider developing ${dim.name.toLowerCase()} skills for situations where this approach is beneficial`]
        },
        medium: {
          range: [2.5, 3.5] as [number, number],
          description: `Moderate ${dim.name} tendency - this style is used situationally`,
          recommendations: [`Continue to refine your ${dim.name.toLowerCase()} approach for appropriate contexts`]
        },
        high: {
          range: [3.5, 5] as [number, number],
          description: `High ${dim.name} tendency - this is a dominant style`,
          recommendations: [`Leverage your ${dim.name.toLowerCase()} strengths while remaining adaptable`]
        }
      };

      const [inserted] = await db
        .insert(microAssessmentDimensions)
        .values({
          frameworkId: framework.id,
          name: dim.name,
          description: dim.description,
          shortCode: dim.id,
          displayOrder: i + 1,
          minScore: 1,
          maxScore: 5,
          interpretationGuidelines,
          isActive: true,
        })
        .returning();

      console.log(`  Created dimension: ${dim.name} (ID: ${inserted.id})`);
      dimensionIdMap[dim.name] = inserted.id;
      const shortName = dim.name.replace(/ Style$/, "");
      dimensionIdMap[shortName] = inserted.id;
    }

    for (const question of questions) {
      const styleMapping = question.styleMapping;
      
      if (!styleMapping) {
        console.log(`  Question ${question.id} has no style mapping, skipping...`);
        continue;
      }

      const existing = await db
        .select()
        .from(microAssessmentQuestions)
        .where(eq(microAssessmentQuestions.configId, config.id));
      
      const existingForQuestion = existing.find(q => q.questionIndex === question.id);
      if (existingForQuestion) {
        console.log(`  Question ${question.id} mapping already exists, skipping...`);
        continue;
      }

      const responseOptions = {
        type: "multiple-choice" as const,
        options: question.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const styleName = styleMapping[letter];
          const dimensionId = dimensionIdMap[styleName];
          
          return {
            value: dimensionId || idx + 1,
            label: opt,
            description: `${styleName} approach`,
          };
        })
      };

      const primaryDimensionName = styleMapping["A"];
      const primaryDimensionId = dimensionIdMap[primaryDimensionName];

      await db
        .insert(microAssessmentQuestions)
        .values({
          configId: config.id,
          questionIndex: question.id,
          dimensionId: primaryDimensionId || null,
          weight: 1.0,
          isReverseCoded: false,
          scenarioContext: question.question,
          responseOptions,
        });

      console.log(`  Created question mapping for Q${question.id}`);
    }
  }

  console.log("\nSeed completed successfully!");
}

seedMicroAssessmentDimensions()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
