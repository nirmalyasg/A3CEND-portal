import { Router } from 'express';
import { importSkillFramework } from '../utils/skill-framework-import';
import { db } from '../db';
import { departments, roles, competencyAreas, skillFramework, skills } from '@shared/schema';
import { eq, and } from 'drizzle-orm';

const router = Router();

// Import skill framework from CSV
router.post('/import', async (req, res) => {
  try {
    const result = await importSkillFramework('attached_assets/Final_Competency_Framework_with_Varied_Assessment_Criteria 080225.csv');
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

// Get complete skill framework data
router.get('/complete', async (req, res) => {
  try {
    const framework = await db.select().from(skillFramework)
      .leftJoin(departments, eq(skillFramework.departmentId, departments.id))
      .leftJoin(roles, eq(skillFramework.roleId, roles.id))
      .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id));

    res.json(framework);
  } catch (error) {
    console.error('Error fetching complete skill framework:', error);
    res.status(500).json({ message: 'Failed to fetch skill framework data' });
  }
});

// Get all departments
router.get('/departments', async (req, res) => {
  const allDepartments = await db.select().from(departments);
  res.json(allDepartments);
});

// Get roles by department
router.get('/departments/:departmentId/roles', async (req, res) => {
  const { departmentId } = req.params;
  const departmentRoles = await db.select()
    .from(roles)
    .where(eq(roles.departmentId, parseInt(departmentId)));
  res.json(departmentRoles);
});

// Get skills by role and competency area
router.get('/roles/:roleId/competencies/:competencyId/skills', async (req, res) => {
  const { roleId, competencyId } = req.params;

  const skillFrameworks = await db.select()
    .from(skillFramework)
    .where(
      and(
        eq(skillFramework.roleId, parseInt(roleId)),
        eq(skillFramework.competencyAreaId, parseInt(competencyId))
      )
    );

  const skillIds = skillFrameworks.map(sf => sf.skillId);
  const roleSkills = await Promise.all(
    skillIds.map(async (id) => {
      const [skill] = await db.select()
        .from(skills)
        .where(eq(skills.id, id));

      const framework = skillFrameworks.find(sf => sf.skillId === id);
      return skill ? {
        ...skill,
        proficiencyLevel: framework?.proficiencyLevel,
        assessmentCriteria: framework?.assessmentCriteria,
      } : null;
    })
  );

  res.json(roleSkills.filter(Boolean));
});

// Get all competency areas
router.get('/competencies', async (req, res) => {
  const allCompetencies = await db.select().from(competencyAreas);
  res.json(allCompetencies);
});

// Get skill framework data by department
router.get('/departments/:departmentId/framework', async (req, res) => {
  const { departmentId } = req.params;
  try {
    const framework = await db.select()
      .from(skillFramework)
      .where(eq(skillFramework.departmentId, parseInt(departmentId)))
      .leftJoin(roles, eq(skillFramework.roleId, roles.id))
      .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id));

    res.json(framework);
  } catch (error) {
    console.error('Error fetching department skill framework:', error);
    res.status(500).json({ message: 'Failed to fetch department skill framework' });
  }
});

export default router;