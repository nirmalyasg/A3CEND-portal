import express from 'express';
import { db } from '../db';
import { eq, and } from 'drizzle-orm';
import { users, hrmsProfiles, departments, roles, skillFramework, skills } from '@shared/schema';
import { analyzeSkillGaps } from '../utils/openai';

const router = express.Router();

router.get('/users/:userId/skill-gap-analysis', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    // Get user's HRMS profile to access extracted skills and role information
    const [userProfile] = await db
      .select()
      .from(hrmsProfiles)
      .where(eq(hrmsProfiles.userId, userId));

    if (!userProfile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    if (!userProfile.extractedSkills || userProfile.extractedSkills.length === 0) {
      return res.status(404).json({ error: 'No extracted skills found. Please upload your resume first.' });
    }

    if (!userProfile.department || !userProfile.jobTitle) {
      return res.status(404).json({ error: 'Department or job title information missing' });
    }

    // Get department ID based on name
    const [departmentInfo] = await db
      .select()
      .from(departments)
      .where(eq(departments.name, userProfile.department));

    if (!departmentInfo) {
      return res.status(404).json({ error: 'Department information not found' });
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
      return res.status(404).json({ error: 'Role information not found' });
    }

    // Get required skills from skill framework for this role and department
    const frameworkSkills = await db
      .select({
        id: skills.id,
        name: skills.name,
        description: skills.description,
        definition: skills.definition,
      })
      .from(skillFramework)
      .where(and(
        eq(skillFramework.departmentId, departmentInfo.id),
        eq(skillFramework.roleId, roleInfo.id)
      ))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id));

    if (!frameworkSkills.length) {
      return res.status(404).json({ error: 'No framework skills found for your role' });
    }

    // Analyze skill gaps using OpenAI
    const analysis = await analyzeSkillGaps(
      frameworkSkills.map(skill => ({
        name: skill.name || '',
        description: skill.description || skill.definition || skill.name || ''
      })),
      userProfile.extractedSkills
    );

    // Set proper headers
    res.setHeader('Content-Type', 'application/json');
    return res.json({
      success: true,
      ...analysis
    });

  } catch (error) {
    console.error('Error in skill gap analysis:', error);

    // Set proper headers
    res.setHeader('Content-Type', 'application/json');
    return res.status(500).json({
      success: false,
      error: 'Failed to analyze skill gaps',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;