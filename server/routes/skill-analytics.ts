import express from 'express';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { users, userSkills, skills } from '@shared/schema';
import { analyzeSkillGaps } from '../utils/openai';

const router = express.Router();

router.get('/users/:userId/skill-gap-analysis', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);

    // Get user's role and department
    const [user] = await db.select()
      .from(users)
      .where(eq(users.id, userId));

    if (!user || !user.roleId) {
      return res.status(404).json({ error: 'User or role not found' });
    }

    // Get framework skills for user's role
    const frameworkSkills = await db.select()
      .from(skills)
      .where(eq(skills.roleId, user.roleId));

    // Get user's extracted skills from resume
    const [userProfile] = await db.select()
      .from(users)
      .where(eq(users.id, userId));

    if (!userProfile?.extractedSkills || userProfile.extractedSkills.length === 0) {
      return res.status(404).json({ error: 'No extracted skills found. Please upload your resume first.' });
    }

    // Analyze skill gaps using OpenAI
    const analysis = await analyzeSkillGaps(
      frameworkSkills.map(skill => ({
        name: skill.name,
        description: skill.description
      })),
      userProfile.extractedSkills
    );

    res.json(analysis);
  } catch (error) {
    console.error('Error in skill gap analysis:', error);
    res.status(500).json({ error: 'Failed to analyze skill gaps' });
  }
});

export default router;
