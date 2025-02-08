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

export default router;