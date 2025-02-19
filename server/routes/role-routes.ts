import express from 'express';
import { analyzeJobDescription } from '../services/openai-service';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { roles, departments } from '@shared/schema';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Debug middleware for role routes
router.use((req, res, next) => {
  console.log('[Role Routes] Incoming request:', {
    method: req.method,
    path: req.path,
    fullUrl: req.originalUrl,
    body: req.body,
    query: req.query,
    params: req.params
  });
  next();
});

// Set JSON content type for all responses
router.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json');
  next();
});

// Get all roles
router.get('/', async (req, res) => {
  try {
    console.log('[Role Routes] Fetching all roles');
    const allRoles = await db.query.roles.findMany({
      with: {
        department: true
      }
    });
    console.log('[Role Routes] Found roles:', allRoles.length);
    return res.json({
      success: true,
      data: allRoles
    });
  } catch (error) {
    console.error('[Role Routes] Error fetching roles:', error);
    return res.status(500).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch roles' 
    });
  }
});

// Test endpoint for job description analysis - support both GET and POST
router.route('/analyze-job-description/test')
  .get(async (req, res) => {
    try {
      console.log('[Role Routes] Test endpoint hit (GET) - analyzing job description');
      const jobDescription = `The Data Scientist / Sr. Data Scientist will play a critical role in driving data-driven decision-making for our clients. This role involves leveraging advanced analytics, machine learning, and AI techniques on pharmaceutical industry datasets—such as sales, claims, and payer datasets from different sources to uncover actionable insights and support strategic business decisions.

A successful candidate should have a strong background in the biopharma and/or healthcare industry, with proven experience in statistical modeling, predictive analytics, and managing complex data science projects. The candidate should be proactive, with a track record of generating impactful insights and delivering data-driven solutions to clients.

The ideal candidate will be adept at building and deploying machine learning models, developing algorithms, and working with large datasets in a Data Lake environment. They should be capable of integrating, harmonizing, and transforming raw data into predictive models and analytical solutions.`;

      console.log('[Role Routes] Calling OpenAI service...');
      const analysis = await analyzeJobDescription(jobDescription);
      console.log('[Role Routes] Analysis completed:', analysis);

      return res.json({
        success: true,
        data: analysis
      });
    } catch (error) {
      console.error('[Role Routes] Error in test analysis:', error);
      return res.status(500).json({ 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze job description'
      });
    }
  })
  .post(async (req, res) => {
    try {
      console.log('[Role Routes] Test endpoint hit (POST) - analyzing job description');
      const jobDescription = req.body.jobDescription || `The Data Scientist / Sr. Data Scientist will play a critical role in driving data-driven decision-making for our clients. This role involves leveraging advanced analytics, machine learning, and AI techniques on pharmaceutical industry datasets—such as sales, claims, and payer datasets from different sources to uncover actionable insights and support strategic business decisions.

A successful candidate should have a strong background in the biopharma and/or healthcare industry, with proven experience in statistical modeling, predictive analytics, and managing complex data science projects. The candidate should be proactive, with a track record of generating impactful insights and delivering data-driven solutions to clients.

The ideal candidate will be adept at building and deploying machine learning models, developing algorithms, and working with large datasets in a Data Lake environment. They should be capable of integrating, harmonizing, and transforming raw data into predictive models and analytical solutions.`;

      console.log('[Role Routes] Calling OpenAI service...');
      const analysis = await analyzeJobDescription(jobDescription);
      console.log('[Role Routes] Analysis completed:', analysis);

      return res.json({
        success: true,
        data: analysis
      });
    } catch (error) {
      console.error('[Role Routes] Error in test analysis:', error);
      return res.status(500).json({ 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze job description'
      });
    }
  });


// Original endpoints with improved error handling
router.post('/analyze-job-description', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { jobDescription } = req.body;

    if (!jobDescription || typeof jobDescription !== 'string') {
      return res.status(400).json({ 
        success: false,
        error: 'Valid job description is required' 
      });
    }

    console.log('[Role Routes] Analyzing job description:', jobDescription);
    const analysis = await analyzeJobDescription(jobDescription);
    console.log('[Role Routes] Analysis result:', analysis);

    return res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    console.error('[Role Routes] Error analyzing job description:', error);
    return res.status(500).json({ 
      success: false,
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Failed to analyze job description'
    });
  }
});

router.post('/project', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, departmentId } = req.body;

    if (!name || !description || !departmentId) {
      return res.status(400).json({ 
        success: false,
        error: 'Missing required fields' 
      });
    }

    // Verify department exists
    const department = await db.query.departments.findFirst({
      where: eq(departments.id, departmentId)
    });

    if (!department) {
      return res.status(404).json({ 
        success: false,
        error: 'Department not found' 
      });
    }

    const [newRole] = await db.insert(roles).values({
      name,
      description,
      departmentId,
      isProjectRole: true
    }).returning();

    return res.json({
      success: true,
      data: newRole
    });
  } catch (error) {
    console.error('[Role Routes] Error creating project role:', error);
    return res.status(500).json({ 
      success: false,
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Failed to create project role' 
    });
  }
});

// Improved error handling middleware specific to role routes
router.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Role Routes] Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    details: err instanceof Error ? err.message : 'An unexpected error occurred'
  });
});

export default router;