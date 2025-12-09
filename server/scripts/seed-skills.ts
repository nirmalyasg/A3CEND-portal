import { db } from "../db";
import { skills, detailedSkills } from "@shared/schema";
import { sql } from "drizzle-orm";

const skillsData = [
  { id: 70, name: "Coaching for Performance", definition: "Driving accountability and improvement through structured conversations.", description: "Helps individuals diagnose root causes, take ownership, and commit to measurable next steps. Balances support with firm expectations to improve performance outcomes.", level: 1 },
  { id: 71, name: "Crisis Communication & Decision Leadership", definition: "Communicating clearly and deciding confidently under pressure.", description: "Demonstrates calm prioritization, transparent messaging, and steady leadership during emergencies. Protects trust while guiding rapid recovery.", level: 1 },
  { id: 72, name: "Clarity & Context Setting", definition: "Simplifying complexity and creating shared understanding.", description: "Translates ambiguous expectations into clear goals, roles, and next steps. Builds psychological safety by ensuring teams understand the what, why, and how.", level: 1 },
  { id: 73, name: "Strategic Thinking & Insight", definition: "Identifying patterns, risks, and opportunities to guide decisions.", description: "Cuts through noise to reveal the real issue, communicates insights crisply, and aligns recommendations with business impact.", level: 1 },
  { id: 74, name: "Cross-Functional Collaboration", definition: "Working effectively across teams, functions, and priorities.", description: "Navigates friction, aligns stakeholders, and builds shared ownership. Reduces silos through trust, transparency, and structured coordination.", level: 1 },
  { id: 75, name: "Customer Communication Under Pressure", definition: "Maintaining trust with customers during escalations or crises.", description: "Responds with empathy, clarity, and realistic expectations. Resolves tension while protecting customer relationships.", level: 1 },
  { id: 76, name: "Stakeholder Alignment & Orchestration", definition: "Coordinating diverse groups toward a unified plan.", description: "Anticipates dependencies, negotiates constraints, and aligns expectations. Ensures clarity of roles, timelines, and decisions across teams.", level: 1 },
  { id: 77, name: "Leadership Presence Under Pressure", definition: "Maintaining calm, confidence, and credibility in high-stakes situations.", description: "Regulates emotion, communicates decisively, and demonstrates steadiness. Inspires trust when stakes are high.", level: 1 },
  { id: 78, name: "Growth Mindset & Feedback Openness", definition: "Welcoming and applying feedback for continuous improvement.", description: "Approaches criticism with curiosity rather than defensiveness. Converts insights into clear developmental action.", level: 1 },
  { id: 79, name: "Team Cohesion & Collaboration Building", definition: "Building trust and reducing friction within teams.", description: "Surfaces hidden tensions, encourages open dialogue, and establishes norms of shared problem-solving.", level: 1 },
  { id: 80, name: "Customer Empathy & De-escalation", definition: "Understanding emotions and reducing conflict in difficult customer interactions.", description: "Listens deeply, validates frustration, and guides conversations toward constructive solutions while maintaining credibility.", level: 1 },
  { id: 81, name: "Decision-Making Under Ambiguity", definition: "Making sound choices with incomplete information.", description: "Weighs trade-offs, prioritizes dynamically, and communicates rationale clearly. Moves forward despite uncertainty.", level: 1 },
  { id: 82, name: "Conflict Navigation & Mediation", definition: "Helping individuals or teams resolve disagreements constructively.", description: "Uses neutrality, probing questions, and reframing to uncover underlying issues. Guides parties toward shared agreements.", level: 1 },
  { id: 83, name: "Influence & Persuasion", definition: "Gaining support for ideas through logic, value, and credibility.", description: "Frames proposals strategically, addresses objections, and adapts messaging to stakeholders. Influences without relying on authority.", level: 1 },
  { id: 84, name: "Self-Awareness & Feedback Integration", definition: "Understanding personal triggers, patterns, and blind spots.", description: "Reflects honestly on behavior and integrates feedback into daily practice. Builds emotional maturity and leadership depth.", level: 1 },
  { id: 85, name: "Coaching for Growth", definition: "Developing others through questioning, reflection, and empowerment.", description: "Encourages independent thinking, strengthens confidence, and supports long-term growth rather than giving solutions.", level: 1 },
  { id: 86, name: "Systems Thinking & Prioritization", definition: "Understanding interdependencies and making high-impact trade-offs.", description: "Sees the bigger picture, anticipates ripple effects, and prioritizes work based on strategic value.", level: 1 },
  { id: 87, name: "Relationship Building & Presence", definition: "Creating trust and authentic connection with others.", description: "Demonstrates curiosity, warmth, and confidence in interactions. Builds networks that expand collaboration and opportunity.", level: 1 },
  { id: 88, name: "Vision Communication & Change Influence", definition: "Articulating ideas and inspiring others toward future possibilities.", description: "Clearly explains long-term value, addresses skepticism, and mobilizes support for change or new approaches.", level: 1 },
  { id: 89, name: "Assertive Communication & Boundary Negotiation", definition: "Communicating needs clearly while maintaining relationships.", description: "Sets realistic expectations through firm but respectful dialogue. Balances assertiveness with empathy.", level: 1 },
  { id: 90, name: "Consultative Influence & Objection Handling", definition: "Influencing by deeply understanding concerns and co-creating solutions.", description: "Uses active listening, probing, and structured reasoning to overcome hesitation and move conversations forward.", level: 1 },
  { id: 91, name: "Executive Presence & Strategic Influence", definition: "Communicating with clarity, confidence, and strategic perspective to senior leaders.", description: "Synthesizes complexity into crisp narratives, presents compelling recommendations, and shows maturity under pressure.", level: 1 },
  { id: 92, name: "Emotional Intelligence & De-escalation", definition: "Recognizing and regulating emotions (self + others) to reduce tension.", description: "Maintains calm, validates emotions skillfully, and redirects discussions toward productive outcomes.", level: 1 },
  { id: 93, name: "Facilitation & Collaborative Problem-Solving", definition: "Guiding groups toward shared understanding and solutions.", description: "Ensures equal participation, uncovers assumptions, and structures dialogue to reach aligned decisions.", level: 1 },
  { id: 94, name: "Assertiveness with Empathy", definition: "Balancing firmness with care in difficult conversations.", description: "Sets boundaries respectfully while preserving trust. Communicates constraints without triggering defensiveness.", level: 1 },
  { id: 95, name: "Strategic Prioritization & Influence", definition: "Advocating for decisions that maximize business impact.", description: "Makes trade-offs aligned with value, communicates rationale persuasively, and gains senior buy-in.", level: 1 },
  { id: 96, name: "Relationship Repair & Trust Rebuilding", definition: "Restoring confidence after a breakdown or conflict.", description: "Acknowledges impact, listens deeply, and negotiates a constructive path forward. Demonstrates authenticity and accountability.", level: 1 },
  { id: 97, name: "Influence Without Authority", definition: "Moving work forward when teams dont report to you.", description: "Builds alignment through empathy, credibility, and shared goals. Finds win-win solutions even with resistant peers.", level: 1 },
  { id: 98, name: "Negotiation & Commercial Acumen", definition: "Reaching agreements that balance value, cost, and relationship.", description: "Uncovers underlying interests, prepares strategically, and negotiates confidently while maintaining partnership trust.", level: 1 },
  { id: 99, name: "Boundary Setting & Role Clarity", definition: "Defining ownership, responsibilities, and limits clearly.", description: "Surfaces ambiguity, aligns expectations, and prevents miscommunication in high-complexity environments.", level: 1 },
  { id: 100, name: "Ethical Judgment & Courage", definition: "Making principled decisions under pressure.", description: "Holds the line against shortcuts, communicates risks clearly, and protects long-term integrity and quality.", level: 1 },
  { id: 101, name: "Strategic Customer Management", definition: "Managing important customer relationships with insight and influence.", description: "Anticipates needs, frames strategic solutions, and balances customer expectations with business realities.", level: 1 },
  { id: 102, name: "Motivational Leadership & Empathy", definition: "Inspiring confidence and energy during uncertainty or change.", description: "Understands emotional needs, communicates hope, and helps team members reconnect with purpose.", level: 1 },
];

async function seedSkills() {
  console.log("Starting skills database cleanup and seed...");

  try {
    console.log("Step 1: Removing detailed_skills references...");
    await db.delete(detailedSkills);
    console.log("  - Deleted all detailed_skills");

    console.log("Step 2: Clearing scenario skill references...");
    await db.execute(sql`UPDATE scenarios SET skill_id = NULL`);
    console.log("  - Cleared scenario skill_id references");

    console.log("Step 3: Deleting all existing skills...");
    await db.delete(skills);
    console.log("  - Deleted all skills");

    console.log("Step 4: Resetting skills sequence...");
    await db.execute(sql`SELECT setval('skills_id_seq', 70, false)`);
    console.log("  - Reset sequence to start at 70");

    console.log("Step 5: Inserting new skills...");
    for (const skill of skillsData) {
      await db.insert(skills).values({
        id: skill.id,
        name: skill.name,
        definition: skill.definition,
        description: skill.description,
        level: skill.level,
        category: "General",
        isActive: true,
        isLomingerCompetency: true,
        createdAt: new Date(),
      });
    }
    console.log(`  - Inserted ${skillsData.length} skills`);

    console.log("Step 6: Updating sequence to max id...");
    await db.execute(sql`SELECT setval('skills_id_seq', (SELECT MAX(id) FROM skills))`);
    console.log("  - Updated sequence");

    console.log("\nSkills database seeded successfully!");
    console.log(`Total skills: ${skillsData.length}`);
    
  } catch (error) {
    console.error("Error seeding skills:", error);
    throw error;
  }
}

seedSkills()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Failed to seed skills:", error);
    process.exit(1);
  });
