import express from 'express';
import { analyzeJobDescription } from '../services/openai-service';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { roles, departments } from '@shared/schema';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = express.Router();

router.post('/roles/analyze-job-description', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { jobDescription } = req.body;
    
    if (!jobDescription) {
      return res.status(400).json({ error: 'Job description is required' });
    }

    const analysis = await analyzeJobDescription(jobDescription);
    return res.json(analysis);
  } catch (error) {
    console.error('Error analyzing job description:', error);
    return res.status(500).json({ error: 'Failed to analyze job description' });
  }
});

router.post('/roles/project', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, departmentId, isProjectRole } = req.body;

    if (!name || !description || !departmentId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const [newRole] = await db.insert(roles).values({
      name,
      description,
      departmentId,
      isProjectRole: true
    }).returning();

    return res.json(newRole);
  } catch (error) {
    console.error('Error creating project role:', error);
    return res.status(500).json({ error: 'Failed to create project role' });
  }
});

export default router;
