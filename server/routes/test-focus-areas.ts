import express, { Request, Response } from 'express';
import { pool } from '../db';

const router = express.Router();

/**
 * Get focus areas for a specific plan
 * This is a test endpoint - not secured with authentication
 */
router.get('/plan/:planId', async (req: Request, res: Response) => {
  try {
    const planId = parseInt(req.params.planId);
    
    if (isNaN(planId)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid plan ID' 
      });
    }

    const queryText = `
      SELECT 
        id,
        title, 
        focus_areas
      FROM 
        development_plans 
      WHERE 
        id = $1
    `;
    
    const result = await pool.query(queryText, [planId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Development plan not found' 
      });
    }

    // Extract results
    const plan = result.rows[0];
    const focusAreas = plan.focus_areas || [];
    
    // Return focus areas as an array (PostgreSQL returns it as an array)
    return res.json({
      success: true,
      plan_id: plan.id,
      plan_title: plan.title,
      focusAreas: focusAreas
    });
  } catch (error) {
    console.error('Error fetching focus areas:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Error fetching focus areas' 
    });
  }
});

/**
 * List all plans with focus areas
 * This endpoint returns all plans with focus areas for debugging
 */
router.get('/all', async (req: Request, res: Response) => {
  try {
    const queryText = `
      SELECT 
        id,
        title, 
        focus_areas
      FROM 
        development_plans 
      WHERE 
        focus_areas IS NOT NULL AND 
        array_length(focus_areas, 1) > 0
    `;
    
    const result = await pool.query(queryText);
    
    const plans = result.rows.map(plan => ({
      id: plan.id,
      title: plan.title,
      focusAreas: plan.focus_areas || []
    }));
    
    return res.json({
      success: true,
      plans
    });
  } catch (error) {
    console.error('Error fetching all plans with focus areas:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Error fetching plans with focus areas' 
    });
  }
});

export default router;