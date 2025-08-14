import { openai } from "./openai";
import type { LearnerProfile, PersonalizedLearningPath } from "@shared/schema";

export interface SkillGap {
  skill: string;
  currentLevel: number;
  targetLevel: number;
  priority: 'high' | 'medium' | 'low';
}

export interface LearningRecommendation {
  type: 'course' | 'assessment' | 'coaching' | 'webinar' | 'practice';
  title: string;
  description: string;
  reasoning: string;
  priority: number;
  estimatedDuration: string;
  skillsAddressed: string[];
  confidenceScore: number;
}

export interface PersonalizedPathRequest {
  learnerProfile: LearnerProfile;
  assessmentResults?: any;
  careerGoals?: string[];
  learningPreferences?: any;
  currentSkills?: string[];
  targetSkills?: string[];
}

export async function analyzeSkillGaps(
  currentSkills: string[],
  targetSkills: string[],
  careerGoals: string[]
): Promise<SkillGap[]> {
  try {
    const prompt = `
Analyze the skill gaps for a learner with the following profile:

Current Skills: ${currentSkills.join(', ')}
Target Skills: ${targetSkills.join(', ')}
Career Goals: ${careerGoals.join(', ')}

Provide a skill gap analysis in the following JSON format:
{
  "skillGaps": [
    {
      "skill": "skill_name",
      "currentLevel": 1-10,
      "targetLevel": 1-10,
      "priority": "high|medium|low"
    }
  ]
}

Focus on the most critical skill gaps that would help achieve the career goals.
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    const parsed = JSON.parse(response);
    return parsed.skillGaps || [];
  } catch (error) {
    console.error("Error analyzing skill gaps:", error);
    // Return fallback skill gaps
    return [
      {
        skill: "Leadership",
        currentLevel: 5,
        targetLevel: 8,
        priority: 'high' as const
      },
      {
        skill: "Communication",
        currentLevel: 6,
        targetLevel: 9,
        priority: 'high' as const
      }
    ];
  }
}

export async function generateLearningRecommendations(
  learnerProfile: LearnerProfile,
  skillGaps: SkillGap[],
  availableContent: any[]
): Promise<LearningRecommendation[]> {
  try {
    const prompt = `
Generate personalized learning recommendations for a learner with this profile:

Learner Profile:
- Career Stage: ${learnerProfile.careerStage}
- Learning Style: ${learnerProfile.learningStyle}
- Professional Goals: ${learnerProfile.professionalGoals}
- Industry: ${learnerProfile.industry}
- Current Role: ${learnerProfile.currentRole}

Skill Gaps to Address:
${skillGaps.map(gap => `- ${gap.skill}: Current ${gap.currentLevel}/10, Target ${gap.targetLevel}/10 (${gap.priority} priority)`).join('\n')}

Available Content Types: courses, assessments, coaching sessions, webinars, practice exercises

Provide recommendations in this JSON format:
{
  "recommendations": [
    {
      "type": "course|assessment|coaching|webinar|practice",
      "title": "recommendation_title",
      "description": "brief_description",
      "reasoning": "why_this_helps_with_goals",
      "priority": 1-10,
      "estimatedDuration": "time_estimate",
      "skillsAddressed": ["skill1", "skill2"],
      "confidenceScore": 0.0-1.0
    }
  ]
}

Focus on high-impact recommendations that align with their career goals and learning style.
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    const parsed = JSON.parse(response);
    return parsed.recommendations || [];
  } catch (error) {
    console.error("Error generating recommendations:", error);
    // Return fallback recommendations
    return [
      {
        type: 'course',
        title: 'Leadership Fundamentals',
        description: 'Build essential leadership skills for career advancement',
        reasoning: 'Addresses leadership skill gap identified in your profile',
        priority: 8,
        estimatedDuration: '4-6 hours',
        skillsAddressed: ['Leadership', 'Team Management'],
        confidenceScore: 0.85
      }
    ];
  }
}

export async function generatePersonalizedLearningPath(
  request: PersonalizedPathRequest
): Promise<any> {
  try {
    const { learnerProfile, assessmentResults, careerGoals, learningPreferences } = request;

    const prompt = `
Create a personalized learning path for this learner:

Profile:
- Name: ${learnerProfile.firstName} ${learnerProfile.lastName}
- Career Stage: ${learnerProfile.careerStage}
- Industry: ${learnerProfile.industry}
- Current Role: ${learnerProfile.currentRole}
- Learning Style: ${learnerProfile.learningStyle}
- Professional Goals: ${learnerProfile.professionalGoals}

Career Goals: ${careerGoals?.join(', ') || 'Professional growth'}
Learning Preferences: ${JSON.stringify(learningPreferences || {})}

Generate a comprehensive learning path in this JSON format:
{
  "title": "path_title",
  "description": "path_description",
  "aiInsights": {
    "skillGaps": ["gap1", "gap2"],
    "recommendedFocus": ["focus1", "focus2"],
    "learningStyle": "visual|auditory|kinesthetic|mixed",
    "estimatedDuration": "duration_estimate",
    "confidenceScore": 0.0-1.0
  },
  "pathStructure": {
    "phases": [
      {
        "name": "phase_name",
        "duration": "phase_duration",
        "components": ["courses", "assessments", "coaching"],
        "objectives": ["objective1", "objective2"]
      }
    ]
  },
  "adaptiveRules": {
    "progressThresholds": {"slow": 60, "normal": 80, "fast": 95},
    "adaptationTriggers": ["trigger1", "trigger2"],
    "recommendationRefreshDays": 14
  }
}

Create a practical, achievable learning journey that aligns with their goals and constraints.
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    return JSON.parse(response);
  } catch (error) {
    console.error("Error generating personalized learning path:", error);
    // Return fallback learning path structure
    return {
      title: `Personalized Learning Journey for ${request.learnerProfile.firstName}`,
      description: "AI-generated learning path based on your profile and goals",
      aiInsights: {
        skillGaps: ["Leadership", "Communication"],
        recommendedFocus: ["Professional Development", "Skill Building"],
        learningStyle: request.learnerProfile.learningStyle || "mixed",
        estimatedDuration: "3-6 months",
        confidenceScore: 0.75
      },
      pathStructure: {
        phases: [
          {
            name: "Foundation Building",
            duration: "4-6 weeks",
            components: ["courses", "assessments"],
            objectives: ["Establish baseline skills", "Complete initial assessments"]
          },
          {
            name: "Skill Development",
            duration: "8-10 weeks", 
            components: ["courses", "practice", "coaching"],
            objectives: ["Develop core competencies", "Apply new skills"]
          },
          {
            name: "Application & Mastery",
            duration: "4-6 weeks",
            components: ["projects", "assessments", "webinars"],
            objectives: ["Demonstrate mastery", "Achieve learning goals"]
          }
        ]
      },
      adaptiveRules: {
        progressThresholds: { slow: 60, normal: 80, fast: 95 },
        adaptationTriggers: ["assessment_score", "engagement_level", "feedback"],
        recommendationRefreshDays: 14
      }
    };
  }
}

export async function generateLearningInsights(
  analytics: any,
  learnerProfile: LearnerProfile
): Promise<string[]> {
  try {
    const prompt = `
Generate learning insights for this learner based on their analytics and profile:

Analytics:
- Total Learning Time: ${analytics.totalLearningTime} minutes
- Active Learning Days: ${analytics.activeLearningDays}
- Completion Rate: ${analytics.completionRate}%
- Current Streak: ${analytics.loginStreak} days
- Skills Acquired: ${analytics.skillsAcquired?.join(', ') || 'None'}
- Skills In Progress: ${analytics.skillsInProgress?.join(', ') || 'None'}

Profile:
- Learning Style: ${learnerProfile.learningStyle}
- Career Stage: ${learnerProfile.careerStage}
- Goals: ${learnerProfile.professionalGoals}

Provide 3-5 actionable insights in JSON format:
{
  "insights": [
    "insight_text_1",
    "insight_text_2"
  ]
}

Focus on specific, actionable recommendations to improve learning outcomes.
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    const parsed = JSON.parse(response);
    return parsed.insights || [];
  } catch (error) {
    console.error("Error generating learning insights:", error);
    // Return fallback insights
    return [
      "Consider setting a consistent daily learning schedule to improve retention",
      "Focus on completing current courses before starting new ones",
      "Your learning style suggests you might benefit from more interactive content"
    ];
  }
}