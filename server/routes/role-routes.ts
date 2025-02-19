import express from 'express';
import { analyzeJobDescription } from '../services/openai-service';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = express.Router();

router.post('/analyze', requireAuth, async (req, res) => {
  try {
    const { jobDescription } = req.body;

    if (!jobDescription || typeof jobDescription !== 'string') {
      return res.status(400).json({ 
        error: 'Job description is required and must be a string' 
      });
    }

    const analysis = await analyzeJobDescription(jobDescription);
    return res.json({ success: true, data: analysis });

  } catch (error: any) {
    console.error('Role analysis error:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to analyze job description' 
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