import { db } from '../db';
import { skills } from '@shared/schema';
import { eq } from 'drizzle-orm';

interface SubSkill {
  name: string;
  description: string;
  definition: string;
  level: number;
  prerequisites?: number[];
  learningOutcomes?: string[];
}

interface SkillBreakdown {
  parentSkill: string;
  subSkills: SubSkill[];
}

const skillHierarchy: SkillBreakdown[] = [
  {
    parentSkill: "Strategic Forecasting",
    subSkills: [
      {
        name: "Time Series Analysis",
        description: "Statistical methods for analyzing time-dependent data sequences",
        definition: "Ability to analyze and interpret time-based data patterns for forecasting",
        level: 2,
        learningOutcomes: [
          "Apply different time series models",
          "Identify seasonal patterns",
          "Make data-driven predictions"
        ]
      },
      {
        name: "Market Trend Analysis",
        description: "Analyzing market trends and patterns for strategic planning",
        definition: "Capability to identify and interpret market trends for strategic decision making",
        level: 2,
        learningOutcomes: [
          "Identify market patterns",
          "Analyze competitive landscape",
          "Project future market directions"
        ]
      },
      {
        name: "Scenario Planning",
        description: "Development of multiple future scenarios for strategic planning",
        definition: "Creating and analyzing various future scenarios to inform strategic decisions",
        level: 3,
        prerequisites: [],
        learningOutcomes: [
          "Develop multiple future scenarios",
          "Assess scenario probabilities",
          "Create contingency plans"
        ]
      }
    ]
  },
  {
    parentSkill: "Business Analysis",
    subSkills: [
      {
        name: "Requirements Gathering",
        description: "Collecting and documenting business requirements",
        definition: "Ability to elicit, analyze, and document business requirements effectively",
        level: 1,
        learningOutcomes: [
          "Conduct stakeholder interviews",
          "Document requirements clearly",
          "Validate requirements with stakeholders"
        ]
      },
      {
        name: "Process Mapping",
        description: "Creating visual representations of business processes",
        definition: "Skill in documenting and analyzing business processes using various mapping techniques",
        level: 2,
        learningOutcomes: [
          "Create process flow diagrams",
          "Identify process inefficiencies",
          "Recommend process improvements"
        ]
      },
      {
        name: "Data Analysis",
        description: "Analyzing business data for insights",
        definition: "Capability to analyze complex data sets and derive meaningful insights",
        level: 2,
        learningOutcomes: [
          "Perform statistical analysis",
          "Create data visualizations",
          "Generate actionable insights"
        ]
      }
    ]
  },
  {
    parentSkill: "Market Research",
    subSkills: [
      {
        name: "Qualitative Research",
        description: "Conducting in-depth qualitative research studies",
        definition: "Ability to design and conduct qualitative research studies",
        level: 2,
        learningOutcomes: [
          "Design research protocols",
          "Conduct interviews and focus groups",
          "Analyze qualitative data"
        ]
      },
      {
        name: "Quantitative Research",
        description: "Designing and analyzing quantitative research",
        definition: "Expertise in quantitative research methodologies and analysis",
        level: 2,
        learningOutcomes: [
          "Design surveys",
          "Perform statistical analysis",
          "Interpret research findings"
        ]
      },
      {
        name: "Market Segmentation",
        description: "Analyzing and defining market segments",
        definition: "Ability to identify and analyze distinct market segments",
        level: 3,
        learningOutcomes: [
          "Identify market segments",
          "Analyze segment characteristics",
          "Develop targeting strategies"
        ]
      }
    ]
  }
];

export async function createSkillHierarchy() {
  try {
    for (const breakdown of skillHierarchy) {
      // Find the parent skill
      const [parentSkill] = await db
        .select()
        .from(skills)
        .where(eq(skills.name, breakdown.parentSkill));

      if (!parentSkill) {
        console.log(`Parent skill ${breakdown.parentSkill} not found`);
        continue;
      }

      // Create sub-skills
      for (const subSkill of breakdown.subSkills) {
        // Check if sub-skill already exists
        const [existingSkill] = await db
          .select()
          .from(skills)
          .where(eq(skills.name, subSkill.name));

        if (!existingSkill) {
          await db.insert(skills).values({
            name: subSkill.name,
            description: subSkill.description,
            definition: subSkill.definition,
            level: subSkill.level,
            parentSkillId: parentSkill.id,
            prerequisites: subSkill.prerequisites || [],
            learningOutcomes: subSkill.learningOutcomes || [],
            assessmentCriteria: {
              criteria: [],
              minimumScore: 0,
              evaluationMethods: [],
            },
          });
          console.log(`Created sub-skill: ${subSkill.name}`);
        } else {
          console.log(`Sub-skill ${subSkill.name} already exists`);
        }
      }
    }

    console.log('Skill hierarchy creation completed');
    return { success: true, message: 'Skill hierarchy created successfully' };
  } catch (error) {
    console.error('Error creating skill hierarchy:', error);
    throw error;
  }
}
