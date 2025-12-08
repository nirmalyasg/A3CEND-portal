import { db } from "../db";
import { eq } from "drizzle-orm";
import {
  psychologicalFrameworks,
  microAssessmentDimensions,
  assessments,
  microAssessmentConfigs,
  microAssessmentQuestions,
  assessmentAssignments,
} from "@shared/schema";

async function seedCollaborationAssessment() {
  console.log("Creating Cross-Functional Collaboration Assessment...");

  // Step 1: Create the Lencioni's 5 Dysfunctions Framework
  const [framework] = await db
    .insert(psychologicalFrameworks)
    .values({
      name: "Lencioni's 5 Dysfunctions of a Team",
      description: "A framework that identifies five core dysfunctions that prevent teams from working effectively together: Absence of Trust, Fear of Conflict, Lack of Commitment, Avoidance of Accountability, and Inattention to Results.",
      category: "Team Dynamics",
      keyDimensions: ["Trust", "Healthy Conflict", "Commitment", "Accountability", "Shared Results"],
      scoringGuidelines: {
        scoring_model: "style_preference",
        score_interpretation: {
          "0-3": "High dysfunction, frequent collaboration breakdown",
          "4-6": "Mixed behaviour, inconsistent collaboration",
          "7-10": "Strong collaborative behaviour, low dysfunction"
        }
      },
      referenceSource: "Patrick Lencioni - The Five Dysfunctions of a Team",
      isActive: true,
    })
    .returning();

  console.log(`Created framework: ${framework.name} (ID: ${framework.id})`);

  // Step 2: Create the 5 dimensions
  const dimensionData = [
    {
      name: "Trust",
      shortCode: "D1",
      description: "Measures openness, vulnerability, and information-sharing. Low trust indicates Absence of Trust dysfunction.",
      displayOrder: 1,
    },
    {
      name: "Healthy Conflict",
      shortCode: "D2", 
      description: "Measures ability to debate constructively. Low scores indicate Fear of Conflict dysfunction.",
      displayOrder: 2,
    },
    {
      name: "Commitment",
      shortCode: "D3",
      description: "Measures clarity, alignment, and decision-making. Low scores indicate Lack of Commitment dysfunction.",
      displayOrder: 3,
    },
    {
      name: "Accountability",
      shortCode: "D4",
      description: "Measures shared ownership and follow-through. Low scores indicate Avoidance of Accountability dysfunction.",
      displayOrder: 4,
    },
    {
      name: "Shared Results",
      shortCode: "D5",
      description: "Measures team-first vs silo-first behaviour. Low scores indicate Inattention to Results dysfunction.",
      displayOrder: 5,
    },
  ];

  const dimensions: { id: number; name: string; shortCode: string }[] = [];
  
  for (const dim of dimensionData) {
    const [inserted] = await db
      .insert(microAssessmentDimensions)
      .values({
        frameworkId: framework.id,
        name: dim.name,
        shortCode: dim.shortCode,
        description: dim.description,
        displayOrder: dim.displayOrder,
        minScore: 0,
        maxScore: 10,
        interpretationGuidelines: {
          low: {
            range: [0, 3],
            description: `High dysfunction in ${dim.name}`,
            recommendations: [`Focus on building ${dim.name.toLowerCase()} within the team`]
          },
          medium: {
            range: [4, 6],
            description: `Moderate ${dim.name.toLowerCase()}, inconsistent behaviour`,
            recommendations: [`Continue developing ${dim.name.toLowerCase()} practices`]
          },
          high: {
            range: [7, 10],
            description: `Strong ${dim.name.toLowerCase()}, healthy team dynamics`,
            recommendations: [`Maintain and role-model ${dim.name.toLowerCase()} behaviours`]
          }
        },
        isActive: true,
      })
      .returning();
    
    dimensions.push({ id: inserted.id, name: dim.name, shortCode: dim.shortCode! });
    console.log(`Created dimension: ${dim.name} (ID: ${inserted.id})`);
  }

  // Create lookup maps
  const dimByName: Record<string, number> = {};
  dimensions.forEach(d => { dimByName[d.name] = d.id; });

  // Step 3: Create the Assessment
  const [assessment] = await db
    .insert(assessments)
    .values({
      title: "Cross-Functional Collaboration Assessment",
      description: "Based on Lencioni's 5 Dysfunctions of a Team framework, this assessment measures your collaboration style across Trust, Healthy Conflict, Commitment, Accountability, and Shared Results dimensions.",
      type: "micro-assessment",
      categoryId: null,
      questions: generateQuestions(),
      isActive: true,
    })
    .returning();

  console.log(`Created assessment: ${assessment.title} (ID: ${assessment.id})`);

  // Step 4: Create Micro Assessment Config with style_preference scoring
  const [config] = await db
    .insert(microAssessmentConfigs)
    .values({
      assessmentId: assessment.id,
      title: "Cross-Functional Collaboration Config",
      selectedFrameworks: [framework.id],
      evaluationModel: {
        scoringMode: "style_preference",
        frameworkId: framework.id
      },
      analysisPromptTemplate: `Analyze the user's cross-functional collaboration style based on their responses to 10 workplace scenarios. 
      
The 5 dimensions measured are:
1. Trust - Openness and information sharing
2. Healthy Conflict - Constructive debate ability
3. Commitment - Clarity and decision alignment
4. Accountability - Shared ownership and follow-through  
5. Shared Results - Team-first vs silo behaviour

Provide insights on their collaboration strengths and areas for development.`,
      autoAnalyze: true,
      status: "active",
    })
    .returning();

  console.log(`Created config: ${config.title} (ID: ${config.id})`);

  // Step 5: Create question mappings with response options
  // Each scenario has 5 options mapping to different dimensions (healthy or dysfunction)
  const scenarios = [
    {
      index: 0,
      context: "A cross-functional partner asks for data that impacts their deliverable. You have the information but worry it may make your team look slow.",
      options: [
        { value: dimByName["Trust"], label: "A", description: "Delay sharing the data until you 'clean it up.' (Low Trust)" },
        { value: dimByName["Trust"] + 100, label: "B", description: "Share full data transparently, including risks. (High Trust)" },
        { value: dimByName["Accountability"], label: "C", description: "Ask your manager whether to share it. (Low Accountability)" },
        { value: dimByName["Shared Results"], label: "D", description: "Share only partial data to protect your team. (Inattention to Results)" },
        { value: dimByName["Healthy Conflict"], label: "E", description: "Ask the partner why they need it instead of sharing. (Fear of Conflict)" },
      ],
      healthyOption: "B",
      healthyDimension: "Trust"
    },
    {
      index: 1,
      context: "Two teams disagree on approach, and meetings keep ending without decisions.",
      options: [
        { value: dimByName["Healthy Conflict"], label: "A", description: "Avoid raising concerns to keep discussions smooth. (Fear of Conflict)" },
        { value: dimByName["Healthy Conflict"] + 100, label: "B", description: "Facilitate an open discussion about disagreements. (Healthy Conflict)" },
        { value: dimByName["Commitment"], label: "C", description: "Ask for leadership to decide for the group. (Low Commitment)" },
        { value: dimByName["Shared Results"], label: "D", description: "Agree publicly but follow your own plan anyway. (Inattention to Results)" },
        { value: dimByName["Trust"], label: "E", description: "Hold a separate 1:1 to influence privately. (Low Trust)" },
      ],
      healthyOption: "B",
      healthyDimension: "Healthy Conflict"
    },
    {
      index: 2,
      context: "A cross-functional meeting ends with an aligned plan, but afterward, a partner says they 'don't really agree' and will follow their team's priorities.",
      options: [
        { value: dimByName["Accountability"], label: "A", description: "Ignore it; people will do what they want. (Low Accountability)" },
        { value: dimByName["Commitment"] + 100, label: "B", description: "Bring the issue back to the group to reaffirm commitment. (High Commitment)" },
        { value: dimByName["Commitment"], label: "C", description: "Encourage them to escalate to leadership. (Low Commitment)" },
        { value: dimByName["Shared Results"], label: "D", description: "Create a workaround to protect your team only. (Inattention to Results)" },
        { value: dimByName["Healthy Conflict"], label: "E", description: "Avoid addressing the misalignment to prevent conflict. (Fear of Conflict)" },
      ],
      healthyOption: "B",
      healthyDimension: "Commitment"
    },
    {
      index: 3,
      context: "A key project deliverable is delayed. Teams begin blaming each other.",
      options: [
        { value: dimByName["Trust"], label: "A", description: "Defend your team and highlight others' mistakes. (Low Trust)" },
        { value: dimByName["Accountability"] + 100, label: "B", description: "Facilitate a root-cause review without blame. (High Accountability)" },
        { value: dimByName["Healthy Conflict"], label: "C", description: "Allow leaders to handle the conflict. (Fear of Conflict)" },
        { value: dimByName["Shared Results"], label: "D", description: "Shift focus to your team's priorities only. (Inattention to Results)" },
        { value: dimByName["Accountability"], label: "E", description: "Avoid acknowledging your team's contribution to the delay. (Avoidance of Accountability)" },
      ],
      healthyOption: "B",
      healthyDimension: "Accountability"
    },
    {
      index: 4,
      context: "In a cross-functional meeting, you notice a flaw in another team's plan, but no one raises it.",
      options: [
        { value: dimByName["Healthy Conflict"], label: "A", description: "Stay silent; not your role to challenge others. (Fear of Conflict)" },
        { value: dimByName["Healthy Conflict"] + 100, label: "B", description: "Point out the flaw respectfully and explain risks. (Healthy Conflict)" },
        { value: dimByName["Trust"], label: "C", description: "Tell them afterward privately. (Low Trust)" },
        { value: dimByName["Shared Results"], label: "D", description: "Let them proceed; their mistake isn't your problem. (Inattention to Results)" },
        { value: dimByName["Accountability"], label: "E", description: "Wait for a manager to bring it up. (Low Accountability)" },
      ],
      healthyOption: "B",
      healthyDimension: "Healthy Conflict"
    },
    {
      index: 5,
      context: "Two teams need the same resource. Both feel their work is the priority.",
      options: [
        { value: dimByName["Shared Results"], label: "A", description: "Fight strongly for your team's needs. (Inattention to Results)" },
        { value: dimByName["Shared Results"] + 100, label: "B", description: "Work together to clarify shared goals and trade-offs. (Shared Results)" },
        { value: dimByName["Commitment"], label: "C", description: "Ask leadership to choose sides. (Low Commitment)" },
        { value: dimByName["Trust"], label: "D", description: "Agree outwardly but continue pushing your agenda privately. (Low Trust)" },
        { value: dimByName["Healthy Conflict"], label: "E", description: "Avoid discussing the conflict head-on. (Fear of Conflict)" },
      ],
      healthyOption: "B",
      healthyDimension: "Shared Results"
    },
    {
      index: 6,
      context: "The team agrees to a direction, but you notice an important partner looks unconvinced.",
      options: [
        { value: dimByName["Commitment"], label: "A", description: "Let it go; they'll adapt later. (Low Commitment)" },
        { value: dimByName["Commitment"] + 100, label: "B", description: "Invite them to share concerns before closing the decision. (High Commitment)" },
        { value: dimByName["Accountability"], label: "C", description: "Assume their leader will handle alignment. (Low Accountability)" },
        { value: dimByName["Shared Results"], label: "D", description: "Push forward; time is short. (Inattention to Results)" },
        { value: dimByName["Healthy Conflict"], label: "E", description: "Follow up privately to avoid public tension. (Fear of Conflict)" },
      ],
      healthyOption: "B",
      healthyDimension: "Commitment"
    },
    {
      index: 7,
      context: "Your department head wants you to prioritize a departmental goal over a cross-team program goal.",
      options: [
        { value: dimByName["Shared Results"], label: "A", description: "Do what benefits your department only. (Inattention to Results)" },
        { value: dimByName["Shared Results"] + 100, label: "B", description: "Share concerns and negotiate alignment across goals. (Shared Results)" },
        { value: dimByName["Trust"], label: "C", description: "Push back lightly but follow the departmental request anyway. (Low Trust)" },
        { value: dimByName["Healthy Conflict"], label: "D", description: "Keep silent to avoid conflict. (Fear of Conflict)" },
        { value: dimByName["Commitment"], label: "E", description: "Escalate immediately. (Low Commitment)" },
      ],
      healthyOption: "B",
      healthyDimension: "Shared Results"
    },
    {
      index: 8,
      context: "A cross-functional partner repeatedly misses deliverables, impacting outcomes.",
      options: [
        { value: dimByName["Healthy Conflict"], label: "A", description: "Avoid bringing it up to preserve the relationship. (Fear of Conflict)" },
        { value: dimByName["Accountability"] + 100, label: "B", description: "Raise the issue directly and collaboratively. (High Accountability)" },
        { value: dimByName["Accountability"], label: "C", description: "Do the work yourself to avoid delays. (Low Accountability)" },
        { value: dimByName["Trust"], label: "D", description: "Complain to leadership privately. (Low Trust)" },
        { value: dimByName["Shared Results"], label: "E", description: "Adjust your team's work to avoid depending on them. (Inattention to Results)" },
      ],
      healthyOption: "B",
      healthyDimension: "Accountability"
    },
    {
      index: 9,
      context: "You notice teams hoarding information until leadership meetings rather than sharing earlier.",
      options: [
        { value: dimByName["Shared Results"], label: "A", description: "Do the same to protect your team's position. (Inattention to Results)" },
        { value: dimByName["Trust"] + 100, label: "B", description: "Promote transparent, early sharing of information. (High Trust)" },
        { value: dimByName["Commitment"], label: "C", description: "Accept this as 'how things work.' (Low Commitment)" },
        { value: dimByName["Accountability"], label: "D", description: "Raise concerns only with your manager. (Low Accountability)" },
        { value: dimByName["Trust"], label: "E", description: "Encourage offline cliques instead. (Low Trust)" },
      ],
      healthyOption: "B",
      healthyDimension: "Trust"
    },
  ];

  // Modify options to use the healthy dimension ID for the healthy choice
  const mappings = scenarios.map(scenario => {
    // Update the healthy option to point to the correct dimension
    const updatedOptions = scenario.options.map(opt => {
      // If value > 100, this is the "healthy" choice - use the actual dimension ID
      if (opt.value > 100) {
        return { ...opt, value: opt.value - 100 };
      }
      return opt;
    });

    return {
      questionIndex: scenario.index,
      dimensionId: null, // Style preference - dimension is in response options
      weight: 1.0,
      isReverseCoded: false,
      scenarioContext: scenario.context,
      responseOptions: {
        type: "multiple-choice" as const,
        options: updatedOptions
      }
    };
  });

  // Insert all mappings
  for (const mapping of mappings) {
    await db.insert(microAssessmentQuestions).values({
      configId: config.id,
      questionIndex: mapping.questionIndex,
      dimensionId: mapping.dimensionId,
      weight: mapping.weight,
      isReverseCoded: mapping.isReverseCoded,
      scenarioContext: mapping.scenarioContext,
      responseOptions: mapping.responseOptions,
    });
  }

  console.log(`Created ${mappings.length} question mappings`);

  // Step 6: Assign to agarcia (user ID 21)
  const agarciaUserId = 21;
  
  const [assignment] = await db
    .insert(assessmentAssignments)
    .values({
      assessmentId: assessment.id,
      assignedToUserId: agarciaUserId,
      assignedByUserId: 1, // System/admin
      status: "pending",
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
    })
    .returning();

  console.log(`Assigned assessment to agarcia (assignment ID: ${assignment.id})`);

  console.log("\n✅ Cross-Functional Collaboration Assessment created successfully!");
  console.log(`   Assessment ID: ${assessment.id}`);
  console.log(`   Config ID: ${config.id}`);
  console.log(`   Framework ID: ${framework.id}`);
  console.log(`   Dimensions: ${dimensions.map(d => `${d.name} (${d.id})`).join(", ")}`);
  console.log(`   Assigned to: agarcia (user ID ${agarciaUserId})`);
}

function generateQuestions() {
  return [
    {
      text: "A cross-functional partner asks for data that impacts their deliverable. You have the information but worry it may make your team look slow. What do you do?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
    {
      text: "Two teams disagree on approach, and meetings keep ending without decisions. What is your response?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
    {
      text: "A cross-functional meeting ends with an aligned plan, but afterward, a partner says they 'don't really agree' and will follow their team's priorities. How do you handle this?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
    {
      text: "A key project deliverable is delayed. Teams begin blaming each other. What do you do?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
    {
      text: "In a cross-functional meeting, you notice a flaw in another team's plan, but no one raises it. What is your approach?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
    {
      text: "Two teams need the same resource. Both feel their work is the priority. How do you respond?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
    {
      text: "The team agrees to a direction, but you notice an important partner looks unconvinced. What do you do?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
    {
      text: "Your department head wants you to prioritize a departmental goal over a cross-team program goal. How do you handle this?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
    {
      text: "A cross-functional partner repeatedly misses deliverables, impacting outcomes. What is your response?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
    {
      text: "You notice teams hoarding information until leadership meetings rather than sharing earlier. What do you do?",
      type: "multiple-choice",
      options: ["A", "B", "C", "D", "E"]
    },
  ];
}

seedCollaborationAssessment()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error seeding collaboration assessment:", error);
    process.exit(1);
  });
