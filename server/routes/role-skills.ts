import { Router } from 'express';
import { db } from '../db';
import { roles, skillFramework, skills } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { sql } from 'drizzle-orm';

const router = Router();

// Get skills for each role
router.get('/', async (req, res) => {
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

export { router as roleSkillsRouter };