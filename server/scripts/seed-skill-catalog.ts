/**
 * Seed script for the unified skill catalog.
 * Populates skill_catalog with skills from REHEARSE, Lominger, SELLIQ PEACE, and common additions.
 *
 * Run: npx tsx server/scripts/seed-skill-catalog.ts
 */

import { db } from "../db";
import { skillCatalog } from "@shared/schema";
import { eq, and, ilike } from "drizzle-orm";

interface SeedSkill {
  name: string;
  domain: string;
  category: string;
  subcategory?: string;
  description?: string;
  isPopular?: boolean;
  levelGuide?: Record<string, string>;
}

const defaultLevelGuide: Record<string, string> = {
  "1": "Beginner — Basic awareness, requires significant guidance",
  "2": "Elementary — Can perform with guidance and support",
  "3": "Intermediate — Can perform independently in most situations",
  "4": "Advanced — Can handle complex situations and mentor others",
  "5": "Expert — Recognized authority, drives innovation and strategy",
};

const seedSkills: SeedSkill[] = [
  // =====================
  // REHEARSE 35 Skills — Communication & Sales domains
  // =====================
  { name: "Assertiveness with Empathy", domain: "Communication", category: "Interpersonal", isPopular: true },
  { name: "Active Listening", domain: "Communication", category: "Interpersonal", isPopular: true },
  { name: "Building Rapport", domain: "Communication", category: "Interpersonal", isPopular: true },
  { name: "Handling Difficult Conversations", domain: "Communication", category: "Conflict Resolution" },
  { name: "Giving Constructive Feedback", domain: "Communication", category: "Feedback" },
  { name: "Receiving Feedback Gracefully", domain: "Communication", category: "Feedback" },
  { name: "Presentation Skills", domain: "Communication", category: "Presentation", isPopular: true },
  { name: "Storytelling for Impact", domain: "Communication", category: "Presentation" },
  { name: "Cross-Cultural Communication", domain: "Communication", category: "Interpersonal" },
  { name: "Influencing Without Authority", domain: "Communication", category: "Influence" },
  { name: "Negotiation & Commercial Acumen", domain: "Sales", category: "Negotiation", isPopular: true },
  { name: "Consultative Selling", domain: "Sales", category: "Selling Approach" },
  { name: "Handling Objections", domain: "Sales", category: "Objection Handling", isPopular: true },
  { name: "Closing Techniques", domain: "Sales", category: "Closing" },
  { name: "Needs Assessment & Discovery", domain: "Sales", category: "Discovery", isPopular: true },
  { name: "Value Proposition Delivery", domain: "Sales", category: "Messaging" },
  { name: "Customer Relationship Management", domain: "Sales", category: "Relationship Management" },
  { name: "Product Knowledge Articulation", domain: "Sales", category: "Product Knowledge" },
  { name: "Competitive Positioning", domain: "Sales", category: "Strategy" },
  { name: "Territory Planning", domain: "Sales", category: "Planning" },
  { name: "Coaching for Performance", domain: "Leadership", category: "People Management", isPopular: true },
  { name: "Delegation & Empowerment", domain: "Leadership", category: "People Management" },
  { name: "Team Building", domain: "Leadership", category: "People Management" },
  { name: "Conflict Resolution", domain: "Leadership", category: "People Management" },
  { name: "Change Management", domain: "Leadership", category: "Organizational", isPopular: true },
  { name: "Strategic Thinking", domain: "Leadership", category: "Strategy", isPopular: true },
  { name: "Decision Making Under Pressure", domain: "Leadership", category: "Decision Making" },
  { name: "Emotional Intelligence", domain: "Leadership", category: "Self-Management", isPopular: true },
  { name: "Time Management & Prioritization", domain: "Leadership", category: "Self-Management" },
  { name: "Stakeholder Management", domain: "Leadership", category: "Influence" },
  { name: "Meeting Facilitation", domain: "Communication", category: "Facilitation" },
  { name: "Written Communication", domain: "Communication", category: "Written" },
  { name: "Virtual Communication", domain: "Communication", category: "Digital" },
  { name: "Motivating Others", domain: "Leadership", category: "People Management" },
  { name: "Mentoring & Development", domain: "Leadership", category: "People Management" },

  // =====================
  // Lominger 38 Competencies — Leadership domain
  // =====================
  { name: "Action Oriented", domain: "Leadership", category: "Execution", description: "Enjoys working hard; is action oriented and full of energy for things seen as challenging." },
  { name: "Dealing with Ambiguity", domain: "Leadership", category: "Decision Making", description: "Can effectively cope with change and shift gears comfortably." },
  { name: "Approachability", domain: "Leadership", category: "Self-Management", description: "Is easy to approach and talk to; is warm, pleasant, and gracious." },
  { name: "Boss Relationships", domain: "Leadership", category: "Influence", description: "Responds and relates well to bosses." },
  { name: "Building Effective Teams", domain: "Leadership", category: "People Management", description: "Blends people into teams when needed." },
  { name: "Business Acumen", domain: "Leadership", category: "Strategy", description: "Knows how businesses work and is knowledgeable in current and possible future practices." },
  { name: "Career Ambition", domain: "Leadership", category: "Self-Management", description: "Knows what he/she wants and pursues career goals." },
  { name: "Caring About Direct Reports", domain: "Leadership", category: "People Management", description: "Is interested in the work and non-work lives of direct reports." },
  { name: "Comfort Around Higher Management", domain: "Leadership", category: "Influence", description: "Can deal comfortably with more senior managers." },
  { name: "Command Skills", domain: "Leadership", category: "Execution", description: "Relishes leading and can take unpopular stands if necessary." },
  { name: "Compassion", domain: "Leadership", category: "Self-Management", description: "Genuinely cares about people." },
  { name: "Composure", domain: "Leadership", category: "Self-Management", description: "Is cool under pressure and not defensive." },
  { name: "Confronting Direct Reports", domain: "Leadership", category: "People Management", description: "Deals with problem direct reports firmly and in a timely manner." },
  { name: "Creativity", domain: "Leadership", category: "Innovation", description: "Comes up with new and unique ideas." },
  { name: "Customer Focus", domain: "Leadership", category: "External Focus", description: "Is dedicated to meeting expectations and requirements of customers." },
  { name: "Timely Decision Making", domain: "Leadership", category: "Decision Making", description: "Makes decisions in a timely manner." },
  { name: "Decision Quality", domain: "Leadership", category: "Decision Making", description: "Makes good decisions based upon analysis, wisdom, experience, and judgment." },
  { name: "Drive for Results", domain: "Leadership", category: "Execution", description: "Can be counted on to exceed goals successfully." },
  { name: "Functional/Technical Skills", domain: "Leadership", category: "Execution", description: "Has the functional and technical knowledge and skills to do the job at a high level." },
  { name: "Hiring and Staffing", domain: "Leadership", category: "People Management", description: "Has a nose for talent." },
  { name: "Informing", domain: "Leadership", category: "Communication", description: "Provides the information people need to do their jobs." },
  { name: "Innovation Management", domain: "Leadership", category: "Innovation", description: "Brings creative ideas of others to market." },
  { name: "Integrity and Trust", domain: "Leadership", category: "Self-Management", description: "Is widely trusted and is seen as direct and truthful." },
  { name: "Intellectual Horsepower", domain: "Leadership", category: "Decision Making", description: "Is bright and intelligent; deals with concepts and complexity comfortably." },
  { name: "Interpersonal Savvy", domain: "Leadership", category: "Influence", description: "Relates well to all kinds of people." },
  { name: "Learning on the Fly", domain: "Leadership", category: "Self-Management", description: "Learns quickly when facing new problems." },
  { name: "Managerial Courage", domain: "Leadership", category: "Execution", description: "Doesn't hold back anything that needs to be said." },
  { name: "Managing and Measuring Work", domain: "Leadership", category: "Execution", description: "Clearly assigns responsibility for tasks and decisions." },
  { name: "Managing Diversity", domain: "Leadership", category: "People Management", description: "Manages all kinds and classes of people equitably." },
  { name: "Managing Vision and Purpose", domain: "Leadership", category: "Strategy", description: "Communicates a compelling vision." },
  { name: "Motivating Others (Lominger)", domain: "Leadership", category: "People Management", description: "Creates a climate in which people want to do their best." },
  { name: "Negotiating", domain: "Leadership", category: "Influence", description: "Can negotiate skillfully in tough situations." },
  { name: "Organizational Agility", domain: "Leadership", category: "Organizational", description: "Knowledgeable about how organizations work." },
  { name: "Peer Relationships", domain: "Leadership", category: "Influence", description: "Can quickly find common ground and solve problems." },
  { name: "Perseverance", domain: "Leadership", category: "Execution", description: "Pursues everything with energy, drive, and a need to finish." },
  { name: "Planning", domain: "Leadership", category: "Execution", description: "Accurately scopes out length and difficulty of tasks." },
  { name: "Priority Setting", domain: "Leadership", category: "Execution", description: "Spends time and the time of others on what's important." },
  { name: "Problem Solving", domain: "Leadership", category: "Decision Making", description: "Uses rigorous logic and methods to solve difficult problems." },

  // =====================
  // SELLIQ PEACE Dimensions — Sales domain
  // =====================
  { name: "Discovery / Needs Assessment (PEACE)", domain: "Sales", category: "Discovery", isPopular: true, description: "Ability to uncover customer needs through effective questioning." },
  { name: "Value Articulation (PEACE)", domain: "Sales", category: "Messaging", isPopular: true, description: "Articulating product/service value clearly and compellingly." },
  { name: "Objection Handling (PEACE)", domain: "Sales", category: "Objection Handling", isPopular: true, description: "Addressing customer concerns and objections professionally." },
  { name: "Closing & Commitment (PEACE)", domain: "Sales", category: "Closing", isPopular: true, description: "Guiding conversations to commitment and next steps." },
  { name: "Call Control (PEACE)", domain: "Sales", category: "Call Management", description: "Managing conversation flow and maintaining control." },

  // =====================
  // Common Additions — Domain, Compliance, Communication
  // =====================
  { name: "Clinical Fluency", domain: "Domain", category: "Product Knowledge", isPopular: true, description: "Understanding and articulating clinical data and medical concepts." },
  { name: "Compliance Adherence", domain: "Compliance", category: "Regulatory", isPopular: true, description: "Following regulatory guidelines and compliance standards." },
  { name: "Data Storytelling", domain: "Communication", category: "Presentation", description: "Translating data into compelling narratives." },
  { name: "Formulary & Access Knowledge", domain: "Domain", category: "Market Access", description: "Understanding formulary processes and market access pathways." },
  { name: "Medical Science Liaison Skills", domain: "Domain", category: "Scientific Communication", description: "Communicating scientific information to healthcare professionals." },
  { name: "Key Account Management", domain: "Sales", category: "Account Management", description: "Strategic management of high-value accounts." },
  { name: "Digital Engagement", domain: "Sales", category: "Digital", description: "Leveraging digital channels for customer engagement." },
  { name: "Adverse Event Reporting", domain: "Compliance", category: "Safety", description: "Proper identification and reporting of adverse events." },
  { name: "Promotional Material Compliance", domain: "Compliance", category: "Regulatory", description: "Ensuring promotional materials meet regulatory standards." },

  // =====================
  // Technical Skills
  // =====================
  { name: "Data Analysis & BI Tools", domain: "Technical", category: "Data Tools", description: "Proficiency in data analysis and business intelligence tools." },
  { name: "CRM Proficiency", domain: "Technical", category: "Software", description: "Effective use of CRM systems for customer management." },
  { name: "AI & ML Literacy", domain: "Technical", category: "AI & ML Tools", description: "Understanding AI/ML concepts and their business applications." },
  { name: "Digital Marketing Tools", domain: "Technical", category: "Marketing", description: "Proficiency in digital marketing platforms and analytics." },
];

async function seedSkillCatalog() {
  console.log("Starting skill catalog seed...");

  let inserted = 0;
  let skipped = 0;

  for (const skill of seedSkills) {
    // Check if skill already exists (by name, case-insensitive)
    const [existing] = await db
      .select()
      .from(skillCatalog)
      .where(ilike(skillCatalog.name, skill.name));

    if (existing) {
      skipped++;
      continue;
    }

    await db.insert(skillCatalog).values({
      name: skill.name,
      domain: skill.domain,
      category: skill.category,
      subcategory: skill.subcategory || null,
      description: skill.description || null,
      levelGuide: skill.levelGuide || defaultLevelGuide,
      suggestedForRoles: null,
      source: "system",
      isPopular: skill.isPopular || false,
    });

    inserted++;
  }

  console.log(`Seed complete: ${inserted} inserted, ${skipped} skipped (already exist)`);
  console.log(`Total skills in catalog: ${seedSkills.length}`);
}

// Run if executed directly
seedSkillCatalog()
  .then(() => {
    console.log("Done.");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
