/**
 * Direct test endpoint to verify the focus areas array parsing
 */
import { Router, Request, Response } from 'express';
import { db } from '../db';

const router = Router();

// Test endpoint that always returns the focus areas for plan ID 3
router.get('/test-focus-areas-plan-3', async (req: Request, res: Response) => {
  try {
    console.log('🧪 DIRECT TEST: Fetching focus areas for plan ID 3');
    
    // Use raw SQL query to properly handle PostgreSQL arrays
    const query = `
      SELECT id, user_id, focus_areas 
      FROM development_plans 
      WHERE id = 3
    `;
    
    // @ts-ignore Type issue with db.execute parameters
    const result = await db.execute(query, []);
    console.log('🧪 DIRECT TEST: Raw SQL Query result:', JSON.stringify(result.rows, null, 2));
    
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    const plan = result.rows[0];
    console.log('🧪 DIRECT TEST: Raw focus areas from DB:', plan.focus_areas);
    
    // Convert PostgreSQL array format to JavaScript array
    let focusAreasArray: string[] = [];
    if (plan.focus_areas) {
      // Remove the curly braces and parse the array
      const arrayStr = plan.focus_areas.toString().replace(/^\{|\}$/g, '');
      console.log('🧪 DIRECT TEST: Array string after brace removal:', arrayStr);
      
      // Fix for multi-word focus areas
      // First check if it's already an array in PostgreSQL text[] format with proper quotes
      if (arrayStr.includes('"')) {
        // Handle properly quoted PostgreSQL text[] format
        focusAreasArray = arrayStr
          .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)  // Split by comma, but not inside quotes
          .map(item => item.trim().replace(/^"|"$/g, '')); // Trim and remove quotes
      } else {
        // Try a different approach for unquoted but comma-separated values
        // Preserve all text including spaces when the text doesn't have quotes
        focusAreasArray = arrayStr.split(',').map(item => item.trim());
      }
      
      console.log('🧪 DIRECT TEST: Array after splitting:', focusAreasArray);
      console.log('🧪 DIRECT TEST: Array after quote removal:', focusAreasArray);
    }
    
    console.log('🧪 DIRECT TEST: Final parsed focus areas array:', focusAreasArray);
    
    // Return the focus areas from the plan
    return res.json({
      success: true,
      focusAreas: focusAreasArray,
      planUserId: plan.user_id,
      rawFocusAreas: plan.focus_areas
    });
  } catch (error) {
    console.error('Error in DIRECT TEST endpoint:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch focus areas', error: String(error) });
  }
});

export default router;