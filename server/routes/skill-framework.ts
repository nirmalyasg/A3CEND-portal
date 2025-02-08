import { Router } from 'express';
import { importSkillFramework } from '../utils/skill-framework-import';
import { db } from '../db';
import { departments, roles, competencyAreas, skillFramework, skills } from '@shared/schema';
import { eq, and, sql } from 'drizzle-orm';
import path from 'path';

const router = Router();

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

// Add a new endpoint to check if data exists and import if needed
router.get('/initialize', async (req, res) => {
  try {
    // Check if we have any data
    const frameworkCount = await db.select({ count: sql<number>`count(*)` })
      .from(skillFramework);

    if (frameworkCount[0].count === 0) {
      // No data exists, trigger import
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

// Get complete skill framework data
router.get('/complete', async (req, res) => {
  try {
    const framework = await db.select({
      id: skillFramework.id,
      departmentName: departments.name,
      roleName: roles.name,
      competencyName: competencyAreas.name,
      skillName: skills.name,
      skillDefinition: skills.definition,
      proficiencyLevel: skillFramework.proficiencyLevel,
      assessmentCriteria: skillFramework.assessmentCriteria
    })
    .from(skillFramework)
    .leftJoin(departments, eq(skillFramework.departmentId, departments.id))
    .leftJoin(roles, eq(skillFramework.roleId, roles.id))
    .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
    .leftJoin(skills, eq(skillFramework.skillId, skills.id));

    res.json(framework);
  } catch (error) {
    console.error('Error fetching complete skill framework:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch skill framework data',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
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

// Get roles by department
router.get('/departments/:departmentId/roles', async (req, res) => {
  try {
    const { departmentId } = req.params;
    const departmentRoles = await db.select()
      .from(roles)
      .where(eq(roles.departmentId, parseInt(departmentId)));
    res.json(departmentRoles);
  } catch (error) {
    console.error('Error fetching department roles:', error);
    res.status(500).json({ message: 'Failed to fetch roles' });
  }
});

// Get skills by role and competency area
router.get('/roles/:roleId/competencies/:competencyId/skills', async (req, res) => {
  try {
    const { roleId, competencyId } = req.params;

    const framework = await db.select({
      skill: skills,
      proficiencyLevel: skillFramework.proficiencyLevel,
      assessmentCriteria: skillFramework.assessmentCriteria
    })
    .from(skillFramework)
    .leftJoin(skills, eq(skillFramework.skillId, skills.id))
    .where(
      and(
        eq(skillFramework.roleId, parseInt(roleId)),
        eq(skillFramework.competencyAreaId, parseInt(competencyId))
      )
    );

    const mappedSkills = framework.map(({ skill, proficiencyLevel, assessmentCriteria }) => ({
      ...skill,
      proficiencyLevel,
      assessmentCriteria,
    }));

    res.json(mappedSkills);
  } catch (error) {
    console.error('Error fetching role skills:', error);
    res.status(500).json({ message: 'Failed to fetch skills' });
  }
});

// Get all competency areas
router.get('/competencies', async (req, res) => {
  try {
    const allCompetencies = await db.select().from(competencyAreas);
    res.json(allCompetencies);
  } catch (error) {
    console.error('Error fetching competencies:', error);
    res.status(500).json({ message: 'Failed to fetch competencies' });
  }
});

// Get skill framework data by department
router.get('/departments/:departmentId/framework', async (req, res) => {
  try {
    const { departmentId } = req.params;
    console.log('Fetching framework for department:', departmentId);

    // Fetch complete framework data with all relations
    const framework = await db.select({
      id: skillFramework.id,
      departmentName: departments.name,
      roleName: roles.name,
      competencyName: competencyAreas.name,
      skillName: skills.name,
      skillDefinition: skills.definition,
      proficiencyLevel: skillFramework.proficiencyLevel,
      assessmentCriteria: skillFramework.assessmentCriteria
    })
    .from(skillFramework)
    .leftJoin(departments, eq(skillFramework.departmentId, departments.id))
    .leftJoin(roles, eq(skillFramework.roleId, roles.id))
    .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
    .leftJoin(skills, eq(skillFramework.skillId, skills.id))
    .where(eq(skillFramework.departmentId, parseInt(departmentId)));

    console.log('Retrieved framework data:', framework);
    res.json(framework);
  } catch (error) {
    console.error('Error fetching department skill framework:', error);
    res.status(500).json({ 
      message: 'Failed to fetch department skill framework',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;