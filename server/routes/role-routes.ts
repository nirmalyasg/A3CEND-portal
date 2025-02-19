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

    if (!jobDescription || typeof jobDescription !== 'string') {
      return res.status(400).json({ error: 'Valid job description is required' });
    }

    console.log('Analyzing job description:', jobDescription.substring(0, 100) + '...');

    // Ensure OPENAI_API_KEY is set
    if (!process.env.OPENAI_API_KEY) {
      console.error('OpenAI API key is not configured');
      return res.status(500).json({ error: 'OpenAI API is not configured' });
    }

    const analysis = await analyzeJobDescription(jobDescription);
    
    //Check for valid JSON response from OpenAI API
    if (typeof analysis !== 'object' || analysis === null) {
        console.error('Invalid JSON response from OpenAI API');
        return res.status(500).json({ error: 'Invalid JSON response from OpenAI API' });
    }


    console.log('Analysis result:', JSON.stringify(analysis, null, 2));

    return res.json(analysis);
  } catch (error) {
    console.error('Error analyzing job description:', error);
    console.error('Error details:', JSON.stringify(error, null, 2));
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to analyze job description';
    const statusCode = errorMessage.includes('OpenAI API') ? 503 : 500;
    
    return res.status(statusCode).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? error : undefined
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