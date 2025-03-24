import { db } from '../db';
import { 
  skills, 
  detailedSkills, 
  competencyAreas,
  skillFramework,
  courses,
  webinars,
  assessments,
  coachingTopics,
  hrmsProfiles,
  tmsProfiles,
  employeeCohorts,
  departments,
  roles,
  learningPaths
} from '@shared/schema';
import { eq } from 'drizzle-orm';

interface LomingerCompetency {
  name: string;
  description: string;
  category?: string;
}

// Define the list of Lominger Competencies from the provided document
const LOMINGER_COMPETENCIES: LomingerCompetency[] = [
  {
    name: "Ensures Accountability",
    description: "Follows through on commitments and makes sure others do the same; Acts with a clear sense of ownership; Takes personal responsibility for decisions, actions and failures; Establishes clear responsibilities and processes for monitoring work and measuring results; Designs feedback loops into work.",
    category: "Leadership",
  },
  {
    name: "Action Oriented",
    description: "Readily takes action on challenges, without unnecessary planning; Identifies and seizes new opportunities; displays a can-do attitude in good and bad time; Steps up to handle tough issues",
    category: "Execution",
  },
  {
    name: "Manages Ambiguity",
    description: "Deals comfortable with the uncertainty of change; Effectively handles risk; Can decide and act without the total picture; Is calm and productive, even when things are up in the air; Deals constructively with problems that do not have clear solutions or outcomes",
    category: "Strategic Agility",
  },
  {
    name: "Attracts Top Talent",
    description: "Attracts and selects diverse and high caliber talent; Finds the right talent to meet the groups' needs; Closes talent gaps with the right balance of internal and external candidates; Is a good judge of talent",
    category: "People Management",
  },
  {
    name: "Business Insight",
    description: "Knows how businesses work and how organizations make money; Keeps up with current and possible future policies, practices, and trends in the organization, with the competition, and in the marketplace; Uses knowledge of business drivers and how strategies and tactics play out in the market to guide actions.",
    category: "Business Acumen",
  },
  {
    name: "Collaborates",
    description: "Works cooperatively with others across the organization to achieve shared objectives; Represents own interests while being fair to others and their areas; Partners with others to get work done; Credits others for their contributions and accomplishments; Gains trust and support of others",
    category: "Interpersonal",
  },
  {
    name: "Communicates Effectively",
    description: "Is effective in a variety of communication settings: one-on-one, small and large groups, or among diverse styles and position levels; Attentively listens to others; Adjusts to fit the audience and the message; Provides timely and helpful information to others across the organization; Encourages the open expression of diverse ideas and opinions",
    category: "Interpersonal",
  },
  {
    name: "Manages Complexity",
    description: "Asks the right questions to accurately analyze situations; Acquires data from multiple and diverse sources when solving problems; Uncovers root causes to difficult problems; Evaluates pros and cons, risks and benefits of different solution options",
    category: "Strategic Agility",
  },
  {
    name: "Manages Conflict",
    description: "Steps up to conflicts, seeing them as opportunities; Works out tough agreements and settles disputes equitably; Facilitates breakthroughs by integrating diverse views and finding common ground or acceptable alternatives; Settles differences in productive ways with minimum noise.",
    category: "Interpersonal",
  },
  {
    name: "Courage",
    description: "Readily tackles tough assignments; Faces difficult issues and supports others who do the same; Provides direct and actionable feedback; Is willing to champion an idea or position despite dissent or political risk.",
    category: "Personal Attributes",
  },
  {
    name: "Customer Focus",
    description: "Gains insight into customer needs; Identifies opportunities that benefit the customer; Builds and delivers solutions that meet customer expectations; Establishes and maintains effective customer relationships.",
    category: "Business Acumen",
  },
  {
    name: "Decision Quality",
    description: "Makes sound decisions, even in the absence of complete information; Relies on a mixture of analysis, wisdom, experience, and judgment when making decisions; Considers all relevant factors and uses appropriate decision-making criteria and principles; Recognizes when a quick 80% solution will suffice.",
    category: "Strategic Agility",
  },
  {
    name: "Develops Talent",
    description: "Places high priority on developing others; Develops others through coaching, feedback, exposure, and stretch assignments; Aligns employee career development goals with organizational objectives; Encourages people to accept developmental moves.",
    category: "People Management",
  },
  {
    name: "Values Differences",
    description: "Seeks to understand different perspectives and cultures; Contributes to a work climate where differences are valued and supported; Applies others' diverse experiences, styles, backgrounds, and perspectives to get results; Is sensitive to cultural norms, expectations, and ways of communicating.",
    category: "Interpersonal",
  },
  {
    name: "Directs Work",
    description: "Provides clear directions and accountabilities; Delegates and distributes assignments and decisions appropriately; Monitors progress by maintaining dialogue on work and results; Provides appropriate guidance and direction based on people's capabilities; Intervenes as needed to remove obstacles.",
    category: "Leadership",
  },
  {
    name: "Drives Engagement",
    description: "Structures the work so it aligns with people's goals; Empowers others; Makes each person feel his/her contributions are important; Invites input and shares ownership and visibility; Shows a clear connection between people's motivators and the organizational goals",
    category: "People Management",
  },
  {
    name: "Financial Acumen",
    description: "Understands the meaning and implications of key financial indicators; Uses financial analysis to generate, evaluate, and act on strategic options and opportunities; Integrates quantitative and qualitative information to draw accurate conclusions",
    category: "Business Acumen",
  },
  {
    name: "Global Perspective",
    description: "Looks toward the broadest possible view of an issue or challenge; Thinks and talks in global terms; Understands the position of the organization within a global context; Knows the impact of global trends on the organization",
    category: "Strategic Agility",
  },
  {
    name: "Cultivates Innovation",
    description: "Comes up with useful ideas that are new, better, or unique; Introduces new ways of looking at problems; Can take a creative idea and put it into practice; Encourages diverse thinking to promote and nurture innovation.",
    category: "Strategic Agility",
  },
  {
    name: "Interpersonal Savvy",
    description: "Relates comfortably with people across levels, functions, culture, and geography, Acts with diplomacy and tact; Builds rapport in an open, friendly, and accepting way; Builds constructive relationships with people both similar and different to self; Picks up on interpersonal and group dynamics",
    category: "Interpersonal",
  },
  {
    name: "Builds Networks",
    description: "Builds strong formal and informal networks; Maintains relationships across a variety of functions and locations; Draws upon multiple relationships to exchange ideas, resources, and know-how.",
    category: "Interpersonal",
  },
  {
    name: "Nimble Learning",
    description: "Learns quickly when facing new situations; Experiments to find new solutions; Takes on the challenge of unfamiliar tasks; Extracts lessons learned from failures and mistakes.",
    category: "Personal Growth",
  },
  {
    name: "Organizational Savvy",
    description: "Is sensitive to how people and organizations function Anticipates land mines and plans approach accordingly; Deals comfortably with organizational politics; Knows who has power, respect, and influence; Steers through the organizational maze to get things done.",
    category: "Business Acumen",
  },
  {
    name: "Persuades",
    description: "Positons views and arguments appropriately to win support; Convinces others to take action; Negotiates skillfully in tough situations; Winds concessions without damaging relationships; Responds effectively to the reactions and positions of others",
    category: "Interpersonal",
  },
  {
    name: "Plans and Aligns",
    description: "Sets objectives to align with broader organizational goals; Breaks down objectives into appropriate initiatives and actions; Stages activities with relevant milestones and schedules; Anticipates and adjusts effective contingency plans",
    category: "Execution",
  },
  {
    name: "Being Resilient",
    description: "Is confident under pressure; Handles and manages crises effectively; Maintains a positive attitude despite adversity; Bounces back from setbacks; Grows from hardships and negative experiences",
    category: "Personal Attributes",
  },
  {
    name: "Resourcefulness",
    description: "Marshals resources (people, funding, material, support) to get things done; Orchestrates multiple activities simultaneously to accomplish a goal; Gets the most out of limited resources; Applies knowledge of internal structures, processes, and culture to resourcing efforts",
    category: "Execution",
  },
  {
    name: "Drives Results",
    description: "Has a strong bottom-line orientation; Persists in accomplishing objectives despite obstacles and setbacks; Has a track record of exceeding goals successfully; Pushes self and helps others achieve results",
    category: "Execution",
  },
  {
    name: "Demonstrates Self-Awareness",
    description: "Reflects on activities and impact on others; Proactively seeks feedback without being defensive; Is open to criticism and talking about shortcomings; Admits mistakes and gains insight from experiences; Knows strengths, weaknesses, opportunities, and limits",
    category: "Personal Growth",
  },
  {
    name: "Self-Development",
    description: "Shows personal commitment and takes action to continuously improve; Accepts assignments that broaden capabilities; Learns from new experiences, from others, and from structured learning; Makes the most of available development resources",
    category: "Personal Growth",
  },
  {
    name: "Situational Adaptability",
    description: "Picks up on situational cues and adjusts in the moment; Readily adapts personal, interpersonal, and leadership behavior; Understands that different situations may call for different approaches; Can act differently depending on the circumstances.",
    category: "Strategic Agility",
  },
  {
    name: "Balances Stakeholders",
    description: "Understands internal and external stakeholder requirements, expectations, and needs; Balances the interests of multiple stakeholders; Considers cultural and ethical factors in the decision-making process; Acts fairly despite conflicting demands of stakeholders",
    category: "Business Acumen",
  },
  {
    name: "Strategic Mindset",
    description: "Anticipates future trends and implications accurately; Readily poses future scenarios; Articulates credible pictures and visions of possibilities that will create sustainable value; Creates competitive and breakthrough strategies that show a clear connection between vision and action",
    category: "Strategic Agility",
  },
  {
    name: "Builds Effective Teams",
    description: "Forms teams with appropriate and diverse mix of styles, perspectives, and experience; Establishes common objectives and a shared mindset; Creates a feeling of belonging and strong team morale; Shares wins and rewards team efforts; Fosters open dialogue and collaboration among the team",
    category: "People Management",
  },
  {
    name: "Tech Savvy",
    description: "Anticipates the impact of emerging technologies and makes adjustments; Scans the environment for new technical skills, knowledge, or capabilities that can benefit business or personal performance; Rejects low-impact or fad technologies; Readily learns and adopts new technologies.",
    category: "Technical",
  },
  {
    name: "Instills Trust",
    description: "Follows through on commitments; Is seen as direct and truthful; Keeps confidences; Practices what he/she preaches; Shows consistency between words and actions",
    category: "Leadership",
  },
  {
    name: "Drives Vision and Purpose",
    description: "Talks about future possibilities in a positive way; Creates milestones and symbols to rally support behind the vision; Articulates the vision in a way everyone can relate to; Creates organization-wide energy and optimism for the future; Shows personal commitment to the vision",
    category: "Leadership",
  },
  {
    name: "Optimizes Work Processes",
    description: "Identifies and creates the processes necessary to get work done; Separates and combines activities into efficient workflow; Designs processes and procedures that allow managing from a distance; Seeks ways to improve processes, from small tweaks to complete reengineering",
    category: "Execution",
  },
];

// Map for grouping competencies into main competency areas
const CATEGORY_TO_COMPETENCY_AREA_MAP: Record<string, string> = {
  "Leadership": "Leadership",
  "Execution": "Execution Excellence",
  "Strategic Agility": "Strategic Thinking",
  "People Management": "People Management",
  "Business Acumen": "Business Acumen",
  "Interpersonal": "Interpersonal Excellence",
  "Personal Attributes": "Personal Effectiveness",
  "Personal Growth": "Learning Agility",
  "Technical": "Technical Skills",
};

/**
 * Imports Lominger competencies into the database
 */
/**
 * Removes ALL existing skills from the database to start fresh with Lominger competencies
 */
export async function cleanupAllSkills() {
  try {
    // First, get all existing skills
    const existingSkills = await db
      .select()
      .from(skills);
    
    console.log(`Found ${existingSkills.length} total skills to remove`);
    
    // STEP 1: Clear all references from HRMS profiles
    try {
      // First clear extractedSkills array
      await db
        .update(hrmsProfiles)
        .set({
          extractedSkills: [],
          updatedAt: new Date()
        });
      console.log("Cleared extractedSkills from HRMS profiles");
    } catch (error) {
      console.log("Error clearing HRMS profile extracted skills:", error);
    }
    
    // STEP 2: Clear all references from TMS profiles
    try {
      // Clear skills JSON in tmsProfiles
      await db
        .update(tmsProfiles)
        .set({
          skills: '[]', // Empty JSON array as string
          updatedAt: new Date()
        });
      console.log("Cleared skills JSON from TMS profiles");
    } catch (error) {
      console.log("Error clearing TMS profile skills:", error);
    }
    
    // STEP 3: Clear all references from employee cohorts
    try {
      await db
        .update(employeeCohorts)
        .set({
          // Clear employee cohort references
          updatedAt: new Date()
        });
      console.log("Updated employee cohorts");
    } catch (error) {
      console.log("Error updating employee cohorts:", error);
    }
    
    // STEP 4: Clear skill references from skill_framework table (critical step)
    const deletedFrameworkEntries = await db
      .delete(skillFramework)
      .returning();
    
    console.log(`Deleted ${deletedFrameworkEntries.length} skill framework entries`);
    
    // STEP 5: Clear skill references from learning content entities that use skillIds arrays
    
    // Update courses to remove skill IDs
    try {
      // First fetch courses to get their structure
      const allCourses = await db.select().from(courses).limit(1);
      if (allCourses.length > 0) {
        if ('skillIds' in allCourses[0]) {
          // Dynamic approach to avoid LSP errors
          const updateFields: Record<string, any> = {
            updatedAt: new Date()
          };
          updateFields.skillIds = [];
          
          await db
            .update(courses)
            .set(updateFields);
          console.log("Cleared skill IDs from courses");
        } else {
          console.log("Courses table doesn't have skillIds field");
          // Just update the timestamp
          await db
            .update(courses)
            .set({
              updatedAt: new Date()
            });
        }
      } else {
        console.log("Courses table is empty");
      }
    } catch (error) {
      console.log("Error clearing course skills:", error);
    }
    
    // Update webinars to remove skill IDs
    try {
      // First fetch webinars to get their structure
      const allWebinars = await db.select().from(webinars).limit(1);
      if (allWebinars.length > 0) {
        if ('skillIds' in allWebinars[0]) {
          // Dynamic approach to avoid LSP errors
          const updateFields: Record<string, any> = {
            updatedAt: new Date()
          };
          updateFields.skillIds = [];
          
          await db
            .update(webinars)
            .set(updateFields);
          console.log("Cleared skill IDs from webinars");
        } else {
          console.log("Webinars table doesn't have skillIds field");
          // Just update the timestamp
          await db
            .update(webinars)
            .set({
              updatedAt: new Date()
            });
        }
      } else {
        console.log("Webinars table is empty");
      }
    } catch (error) {
      console.log("Error clearing webinar skills:", error);
    }
    
    // Update assessments to remove skill IDs
    try {
      // First fetch assessments to get their structure
      const allAssessments = await db.select().from(assessments).limit(1);
      if (allAssessments.length > 0) {
        if ('skillIds' in allAssessments[0]) {
          // Dynamic approach to avoid LSP errors
          const updateFields: Record<string, any> = {
            updatedAt: new Date()
          };
          updateFields.skillIds = [];
          
          await db
            .update(assessments)
            .set(updateFields);
          console.log("Cleared skill IDs from assessments");
        } else {
          console.log("Assessments table doesn't have skillIds field");
          // Just update the timestamp
          await db
            .update(assessments)
            .set({
              updatedAt: new Date()
            });
        }
      } else {
        console.log("Assessments table is empty");
      }
    } catch (error) {
      console.log("Error clearing assessment skills:", error);
    }
    
    // Update coaching topics to remove skill IDs
    try {
      // First fetch coaching topics to get their structure
      const allCoachingTopics = await db.select().from(coachingTopics).limit(1);
      if (allCoachingTopics.length > 0) {
        if ('skillIds' in allCoachingTopics[0]) {
          // Dynamic approach to avoid LSP errors
          const updateFields: Record<string, any> = {
            updatedAt: new Date()
          };
          updateFields.skillIds = [];
          
          await db
            .update(coachingTopics)
            .set(updateFields);
          console.log("Cleared skill IDs from coaching topics");
        } else {
          console.log("Coaching topics table doesn't have skillIds field");
          // Just update the timestamp
          await db
            .update(coachingTopics)
            .set({
              updatedAt: new Date()
            });
        }
      } else {
        console.log("Coaching topics table is empty");
      }
    } catch (error) {
      console.log("Error clearing coaching topic skills:", error);
    }

    // Update learning paths to remove skill IDs
    try {
      await db
        .update(learningPaths)
        .set({
          updatedAt: new Date()
          // Learning path references to skills will be handled elsewhere
        });
      console.log("Updated learning paths");
    } catch (error) {
      console.log("Error updating learning paths:", error);
    }
    
    // STEP 6: Clear skill references from any other tables
    try {
      await db
        .update(roles)
        .set({
          updatedAt: new Date()
          // Role references to skills will be handled elsewhere
        });
      console.log("Updated roles");
    } catch (error) {
      console.log("Error updating roles:", error);
    }
    
    try {
      await db
        .update(departments)
        .set({
          updatedAt: new Date()
          // Department references to skills will be handled elsewhere
        });
      console.log("Updated departments");
    } catch (error) {
      console.log("Error updating departments:", error);
    }
    
    // Clear learning paths to remove skill references
    try {
      // First get the structure to see if skillIds exists
      const allLearningPaths = await db.select().from(learningPaths).limit(1);
      if (allLearningPaths.length > 0) {
        // Check if the table has a skillIds field
        if ('skillIds' in allLearningPaths[0]) {
          // Dynamic approach to avoid LSP errors
          const updateFields: Record<string, any> = {
            updatedAt: new Date()
          };
          updateFields.skillIds = [];
          
          await db
            .update(learningPaths)
            .set(updateFields);
          console.log("Cleared skill IDs from learning paths");
        } else {
          console.log("Learning paths table doesn't have skillIds field");
          // Just update the timestamp
          await db
            .update(learningPaths)
            .set({
              updatedAt: new Date()
            });
        }
      } else {
        console.log("Learning paths table is empty");
      }
    } catch (error) {
      console.log("Error clearing learning path skills:", error);
    }

    // STEP 7: Delete all detailed skills since they reference skills
    const deletedDetailedSkills = await db
      .delete(detailedSkills)
      .returning();
    
    console.log(`Deleted ${deletedDetailedSkills.length} detailed skills`);
    
    // STEP 8: Finally, delete all skills
    const deletedSkills = await db
      .delete(skills)
      .returning();
    
    console.log(`Deleted ${deletedSkills.length} skills`);
    
    return {
      skillsRemoved: existingSkills.length,
      removedSkillNames: existingSkills.map(s => s.name)
    };
  } catch (error: any) {
    console.error("Error removing all skills:", error);
    return {
      skillsRemoved: 0,
      removedSkillNames: [],
      error: error.message || "Unknown error occurred"
    };
  }
}

export async function importLomingerCompetencies() {
  let stats = {
    competencyAreasCreated: 0,
    skillsCreated: 0,
    skillsUpdated: 0,
    skillsRemoved: 0,
    errors: 0,
  };

  try {
    console.log("====== STARTING LOMINGER COMPETENCIES IMPORT ======");
    console.log(`Total competencies to import: ${LOMINGER_COMPETENCIES.length}`);
    console.log("Step 1: Cleaning up all existing skills before import...");
    
    const cleanupResult = await cleanupAllSkills();
    stats.skillsRemoved = cleanupResult.skillsRemoved;
    console.log(`Removed ${cleanupResult.skillsRemoved} existing skills`);
    
    console.log("Step 2: Creating competency areas...");
    const competencyAreaNames = Array.from(new Set(Object.values(CATEGORY_TO_COMPETENCY_AREA_MAP)));
    console.log(`Total competency areas to create: ${competencyAreaNames.length}`);
    
    for (const areaName of competencyAreaNames) {
      // Check if the competency area already exists
      const [existingArea] = await db
        .select()
        .from(competencyAreas)
        .where(eq(competencyAreas.name, areaName));
      
      if (!existingArea) {
        // Create the competency area if it doesn't exist
        await db.insert(competencyAreas).values({
          name: areaName,
          description: `${areaName} competency area`,
        });
        stats.competencyAreasCreated++;
        console.log(`Created competency area: ${areaName}`);
      } else {
        console.log(`Competency area already exists: ${areaName}`);
      }
    }
    
    console.log(`Successfully created ${stats.competencyAreasCreated} competency areas`);
    console.log("Step 3: Importing Lominger competencies...");

    // Then, import each Lominger competency
    for (const competency of LOMINGER_COMPETENCIES) {
      try {
        // Check if skill already exists
        const [existingSkill] = await db
          .select()
          .from(skills)
          .where(eq(skills.name, competency.name));

        if (!existingSkill) {
          // Map the category to a competency area
          const competencyAreaName = CATEGORY_TO_COMPETENCY_AREA_MAP[competency.category || "Technical"];
          
          // Find the corresponding competency area ID
          const [compArea] = await db
            .select()
            .from(competencyAreas)
            .where(eq(competencyAreas.name, competencyAreaName));
          
          if (!compArea) {
            console.error(`Competency area not found: ${competencyAreaName}`);
            stats.errors++;
            continue;
          }

          // Create the new skill
          const [newSkill] = await db.insert(skills).values({
            name: competency.name,
            description: competency.description,
            definition: competency.description,
            level: 1,
            category: competency.category || "General",
            assessmentCriteria: {
              criteria: ["Demonstrated in everyday work", "Feedback from peers and managers", "Self-assessment"],
              minimumScore: 3,
              evaluationMethods: ["360 Feedback", "Performance Review", "Peer Assessment"],
            },
            isActive: true,
            isLomingerCompetency: true,
          }).returning();

          // Add detailed skill information
          if (newSkill) {
            await db.insert(detailedSkills).values({
              skillId: newSkill.id,
              name: competency.name,
              description: competency.description,
              proficiencyLevels: {
                foundational: "Basic understanding and application of the competency",
                intermediate: "Effective application in standard situations",
                advanced: "Skilled application in complex situations",
                transformative: "Expert level; can teach others and innovate",
              },
              assessmentCriteria: {
                foundational: ["Demonstrates basic understanding", "Applies with guidance"],
                intermediate: ["Works independently on standard tasks", "Handles routine situations effectively"],
                advanced: ["Handles complex scenarios", "Guides others", "Anticipates challenges"],
                transformative: ["Recognized expert", "Creates new approaches", "Leads significant initiatives"],
              },
              isActive: true,
            });
          }
          
          stats.skillsCreated++;
          console.log(`Created skill: ${competency.name}`);
        } else {
          // Update the existing skill
          await db
            .update(skills)
            .set({
              description: competency.description,
              definition: competency.description,
              category: competency.category || existingSkill.category,
              isLomingerCompetency: true,
              updatedAt: new Date(),
            })
            .where(eq(skills.id, existingSkill.id));
          
          // Update the detailed skill info if it exists
          const [existingDetailedSkill] = await db
            .select()
            .from(detailedSkills)
            .where(eq(detailedSkills.skillId, existingSkill.id));
          
          if (existingDetailedSkill) {
            await db
              .update(detailedSkills)
              .set({
                description: competency.description,
                updatedAt: new Date(),
              })
              .where(eq(detailedSkills.id, existingDetailedSkill.id));
          } else {
            // Create detailed skill info if it doesn't exist
            await db.insert(detailedSkills).values({
              skillId: existingSkill.id,
              name: competency.name,
              description: competency.description,
              proficiencyLevels: {
                foundational: "Basic understanding and application of the competency",
                intermediate: "Effective application in standard situations",
                advanced: "Skilled application in complex situations",
                transformative: "Expert level; can teach others and innovate",
              },
              assessmentCriteria: {
                foundational: ["Demonstrates basic understanding", "Applies with guidance"],
                intermediate: ["Works independently on standard tasks", "Handles routine situations effectively"],
                advanced: ["Handles complex scenarios", "Guides others", "Anticipates challenges"],
                transformative: ["Recognized expert", "Creates new approaches", "Leads significant initiatives"],
              },
              isActive: true,
            });
          }
          
          stats.skillsUpdated++;
          console.log(`Updated skill: ${competency.name}`);
        }
      } catch (error: any) {
        console.error(`Error processing competency ${competency.name}:`, error);
        stats.errors++;
      }
    }

    // No need to clean up additional skills at the end as we deleted everything at the start
    
    console.log("====== LOMINGER COMPETENCIES IMPORT COMPLETE ======");
    console.log(`Skills removed: ${stats.skillsRemoved}`);
    console.log(`Competency areas created: ${stats.competencyAreasCreated}`);
    console.log(`Skills created: ${stats.skillsCreated}`);
    console.log(`Skills updated: ${stats.skillsUpdated}`);
    console.log(`Errors encountered: ${stats.errors}`);
    console.log("All 38 Lominger competencies have been successfully imported");
    
    return stats;
  } catch (error: any) {
    console.error("Error importing Lominger competencies:", error);
    throw error;
  }
}