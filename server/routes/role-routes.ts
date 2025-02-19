import express from 'express';
import { analyzeJobDescription } from '../services/openai-service';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { roles, departments } from '@shared/schema';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Test endpoint for debugging OpenAI integration
router.post('/roles/test-analysis', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { jobDescription } = req.body;

    if (!jobDescription || typeof jobDescription !== 'string') {
      return res.status(400).json({ error: 'Valid job description is required' });
    }

    // Log the input
    console.log('\n--- Test Analysis Input ---');
    console.log('Job Description:', jobDescription);

    // Get the OpenAI response
    const analysis = await analyzeJobDescription(jobDescription);

    // Log the output
    console.log('\n--- Test Analysis Output ---');
    console.log('OpenAI Response:', JSON.stringify(analysis, null, 2));

    return res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    console.error('\n--- Test Analysis Error ---');
    console.error('Error:', error);
    return res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Failed to analyze job description',
      details: error instanceof Error ? error.stack : undefined
    });
  }
});

// Existing analyze endpoint
router.post('/roles/analyze-job-description', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { jobDescription } = req.body;

    if (!jobDescription || typeof jobDescription !== 'string') {
      return res.status(400).json({ error: 'Valid job description is required' });
    }

    console.log('Analyzing job description:', jobDescription);
    const analysis = await analyzeJobDescription(jobDescription);
    console.log('Analysis result:', analysis);

    return res.json(analysis);
  } catch (error) {
    console.error('Error analyzing job description:', error);
    return res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Failed to analyze job description'
    });
  }
});

router.post('/roles/project', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, departmentId } = req.body;

    if (!name || !description || !departmentId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Verify department exists
    const department = await db.query.departments.findFirst({
      where: eq(departments.id, departmentId)
    });

    if (!department) {
      return res.status(404).json({ error: 'Department not found' });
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
    return res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Failed to create project role' 
    });
  }
});

export default router;