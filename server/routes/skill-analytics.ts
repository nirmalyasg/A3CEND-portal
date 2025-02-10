import express from 'express';
import { db } from '../db';
import { eq, and } from 'drizzle-orm';
import { users, hrmsProfiles, departments, roles, skillFramework, skills } from '@shared/schema';
import { analyzeSkillGaps } from '../utils/openai';

const skillAnalyticsRouter = express.Router();

// Middleware to ensure JSON responses
skillAnalyticsRouter.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json');
  next();
});

skillAnalyticsRouter.get('/users/:userId/skill-gap-analysis', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid user ID' 
      });
    }

    console.log('Starting skill gap analysis for user:', userId);

    // Get user's HRMS profile
    const [userProfile] = await db
      .select()
      .from(hrmsProfiles)
      .where(eq(hrmsProfiles.userId, userId));

    if (!userProfile) {
      return res.status(404).json({ 
        success: false,
        error: 'User profile not found' 
      });
    }

    if (!userProfile.extractedSkills || userProfile.extractedSkills.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'No extracted skills found. Please upload your resume first.' 
      });
    }

    if (!userProfile.department || !userProfile.jobTitle) {
      return res.status(404).json({ 
        success: false,
        error: 'Department or job title information missing' 
      });
    }

    // Get department ID
    const [departmentInfo] = await db
      .select()
      .from(departments)
      .where(eq(departments.name, userProfile.department));

    if (!departmentInfo) {
      return res.status(404).json({ 
        success: false,
        error: 'Department information not found' 
      });
    }

    // Get role ID
    const [roleInfo] = await db
      .select()
      .from(roles)
      .where(and(
        eq(roles.name, userProfile.jobTitle),
        eq(roles.departmentId, departmentInfo.id)
      ));

    if (!roleInfo) {
      return res.status(404).json({ 
        success: false,
        error: 'Role information not found' 
      });
    }

    // Get framework skills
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
      return res.status(404).json({ 
        success: false,
        error: 'No framework skills found for your role' 
      });
    }

    console.log('Starting OpenAI analysis with:', {
      frameworkSkillsCount: frameworkSkills.length,
      userSkillsCount: userProfile.extractedSkills.length
    });

    try {
      // Analyze skill gaps
      const analysis = await analyzeSkillGaps(
        frameworkSkills.map(skill => ({
          name: skill.name || '',
          description: skill.description || skill.definition || skill.name || ''
        })),
        userProfile.extractedSkills
      );

      console.log('Analysis completed successfully');
      return res.json({
        success: true,
        data: analysis
      });

    } catch (openaiError) {
      console.error('OpenAI analysis error:', openaiError);
      return res.status(500).json({
        success: false,
        error: 'OpenAI analysis failed',
        details: openaiError instanceof Error ? openaiError.message : 'Unknown error'
      });
    }

  } catch (error) {
    console.error('Error in skill gap analysis:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to analyze skill gaps',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Error handling middleware
skillAnalyticsRouter.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error in skill analytics route:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    details: err instanceof Error ? err.message : 'Unknown error'
  });
});

export default skillAnalyticsRouter;