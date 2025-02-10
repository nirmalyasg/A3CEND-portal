import { Router } from 'express';
import { importSkillFramework, initializeDetailedSkills } from '../utils/skill-framework-import';
import { db } from '../db';
import { departments, roles, competencyAreas, skillFramework, skills, detailedSkills } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { sql } from 'drizzle-orm';
import path from 'path';
import { createSkillHierarchy } from '../utils/skill-breakdown';

const router = Router();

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

// Get all skills with their assignments and framework data
router.get('/skills', async (req, res) => {
  try {
    const allSkills = await db.select().from(skills);

    const skillsWithAssignments = await Promise.all(
      allSkills.map(async (skill) => {
        // First get unique department-role combinations with their primary competency area
        const uniqueAssignments = await db
          .select({
            departmentId: departments.id,
            departmentName: departments.name,
            roleId: roles.id,
            roleName: roles.name,
            competencyName: sql<string>`MAX(${competencyAreas.name})`.as('competencyName'),
          })
          .from(skillFramework)
          .where(eq(skillFramework.skillId, skill.id))
          .leftJoin(departments, eq(skillFramework.departmentId, departments.id))
          .leftJoin(roles, eq(skillFramework.roleId, roles.id))
          .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
          .groupBy(departments.id, departments.name, roles.id, roles.name)
          .having(sql`${departments.id} IS NOT NULL AND ${roles.id} IS NOT NULL`);

        // Get the primary framework entry for this skill
        const [primaryFramework] = await db
          .select({
            competencyName: competencyAreas.name,
            proficiencyLevel: skillFramework.proficiencyLevel,
            assessmentCriteria: skillFramework.assessmentCriteria,
          })
          .from(skillFramework)
          .where(eq(skillFramework.skillId, skill.id))
          .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
          .limit(1);

        // Map the unique assignments
        const assignments = uniqueAssignments.map(assignment => ({
          departmentId: assignment.departmentId,
          department: {
            id: assignment.departmentId,
            name: assignment.departmentName
          },
          roleId: assignment.roleId,
          role: {
            id: assignment.roleId,
            name: assignment.roleName
          },
          competencyArea: assignment.competencyName,
        }));

        return {
          ...skill,
          competencyArea: primaryFramework?.competencyName || 'Technical',
          proficiencyLevel: primaryFramework?.proficiencyLevel || 'Foundational',
          assessmentCriteria: primaryFramework?.assessmentCriteria || 'Demonstrates basic understanding',
          assignments: assignments,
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
    const { departmentId, roleId, competencyAreaId, skillId } = req.query;

    // First get unique skill IDs for the given filters
    let baseQuery = db
      .select({
        skillId: sql<number>`DISTINCT ON (${skills.id}) ${skills.id}`,
        departmentId: departments.id,
        roleId: roles.id,
        competencyAreaId: competencyAreas.id,
      })
      .from(skillFramework)
      .leftJoin(departments, eq(skillFramework.departmentId, departments.id))
      .leftJoin(roles, eq(skillFramework.roleId, roles.id))
      .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id));

    // Build conditions array for filtering
    const conditions = [];
    if (departmentId) conditions.push(eq(departments.id, parseInt(departmentId as string)));
    if (roleId) conditions.push(eq(roles.id, parseInt(roleId as string)));
    if (competencyAreaId) conditions.push(eq(competencyAreas.id, parseInt(competencyAreaId as string)));
    if (skillId) conditions.push(eq(skills.id, parseInt(skillId as string)));

    // Apply conditions
    if (conditions.length > 0) {
      baseQuery = baseQuery.where(and(...conditions));
    }

    // Get unique skill IDs first
    const uniqueSkillIds = await baseQuery;

    // Now get full details for these unique skills
    const framework = await Promise.all(
      uniqueSkillIds.map(async ({ skillId, departmentId, roleId, competencyAreaId }) => {
        const [details] = await db
          .select({
            departmentName: departments.name,
            roleName: roles.name,
            competencyName: competencyAreas.name,
            skillName: skills.name,
            skillDefinition: skills.definition,
            proficiencyLevel: skillFramework.proficiencyLevel,
            assessmentCriteria: skillFramework.assessmentCriteria,
          })
          .from(skillFramework)
          .where(and(
            eq(skillFramework.skillId, skillId),
            eq(skillFramework.departmentId, departmentId),
            eq(skillFramework.roleId, roleId),
            eq(skillFramework.competencyAreaId, competencyAreaId)
          ))
          .leftJoin(departments, eq(skillFramework.departmentId, departments.id))
          .leftJoin(roles, eq(skillFramework.roleId, roles.id))
          .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
          .leftJoin(skills, eq(skillFramework.skillId, skills.id));

        return {
          department: {
            id: departmentId,
            name: details.departmentName,
          },
          role: {
            id: roleId,
            name: details.roleName,
          },
          competencyArea: {
            id: competencyAreaId,
            name: details.competencyName,
          },
          skill: {
            id: skillId,
            name: details.skillName,
            definition: details.skillDefinition,
          },
          proficiencyLevel: details.proficiencyLevel,
          assessmentCriteria: details.assessmentCriteria,
        };
      })
    );

    console.log('Unique framework entries:', framework.length);
    res.json(framework);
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

// Add new endpoint to fetch detailed skills for a specific skill
router.get('/skills/:skillId/detailed', async (req, res) => {
  try {
    const { skillId } = req.params;

    const detailedSkillsList = await db
      .select()
      .from(detailedSkills)
      .where(eq(detailedSkills.skillId, parseInt(skillId)))
      .where(eq(detailedSkills.isActive, true));

    res.json(detailedSkillsList);
  } catch (error) {
    console.error('Error fetching detailed skills:', error);
    res.status(500).json({ message: 'Failed to fetch detailed skills' });
  }
});

export { router as skillFrameworkRouter };