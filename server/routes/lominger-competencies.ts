import { Router } from 'express';
import { importLomingerCompetencies } from '../utils/lominger-competencies-import';
import { requireAuth, requireAdmin } from '../middleware/auth';

// Create a router for the Lominger competencies endpoints
export const lomingerRouter = Router();

// Route to import Lominger competencies
lomingerRouter.post('/import', requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await importLomingerCompetencies();
    res.json({
      success: true,
      message: 'Lominger competencies imported successfully',
      stats: result
    });
  } catch (error) {
    console.error('Error importing Lominger competencies:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to import Lominger competencies',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Route to get information about the import status
lomingerRouter.get('/status', requireAuth, async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Lominger competencies import is available',
      canImport: true
    });
  } catch (error) {
    console.error('Error checking Lominger import status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check Lominger import status',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});