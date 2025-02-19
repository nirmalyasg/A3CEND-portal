import express from 'express';
import { analyzeJobDescription } from '../services/openai-service';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { roles, departments, skills, skillFramework } from '@shared/schema';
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

// Get all roles with their departments
router.get('/departments/with-roles', async (req, res) => {
  try {
    console.log('[Role Routes] Fetching departments with roles');
    const departmentsWithRoles = await db.query.departments.findMany({
      with: {
        roles: true
      }
    });

    console.log('[Role Routes] Found departments:', departmentsWithRoles.length);
    return res.json(departmentsWithRoles);
  } catch (error) {
    console.error('[Role Routes] Error fetching departments with roles:', error);
    return res.status(500).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch departments with roles' 
    });
  }
});

// Get role skills aggregation
router.get('/skill-framework/role-skills', async (req, res) => {
  try {
    console.log('[Role Routes] Fetching role skills');
    const roleSkills = await db
      .select({
        roleId: roles.id,
        skillId: skills.id,
        skillName: skills.name,
        skillDefinition: skills.definition
      })
      .from(skillFramework)
      .leftJoin(roles, eq(skillFramework.roleId, roles.id))
      .leftJoin(skills, eq(skillFramework.skillId, skills.id));

    // Transform into the expected format
    const skillsByRole = roleSkills.reduce((acc, curr) => {
      if (!curr.roleId) return acc;

      if (!acc[curr.roleId]) {
        acc[curr.roleId] = {
          skillCount: 0,
          skills: []
        };
      }

      if (curr.skillId) {
        acc[curr.roleId].skillCount++;
        acc[curr.roleId].skills.push({
          id: curr.skillId,
          name: curr.skillName,
          definition: curr.skillDefinition
        });
      }

      return acc;
    }, {} as Record<number, { skillCount: number; skills: Array<{ id: number; name: string; definition: string }> }>);

    console.log('[Role Routes] Processed role skills for roles:', Object.keys(skillsByRole).length);
    return res.json(skillsByRole);
  } catch (error) {
    console.error('[Role Routes] Error fetching role skills:', error);
    return res.status(500).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch role skills' 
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