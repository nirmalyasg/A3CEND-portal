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
          assignments,
          competencyArea: primaryCompetency,
          detailedSkills: detailedSkillsList
        };
      })
    );

    console.log('Fetched skills with assignments:', skillsWithAssignments.length);
    res.json(skillsWithAssignments);
  } catch (error) {
    console.error('Error fetching skills with assignments:', error);
    res.status(500).json({ message: 'Failed to fetch skills' });
  }
});

// Role skills mapping is now handled by server/routes/role-skills.ts

export { router as skillFrameworkRouter };