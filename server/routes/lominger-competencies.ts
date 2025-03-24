import { Router } from 'express';
import { importLomingerCompetencies } from '../utils/lominger-competencies-import';
import { assignCompetenciesToRoles } from '../utils/assign-competencies';
import { requireAuth, requireAdmin } from '../middleware/auth';

// Create a router for the Lominger competencies endpoints
export const lomingerRouter = Router();

// Route to import Lominger competencies
lomingerRouter.post('/import', requireAuth, requireAdmin, async (req, res) => {
  try {
    console.log("Starting Lominger competencies import process...");
    const result = await importLomingerCompetencies();
    console.log("Import completed successfully:", result);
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
    console.log("Checking Lominger competencies import status");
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

// Direct import endpoint - for admin testing
lomingerRouter.get('/start-import', requireAuth, requireAdmin, async (req, res) => {
  try {
    console.log("Starting direct Lominger competencies import...");
    const result = await importLomingerCompetencies();
    console.log("Direct import completed successfully:", result);
    res.json({
      success: true,
      message: 'Lominger competencies import completed directly',
      stats: result
    });
  } catch (error) {
    console.error('Error in direct Lominger competencies import:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to run direct Lominger competencies import',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Route to assign Lominger competencies to roles
lomingerRouter.get('/assign-to-roles', requireAuth, requireAdmin, async (req, res) => {
  try {
    console.log("Starting to assign Lominger competencies to roles...");
    const result = await assignCompetenciesToRoles();
    console.log("Assignment completed successfully:", result);
    res.json({
      success: true,
      message: 'Lominger competencies assigned to roles successfully',
      stats: result
    });
  } catch (error) {
    console.error('Error assigning Lominger competencies to roles:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign Lominger competencies to roles',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});