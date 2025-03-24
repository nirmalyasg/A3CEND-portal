import { Router } from 'express';
import { importSkillFramework, initializeDetailedSkills } from '../utils/skill-framework-import';
import { db } from '../db';
import { departments, roles, competencyAreas, skillFramework, skills, detailedSkills } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { sql } from 'drizzle-orm';
import path from 'path';
import OpenAI from 'openai';

const router = Router();

// Add the role details endpoint before other routes
router.get('/roles/:id', async (req, res) => {
  try {
    const roleId = parseInt(req.params.id);
    if (isNaN(roleId)) {
      return res.status(400).json({ message: 'Invalid role ID' });
    }

    // Get role with department info
    const [roleData] = await db
      .select({
        id: roles.id,
        name: roles.name,
        description: roles.description,
        department: {
          id: departments.id,
          name: departments.name,
        },
      })
      .from(roles)
      .leftJoin(departments, eq(roles.departmentId, departments.id))
      .where(eq(roles.id, roleId));

    if (!roleData) {
      console.log('Role not found:', roleId);
      return res.status(404).json({ message: 'Role not found' });
    }

    console.log('Found role:', roleData);

    // Get skills for this role
    const roleSkills = await db
      .select({
        id: skills.id,
        name: skills.name,
        definition: skills.definition,
        category: competencyAreas.name,
      })
      .from(skillFramework)
      .where(eq(skillFramework.roleId, roleId))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id))
      .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id));

    // Get employees with this role from hrms_profiles
    const employeesResult = await db
      .execute(sql`
        SELECT DISTINCT
          u.id,
          NULLIF(TRIM(CONCAT(
            COALESCE(hp.first_name, ''),
            CASE WHEN hp.first_name IS NOT NULL AND hp.last_name IS NOT NULL THEN ' ' ELSE '' END,
            COALESCE(hp.last_name, '')
          )), '') as name,
          u.email
        FROM users u
        INNER JOIN hrms_profiles hp ON hp.user_id = u.id
        WHERE LOWER(hp.job_title) = LOWER(${roleData.name})
        AND LOWER(hp.department) = LOWER(${roleData.department?.name || ''})
      `);

    console.log('Role details found:', {
      roleData,
      skillsCount: roleSkills.length,
      employeesCount: employeesResult.rows?.length
    });

    // Combine all data
    const roleDetails = {
      ...roleData,
      skills: roleSkills,
      employees: employeesResult.rows.map(emp => ({
        id: emp.id,
        name: emp.name || 'Unknown',
        email: emp.email
      })),
    };

    res.json(roleDetails);
  } catch (error) {
    console.error('Error fetching role details:', error);
    res.status(500).json({
      message: 'Failed to fetch role details',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update the skill matches endpoint to handle semantic comparison
router.get('/roles/:id/skill-matches', async (req, res) => {
  try {
    const roleId = parseInt(req.params.id);
    if (isNaN(roleId)) {
      return res.status(400).json({ message: 'Invalid role ID' });
    }

    // Get role skills
    const roleSkills = await db
      .select({
        name: skills.name,
        definition: skills.definition,
        category: competencyAreas.name,
      })
      .from(skillFramework)
      .where(eq(skillFramework.roleId, roleId))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id))
      .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id));

    if (!roleSkills.length) {
      return res.status(404).json({ message: 'No skills found for this role' });
    }

    console.log('Found role skills:', roleSkills);

    // Get all employees with their extracted skills
    const employeesResult = await db
      .execute(sql`
        SELECT
          u.id,
          NULLIF(TRIM(CONCAT(
            COALESCE(hp.first_name, ''),
            CASE WHEN hp.first_name IS NOT NULL AND hp.last_name IS NOT NULL THEN ' ' ELSE '' END,
            COALESCE(hp.last_name, '')
          )), '') as name,
          u.email,
          COALESCE(hp.extracted_skills, ARRAY[]::text[]) as extracted_skills
        FROM users u
        INNER JOIN hrms_profiles hp ON hp.user_id = u.id
        WHERE hp.extracted_skills IS NOT NULL AND array_length(hp.extracted_skills, 1) > 0
      `);

    if (!employeesResult.rows?.length) {
      console.log('No employees found with skills');
      return res.status(404).json({ message: 'No employees found with skills' });
    }

    console.log('Found employees with skills:', employeesResult.rows.length);

    // Initialize OpenAI
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    // Analyze skill matches for each employee
    const skillMatches = await Promise.all(employeesResult.rows.map(async (employee) => {
      try {
        if (!Array.isArray(employee.extracted_skills)) {
          console.log('Invalid extracted_skills format for employee:', employee.id);
          return {
            employeeId: employee.id,
            name: employee.name || 'Unknown',
            email: employee.email,
            matchPercentage: 0,
            analysis: 'Error: Invalid skills format'
          };
        }

        // Enhanced prompt for semantic analysis
        const prompt = `Perform a semantic analysis of these skill sets for a role match:

Role Required Skills:
${roleSkills.map(skill => `- ${skill.name}: ${skill.definition || 'No definition provided'}`).join('\n')}

Employee's Current Skills:
${employee.extracted_skills.join('\n')}

Analyze the match considering:
1. Direct matches and near-synonyms
2. Skills that serve similar functions
3. Transferable skills that apply to requirements
4. Overall skill coverage and potential

Return a JSON object in this exact format:
{
  "matchingSkills": ["skill - reason"],
  "skillGaps": ["missing skill"],
  "developmentAreas": "areas to focus on",
  "analysis": "detailed analysis",
  "matchPercentage": 70
}`;

        const response = await openai.chat.completions.create({
          model: "gpt-4",
          messages: [
            {
              role: "system",
              content: "You are an expert in skill analysis and career development. Provide detailed, practical analysis focusing on semantic matching of skills."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          temperature: 0.7,
        });

        // Parse the response
        let analysis;
        try {
          // Remove any non-JSON content from the response
          const jsonStr = response.choices[0].message.content.trim();
          analysis = JSON.parse(jsonStr);
        } catch (error) {
          console.error('Error parsing OpenAI response:', error);
          analysis = {
            matchingSkills: [],
            skillGaps: [],
            developmentAreas: "Error analyzing skills",
            analysis: "Failed to analyze skills due to parsing error",
            matchPercentage: 0
          };
        }

        return {
          employeeId: employee.id,
          name: employee.name || 'Unknown',
          email: employee.email,
          matchPercentage: analysis.matchPercentage || 0,
          analysis: analysis.analysis || "Error analyzing skills",
          matchingSkills: analysis.matchingSkills || [],
          skillGaps: analysis.skillGaps || [],
          developmentAreas: analysis.developmentAreas || "No development areas identified"
        };
      } catch (error) {
        console.error('Error analyzing skills for employee:', employee.id, error);
        return {
          employeeId: employee.id,
          name: employee.name || 'Unknown',
          email: employee.email,
          matchPercentage: 0,
          analysis: 'Error analyzing skills: ' + (error instanceof Error ? error.message : 'Unknown error')
        };
      }
    }));

    // Sort by match percentage in descending order
    skillMatches.sort((a, b) => b.matchPercentage - a.matchPercentage);

    console.log('Skill matches analysis completed for employees:', skillMatches.length);
    res.json(skillMatches);
  } catch (error) {
    console.error('Error analyzing skill matches:', error);
    res.status(500).json({
      message: 'Failed to analyze skill matches',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Initialize detailed skills on server start
(async () => {
  try {
    const detailedSkillsCount = await db.select({ count: sql<number>`count(*)` }).from(detailedSkills);
    if (detailedSkillsCount[0].count === 0) {
      console.log('Initializing detailed skills...');
      await initializeDetailedSkills();
      console.log('Detailed skills initialized successfully');
    }
  } catch (error) {
    console.error('Error initializing detailed skills:', error);
  }
})();

// Update the complete framework endpoint to include detailed skills
router.get('/complete', async (req, res) => {
  try {
    const framework = await db
      .select({
        departmentId: departments.id,
        departmentName: departments.name,
        roleId: roles.id,
        roleName: roles.name,
        competencyAreaId: competencyAreas.id,
        competencyName: competencyAreas.name,
        skillId: skills.id,
        skillName: skills.name,
        skillDefinition: skills.definition,
        detailedSkills: detailedSkills,
        proficiencyLevel: skillFramework.proficiencyLevel,
        assessmentCriteria: skillFramework.assessmentCriteria,
      })
      .from(skillFramework)
      .leftJoin(departments, eq(skillFramework.departmentId, departments.id))
      .leftJoin(roles, eq(skillFramework.roleId, roles.id))
      .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id))
      .leftJoin(detailedSkills, eq(detailedSkills.skillId, skills.id));

    // Transform the data to include detailed skills in a nested structure
    const transformedFramework = framework.map(entry => ({
      department: {
        id: entry.departmentId,
        name: entry.departmentName,
      },
      role: {
        id: entry.roleId,
        name: entry.roleName,
      },
      competencyArea: {
        id: entry.competencyAreaId,
        name: entry.competencyName,
      },
      skill: {
        id: entry.skillId,
        name: entry.skillName,
        definition: entry.skillDefinition,
        detailedSkills: entry.detailedSkills ? [entry.detailedSkills] : [],
      },
      proficiencyLevel: entry.proficiencyLevel,
      assessmentCriteria: entry.assessmentCriteria,
    }));

    console.log('Fetched framework entries:', transformedFramework.length);
    res.json(transformedFramework);
  } catch (error) {
    console.error('Error fetching complete framework:', error);
    res.status(500).json({ message: 'Failed to fetch framework' });
  }
});

// Import skill framework from CSV
router.post('/import', async (req, res) => {
  try {
    const csvPath = path.join(process.cwd(), 'attached_assets', 'Final_Competency_Framework_with_Varied_Assessment_Criteria 080225.csv');
    const result = await importSkillFramework(csvPath);
    res.json({
      success: true,
      message: 'Skill framework imported successfully',
      stats: result
    });
  } catch (error) {
    console.error('Error importing skill framework:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to import skill framework',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Initialize endpoint
router.get('/initialize', async (req, res) => {
  try {
    const frameworkCount = await db.select({ count: sql<number>`count(*)` })
      .from(skillFramework);

    if (frameworkCount[0].count === 0) {
      const csvPath = path.join(process.cwd(), 'attached_assets', 'Final_Competency_Framework_with_Varied_Assessment_Criteria 080225.csv');
      const result = await importSkillFramework(csvPath);
      res.json({
        success: true,
        message: 'Skill framework initialized and imported successfully',
        stats: result
      });
    } else {
      res.json({
        success: true,
        message: 'Skill framework data already exists',
        count: frameworkCount[0].count
      });
    }
  } catch (error) {
    console.error('Error initializing skill framework:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize skill framework',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update initialization endpoint to be part of the /api/skill-framework path
router.post('/initialize-detailed-skills', async (req, res) => {
  try {
    console.log('Starting detailed skills initialization...');
    const result = await initializeDetailedSkills();
    console.log('Detailed skills initialization completed:', result);
    res.json(result);
  } catch (error) {
    console.error('Error initializing detailed skills:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize detailed skills',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Make it also available via GET for easier testing
router.get('/initialize-detailed-skills', async (req, res) => {
  try {
    console.log('Starting detailed skills initialization via GET...');
    const result = await initializeDetailedSkills();
    console.log('Detailed skills initialization completed:', result);
    res.json(result);
  } catch (error) {
    console.error('Error initializing detailed skills:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize detailed skills',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update the skills endpoint to include framework details
router.get('/skills', async (req, res) => {
  try {
    const allSkills = await db.select().from(skills);

    const skillsWithAssignments = await Promise.all(
      allSkills.map(async (skill) => {
        // Get framework entries for this skill
        const frameworkEntries = await db
          .select({
            departmentId: departments.id,
            departmentName: departments.name,
            roleId: roles.id,
            roleName: roles.name,
            competencyAreaId: competencyAreas.id,
            competencyName: competencyAreas.name,
            proficiencyLevel: skillFramework.proficiencyLevel,
            assessmentCriteria: skillFramework.assessmentCriteria,
          })
          .from(skillFramework)
          .where(eq(skillFramework.skillId, skill.id))
          .leftJoin(departments, eq(skillFramework.departmentId, departments.id))
          .leftJoin(roles, eq(skillFramework.roleId, roles.id))
          .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id));

        // Get detailed skills
        const detailedSkillsList = await db
          .select()
          .from(detailedSkills)
          .where(eq(detailedSkills.skillId, skill.id));

        // Map framework entries to assignments
        const assignments = frameworkEntries.map(entry => ({
          department: {
            id: entry.departmentId,
            name: entry.departmentName
          },
          role: {
            id: entry.roleId,
            name: entry.roleName
          },
          competencyArea: entry.competencyName,
          proficiencyLevel: entry.proficiencyLevel,
          assessmentCriteria: entry.assessmentCriteria
        }));

        // Get the primary competency area from framework entries
        const primaryCompetency = frameworkEntries[0]?.competencyName || 'Technical';

        return {
          ...skill,
          competencyArea: primaryCompetency,
          assignments: assignments,
          detailedSkills: detailedSkillsList,
          proficiencyLevels: detailedSkillsList.map(ds => ds.proficiencyLevels).flat(),
          assessmentCriteria: detailedSkillsList.map(ds => ds.assessmentCriteria).flat()
        };
      })
    );

    res.json(skillsWithAssignments);
  } catch (error) {
    console.error('Error fetching skills:', error);
    res.status(500).json({ message: 'Failed to fetch skills' });
  }
});

// Get all departments
router.get('/departments', async (req, res) => {
  try {
    const allDepartments = await db.select().from(departments);
    console.log('Fetched departments:', allDepartments);
    res.json(allDepartments);
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ message: 'Failed to fetch departments' });
  }
});

// Get roles for a department
router.get('/departments/:departmentId/roles', async (req, res) => {
  try {
    const { departmentId } = req.params;
    const departmentIdNum = parseInt(departmentId);

    if (isNaN(departmentIdNum)) {
      console.error('Invalid department ID:', departmentId);
      return res.status(400).json({ message: 'Invalid department ID' });
    }

    console.log('Fetching roles for department:', departmentIdNum);

    const departmentRoles = await db
      .select({
        id: roles.id,
        name: roles.name,
        description: roles.description,
        departmentId: roles.departmentId,
      })
      .from(roles)
      .where(eq(roles.departmentId, departmentIdNum));

    console.log('Found roles for department:', departmentRoles);

    if (!departmentRoles || departmentRoles.length === 0) {
      console.log('No roles found for department:', departmentIdNum);
      return res.json([]);
    }

    res.json(departmentRoles);
  } catch (error) {
    console.error('Error fetching department roles:', error);
    res.status(500).json({ message: 'Failed to fetch roles' });
  }
});

// Add new skill with framework data
router.post('/skills', async (req, res) => {
  try {
    const { name, description, definition, competencyArea } = req.body;

    // First, ensure we have the competency area
    let [existingCompetency] = await db.select()
      .from(competencyAreas)
      .where(eq(competencyAreas.name, competencyArea));

    if (!existingCompetency) {
      [existingCompetency] = await db.insert(competencyAreas)
        .values({
          name: competencyArea,
          description: `${competencyArea} competency area`,
        })
        .returning();
    }

    // Create the skill
    const [skill] = await db.insert(skills)
      .values({
        name,
        description,
        definition,
        level: 1,
        prerequisites: [],
        learningOutcomes: [],
        assessmentCriteria: {
          criteria: [],
          minimumScore: 0,
          evaluationMethods: [],
        },
      })
      .returning();

    res.json({
      ...skill,
      competencyArea,
      proficiencyLevel: 'Foundational',
      assessmentCriteria: 'Demonstrates basic understanding',
      assignments: [],
    });
  } catch (error) {
    console.error('Error creating skill:', error);
    res.status(500).json({ message: 'Failed to create skill' });
  }
});

// Add role assignment to skill
router.post('/skills/:id/assignments', async (req, res) => {
  try {
    const { id } = req.params;
    const { departmentId, roleId, competencyArea } = req.body;

    console.log('Received assignment request:', {
      skillId: id,
      departmentId,
      roleId,
      competencyArea
    });

    if (!departmentId || !roleId || !competencyArea) {
      console.error('Missing required fields:', { departmentId, roleId, competencyArea });
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // First get any existing framework entries for this skill
    const existingFrameworks = await db.select({
      competencyAreaId: competencyAreas.id,
      competencyName: competencyAreas.name,
      proficiencyLevel: skillFramework.proficiencyLevel,
      assessmentCriteria: skillFramework.assessmentCriteria,
    })
      .from(skillFramework)
      .where(eq(skillFramework.skillId, parseInt(id)))
      .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
      .limit(1);

    console.log('Existing framework entries:', existingFrameworks);

    // Get or create competency area
    let [existingCompetency] = await db.select()
      .from(competencyAreas)
      .where(eq(competencyAreas.name, competencyArea));

    if (!existingCompetency) {
      [existingCompetency] = await db.insert(competencyAreas)
        .values({
          name: competencyArea,
          description: `${competencyArea} competency area`,
        })
        .returning();
      console.log('Created new competency area:', existingCompetency);
    }

    // Check if assignment already exists
    const existingAssignment = await db.select()
      .from(skillFramework)
      .where(and(
        eq(skillFramework.skillId, parseInt(id)),
        eq(skillFramework.departmentId, parseInt(departmentId)),
        eq(skillFramework.roleId, parseInt(roleId)),
        eq(skillFramework.competencyAreaId, existingCompetency.id)
      ));

    if (existingAssignment.length > 0) {
      console.log('Assignment already exists');
      return res.status(400).json({ message: 'Assignment already exists' });
    }

    // Use values from existing framework entries if available
    const existingFramework = existingFrameworks[0];
    const proficiencyLevel = existingFramework?.proficiencyLevel || 'Foundational';
    const assessmentCriteria = existingFramework?.assessmentCriteria || 'Demonstrates basic understanding';

    console.log('Using values:', {
      proficiencyLevel,
      assessmentCriteria,
      competencyAreaId: existingCompetency.id
    });

    // Create the assignment
    await db.insert(skillFramework).values({
      departmentId: parseInt(departmentId),
      roleId: parseInt(roleId),
      competencyAreaId: existingCompetency.id,
      skillId: parseInt(id),
      proficiencyLevel,
      assessmentCriteria,
    });

    console.log('Successfully created assignment');
    res.json({ success: true });
  } catch (error) {
    console.error('Error adding skill assignment:', error);
    res.status(500).json({
      message: 'Failed to add skill assignment',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});


// Get relevant skills for a specific user based on their department and role
router.get('/users/:userId/relevant-skills', async (req, res) => {
  try {
    const { userId } = req.params;

    // First, get the user's department and role from their profile
    const [userProfile] = await db
      .select({
        department: sql<string>`hrms_profiles.department`,
        jobTitle: sql<string>`hrms_profiles.job_title`
      })
      .from(sql.raw('hrms_profiles'))
      .where(sql`hrms_profiles.user_id = ${userId}`);

    if (!userProfile) {
      return res.status(404).json({ message: 'User profile not found' });
    }

    console.log('Found user profile:', userProfile);

    // Get department ID based on name
    const [departmentInfo] = await db
      .select()
      .from(departments)
      .where(eq(departments.name, userProfile.department));

    if (!departmentInfo) {
      console.log('Department not found:', userProfile.department);
      return res.json([]);
    }

    // Get role ID based on name and department
    const [roleInfo] = await db
      .select()
      .from(roles)
      .where(and(
        eq(roles.name, userProfile.jobTitle),
        eq(roles.departmentId, departmentInfo.id)
      ));

    if (!roleInfo) {
      console.log('Role not found:', userProfile.jobTitle);
      return res.json([]);
    }

    // Get skills mapped to this department and role
    const relevantSkills = await db
      .select({
        id: skills.id,
        name: skills.name,
        description: skills.description,
        level: skills.level,
        category: competencyAreas.name,
        prerequisites: skills.prerequisites,
        learningOutcomes: skills.learningOutcomes,
        assessmentCriteria: skills.assessmentCriteria,
      })
      .from(skillFramework)
      .where(and(
        eq(skillFramework.departmentId, departmentInfo.id),
        eq(skillFramework.roleId, roleInfo.id)
      ))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id))
      .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id));

    console.log(`Found ${relevantSkills.length} relevant skills for user ${userId}`);
    res.json(relevantSkills);
  } catch (error) {
    console.error('Error fetching relevant skills:', error);
    res.status(500).json({ message: 'Failed to fetch relevant skills' });
  }
});

// Update the filtered endpoint to prevent duplicates
router.get('/filtered', async (req, res) => {
  try {
    const { departmentId, roleId, competencyAreaId } = req.query;

    // First get distinct skills IDs for the selected filters
    const distinctSkillsQuery = db
      .selectDistinct({
        skillId: skillFramework.skillId,
      })
      .from(skillFramework)
      .where(and(
        departmentId ? eq(skillFramework.departmentId, parseInt(departmentId as string)) : undefined,
        roleId ? eq(skillFramework.roleId, parseInt(roleId as string)) : undefined,
        competencyAreaId ? eq(skillFramework.competencyAreaId, parseInt(competencyAreaId as string)) : undefined
      ));

    const distinctSkills = await distinctSkillsQuery;

    if (distinctSkills.length === 0) {
      return res.json([]);
    }

    // Then get full skill details for these distinct skills
    const query = db
      .select({
        id: skills.id,
        name: skills.name,
        definition: skills.definition,
        departmentId: departments.id,
        departmentName: departments.name,
        roleId: roles.id,
        roleName: roles.name,
        competencyAreaId: competencyAreas.id,
        competencyAreaName: competencyAreas.name,
        proficiencyLevel: skillFramework.proficiencyLevel,
      })
      .from(skills)
      .innerJoin(
        skillFramework,
        and(
          eq(skillFramework.skillId, skills.id),
          departmentId ? eq(skillFramework.departmentId, parseInt(departmentId as string)) : undefined,
          roleId ? eq(skillFramework.roleId, parseInt(roleId as string)) : undefined,
          competencyAreaId ? eq(skillFramework.competencyAreaId, parseInt(competencyAreaId as string)) : undefined
        )
      )
      .innerJoin(departments, eq(skillFramework.departmentId, departments.id))
      .innerJoin(roles, eq(skillFramework.roleId, roles.id))
      .innerJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
      .where(sql`${skills.id} IN ${sql.placeholder('skillIds')}`, {
        skillIds: distinctSkills.map(s => s.skillId)
      })
      .orderBy(skills.name);

    const results = await query;

    const transformedFramework = results.map(result => ({
      department: {
        id: result.departmentId,
        name: result.departmentName,
      },
      role: {
        id: result.roleId,
        name: result.roleName,
      },
      competencyArea: {
        id: result.competencyAreaId,
        name: result.competencyAreaName,
      },
      skill: {
        id: result.id,
        name: result.name,
        definition: result.definition,
      },
      proficiencyLevel: result.proficiencyLevel,
    }));

    console.log('Unique skills found:', transformedFramework.length);
    res.json(transformedFramework);

  } catch (error) {
    console.error('Error fetching filtered framework:', error);
    res.status(500).json({ message: 'Failed to fetch filtered framework' });
  }
});

// Add new endpoint for managing detailed skills
router.post('/detailed-skills', async (req, res) => {
  try {
    const { skillId, name, description, proficiencyLevels, assessmentCriteria } = req.body;

    const [detailedSkill] = await db.insert(detailedSkills)
      .values({
        skillId: parseInt(skillId),
        name,
        description,
        proficiencyLevels,
        assessmentCriteria,
      })
      .returning();

    res.json(detailedSkill);
  } catch (error) {
    console.error('Error creating detailed skill:', error);
    res.status(500).json({ message: 'Failed to create detailed skill' });
  }
});

// Update detailed skills endpoint to return all details for a specific skill
router.get('/skills/:skillId/detailed', async (req, res) => {
  try {
    const { skillId } = req.params;

    const detailedSkillsList = await db
      .select({
        id: detailedSkills.id,
        name: detailedSkills.name,
        description: detailedSkills.description,
        proficiencyLevels: detailedSkills.proficiencyLevels,
        assessmentCriteria: detailedSkills.assessmentCriteria,
      })
      .from(detailedSkills)
      .where(eq(detailedSkills.skillId, parseInt(skillId)))
      .orderBy(detailedSkills.name);

    console.log(`Found ${detailedSkillsList.length} detailed skills for skill ${skillId}`);
    res.json(detailedSkillsList);
  } catch (error) {
    console.error('Error fetching detailed skills:', error);
    res.status(500).json({ message: 'Failed to fetch detailed skills' });
  }
});

// Export CSV endpoint
router.get('/skill-framework/export', async (req, res) => {
  try {
    console.log('Starting CSV export...');

    const result = await db.execute(sql`
      SELECT
        d.name as department,
        r.name as role,
        ca.name as competency_area,
        s.name as skill_name,
        s.description as skill_description,
        s.definition as skill_definition,
        s.level as skill_level,
        sf.proficiency_level,
        sf.assessment_criteria as framework_assessment_criteria,
        ds.name as detailed_skill_name,
        ds.description as detailed_skill_description,
        ds.proficiency_levels::text as proficiency_levels,
        ds.assessment_criteria::text as detailed_assessment_criteria
      FROM skill_framework sf
      JOIN departments d ON sf.department_id = d.id
      JOIN roles r ON sf.role_id = r.id
      JOIN competency_areas ca ON sf.competency_area_id = ca.id
      JOIN skills s ON sf.skill_id = s.id
      LEFT JOIN detailed_skills ds ON s.id = ds.skill_id
      ORDER BY d.name, r.name, ca.name, s.name, ds.name
    `);

    console.log('Query executed, rows:', result.rows?.length);

    if (!result.rows || result.rows.length === 0) {
      console.log('No data found');
      return res.status(404).json({ message: 'No data found' });
    }

    const rows = result.rows;
    console.log('Sample row:', JSON.stringify(rows[0], null, 2));

        // Prepare CSV content
    const headers = [
      'Department',
      'Role',
      'Competency Area',
      'SkillName',
      'Skill Description',
      'Skill Definition',
      'Skill Level',
      'Proficiency Level',
      'Framework Assessment Criteria',
      'Detailed Skill Name',
      'Detailed Skill Description',
      'Proficiency Levels',
      'Assessment Criteria'
    ];

    let csvContent = headers.join(',') + '\n';

    for (const row of rows) {
      const values = [
        row.department,
        row.role,
        row.competency_area,
        row.skill_name,
        (row.skill_description || '').replace(/[\n\r,\"]/g, ' '),
        (row.skill_definition || '').replace(/[\n\r,\"]/g, ' '),
        row.skill_level,
        row.proficiency_level,
        (row.framework_assessment_criteria || '').replace(/[\n\r,\"]/g, ' '),
        row.detailed_skill_name || '',
        (row.detailed_skill_description || '').replace(/[\n\r,\"]/g, ' '),
        row.proficiency_levels || '',
        row.detailed_assessment_criteria || ''
      ];

      csvContent += values.map(value => `"${(value || '').toString().replace(/"/g, '""')}"`).join(',') + '\n';
    }

    // Set response headers
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="skill_framework.csv"');
    res.setHeader('Content-Length', Buffer.byteLength(csvContent));

    // Send the CSV content
    res.send(csvContent);
    console.log('CSV export completed successfully');

  } catch (error) {
    console.error('Error exporting framework to CSV:', error);
    res.status(500).json({
      message: 'Failed to export framework to CSV',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Export combined skill framework data as CSV
router.get('/export-combined', async (req, res) => {
  try {
    console.log('Starting combined CSV export...');

    const result = await db.execute(sql`
      WITH enriched_data AS (
        SELECT
          ca.name as competency_area,
          ca.description as competency_description,
          s.name as skill_name,
          s.description as skill_description,
          s.definition as skill_definition,
          s.level as skill_level,
          s.prerequisites as skill_prerequisites,
          s.learning_outcomes as skill_learning_outcomes,
          s.assessment_criteria as skill_assessment_criteria,
          sf.proficiency_level as framework_proficiency_level,
          sf.assessment_criteria as framework_assessment_criteria,
          ds.name as detailed_skill_name,
          ds.description as detailed_skill_description,
          ds.proficiency_levels::text as detailed_proficiency_levels,
          ds.assessment_criteria::text as detailed_assessment_criteria
        FROM competency_areas ca
        LEFT JOIN skill_framework sf ON ca.id = sf.competency_area_id
        LEFT JOIN skills s ON sf.skill_id = s.id
        LEFT JOIN detailed_skills ds ON s.id = ds.skill_id
        ORDER BY
          ca.name,
          s.name,
          ds.name
      )
      SELECT * FROM enriched_data
    `);

    console.log('Query executed, rows:', result.rows?.length);

    if (!result.rows || result.rows.length === 0) {
      console.log('No data found');
      return res.status(404).json({ message: 'No data found' });
    }

    const rows = result.rows;
    console.log('Sample row:', JSON.stringify(rows[0], null, 2));

    // Define CSV headers
    const headers = [
      'Competency Area',
      'Competency Description',
      'Skill Name',
      'Skill Description',
      'Skill Definition',
      'Skill Level',
      'Skill Prerequisites',
      'Learning Outcomes',
      'Skill Assessment Criteria',
      'Framework Proficiency Level',
      'Framework Assessment Criteria',
      'Detailed Skill Name',
      'Detailed Skill Description',
      'Detailed Proficiency Levels',
      'Detailed Assessment Criteria'
    ];

    let csvContent = headers.join(',') + '\n';

    // Process each row
    for (const row of rows) {
      const processValue = (value: any): string => {
        if (!value) return '';
        if (typeof value === 'object') return JSON.stringify(value);
        return String(value).replace(/[\n\r,\"]/g, ' ');
      };

      const rowValues = [
        row.competency_area,
        row.competency_description,
        row.skill_name,
        row.skill_description,
        row.skill_definition,
        row.skill_level,
        processValue(row.skill_prerequisites),
        processValue(row.skill_learning_outcomes),
        processValue(row.skill_assessment_criteria),
        row.framework_proficiency_level,
        row.framework_assessment_criteria,
        row.detailed_skill_name,
        row.detailed_skill_description,
        row.detailed_proficiency_levels,
        row.detailed_assessment_criteria
      ].map(value => `"${String(value || '').replace(/"/g, '""')}"`);

      csvContent += rowValues.join(',') + '\n';
    }

    // Set response headers
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="combined_skill_framework.csv"');
    res.setHeader('Content-Length', Buffer.byteLength(csvContent));

    // Send the CSV content
    res.send(csvContent);
    console.log('Combined CSV export completed successfully');

  } catch (error) {
    console.error('Error exporting combined framework to CSV:', error);
    res.status(500).json({
      message: 'Failed to export combined framework to CSV',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get departments with roles
router.get('/departments/with-roles', async (req, res) => {
  try {
    const departmentsWithRoles = await db
      .select({
        id: departments.id,
        name: departments.name,
        description: departments.description,
        roles: sql<Role[]>`json_agg(
          json_build_object(
            'id', ${roles.id},
            'name', ${roles.name},
            'description', ${roles.description},
            'departmentId', ${roles.departmentId}
          )
        )`
      })
      .from(departments)
      .leftJoin(roles, eq(departments.id, roles.departmentId))
      .groupBy(departments.id, departments.name, departments.description)
      .orderBy(departments.name);

    // Clean up the roles array for departments with no roles
    const cleanedDepartments = departmentsWithRoles.map(dept => ({
      ...dept,
      roles: dept.roles[0] === null ? [] : dept.roles
    }));

    res.json(cleanedDepartments);
  } catch (error) {
    console.error('Error fetching departments with roles:', error);
    res.status(500).json({ message: 'Failed to fetch departments with roles' });
  }
});

// Get skills for each role
router.get('/role-skills', async (req, res) => {
  try {
    const roleSkills = await db
      .select({
        roleId: roles.id,
        skills: sql<any[]>`json_agg(
          distinct jsonb_build_object(
            'id', ${skills.id},
            'name', ${skills.name},
            'definition', ${skills.definition}
          )
        )`
      })
      .from(skillFramework)
      .innerJoin(roles, eq(skillFramework.roleId, roles.id))
      .innerJoin(skills, eq(skillFramework.skillId, skills.id))
      .groupBy(roles.id);

    // Transform into a map of roleId -> skills
    const roleSkillsMap = roleSkills.reduce((acc, { roleId, skills }) => {
      acc[roleId] = {
        skillCount: skills.length,
        skills: skills
      };
      return acc;
    }, {});

    res.json(roleSkillsMap);
  } catch (error) {
    console.error('Error fetching role skills:', error);
    res.status(500).json({ message: 'Failed to fetch role skills' });
  }
});

// Add new endpoint for role details
router.get('/roles/:id', async (req, res) => {
  try {
    const roleId = parseInt(req.params.id);

    // Get role with department info
    const [roleData] = await db
      .select({
        id: roles.id,
        name: roles.name,
        description: roles.description,
        department: {
          id: departments.id,
          name: departments.name,
        },
      })
      .from(roles)
      .leftJoin(departments, eq(roles.departmentId, departments.id))
      .where(eq(roles.id, roleId));

    if (!roleData) {
      return res.status(404).json({ message: 'Role not found' });
    }

    // Get skills for this role
    const roleSkills = await db
      .select({
        id: skills.id,
        name: skills.name,
        definition: skills.definition,
        category: competencyAreas.name,
      })
      .from(skillFramework)
      .where(eq(skillFramework.roleId, roleId))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id))
      .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id));

    // Get employees with this role from hrms_profiles
    const employeesResult = await db
      .execute(sql`
        SELECT DISTINCT
          u.id,
          NULLIF(TRIM(CONCAT(
            COALESCE(hp.first_name, ''),
            CASE WHEN hp.first_name IS NOT NULL AND hp.last_name IS NOT NULL THEN ' ' ELSE '' END,
            COALESCE(hp.last_name, '')
          )), '') as name,
          u.email
        FROM users u
        INNER JOIN hrms_profiles hp ON hp.user_id = u.id
        WHERE LOWER(hp.job_title) = LOWER(${roleData.name})
        AND LOWER(hp.department) = LOWER(${roleData.department.name})
      `);

    // Combine all data
    const roleDetails = {
      ...roleData,
      skills: roleSkills,
      employees: employeesResult.rows.map(emp => ({
        id: emp.id,
        name: emp.name || 'Unknown',
        email: emp.email
      })),
    };

    res.json(roleDetails);
  } catch (error) {
    console.error('Error fetching role details:', error);
    res.status(500).json({
      message: 'Failed to fetch role details',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get departments with roles
router.get('/departments/with-roles', async (req, res) => {
  try {
    const departmentsWithRoles = await db
      .select({
        id: departments.id,
        name: departments.name,
        description: departments.description,
        roles: sql<Role[]>`json_agg(
          json_build_object(
            'id', ${roles.id},
            'name', ${roles.name},
            'description', ${roles.description},
            'departmentId', ${roles.departmentId}
          )
        )`
      })
      .from(departments)
      .leftJoin(roles, eq(departments.id, roles.departmentId))
      .groupBy(departments.id, departments.name, departments.description)
      .orderBy(departments.name);

    // Clean up the roles array for departments with no roles
    const cleanedDepartments = departmentsWithRoles.map(dept => ({
      ...dept,
      roles: dept.roles[0] === null ? [] : dept.roles
    }));

    res.json(cleanedDepartments);
  } catch (error) {
    console.error('Error fetching departments with roles:', error);
    res.status(500).json({ message: 'Failed to fetch departments with roles' });
  }
});

// Get skills for each role
router.get('/role-skills', async (req, res) => {
  try {
    const roleSkills = await db
      .select({
        roleId: roles.id,
        skills: sql<any[]>`json_agg(
          distinct jsonb_build_object(
            'id', ${skills.id},
            'name', ${skills.name},
            'definition', ${skills.definition}
          )
        )`
      })
      .from(skillFramework)
      .innerJoin(roles, eq(skillFramework.roleId, roles.id))
      .innerJoin(skills, eq(skillFramework.skillId, skills.id))
      .groupBy(roles.id);

    // Transform into a map of roleId -> skills
    const roleSkillsMap = roleSkills.reduce((acc, { roleId, skills }) => {
      acc[roleId] = {
        skillCount: skills.length,
        skills: skills
      };
      return acc;
    }, {});

    res.json(roleSkillsMap);
  } catch (error) {
    console.error('Error fetching role skills:', error);
    res.status(500).json({ message: 'Failed to fetch role skills' });
  }
});

// Get skills for each role
router.get('/role-skills', async (req, res) => {
  try {
    console.log('Fetching role skills mapping...');
    const roleSkills = await db
      .select({
        roleId: roles.id,
        skills: sql<any[]>`json_agg(
          distinct jsonb_build_object(
            'id', ${skills.id},
            'name', ${skills.name},
            'definition', ${skills.definition}
          )
        )`
      })
      .from(skillFramework)
      .innerJoin(roles, eq(skillFramework.roleId, roles.id))
      .innerJoin(skills, eq(skillFramework.skillId, skills.id))
      .groupBy(roles.id);

    // Transform into a map of roleId -> skills
    const roleSkillsMap = roleSkills.reduce((acc, { roleId, skills }) => {
      // Convert possible null values to empty arrays
      const skillsArray = skills || [];
      acc[roleId] = {
        skillCount: skillsArray.length,
        skills: skillsArray
      };
      return acc;
    }, {});

    console.log(`Found skills for ${roleSkills.length} roles`);
    res.json(roleSkillsMap);
  } catch (error) {
    console.error('Error fetching role skills:', error);
    res.status(500).json({ message: 'Failed to fetch role skills' });
  }
});

export { router as skillFrameworkRouter };