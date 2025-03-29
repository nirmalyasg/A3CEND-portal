import { Router } from 'express';
import { storage } from '../../storage';
import { requireCoach } from '../../middleware/coach-auth';

const router = Router();

// Get current coach's profile
router.get('/profile', requireCoach, async (req, res) => {
  try {
    const userId = req.user!.id;
    const coach = await storage.getCoachByUserId(userId);
    
    if (!coach) {
      return res.status(404).json({
        success: false,
        message: 'Coach profile not found'
      });
    }
    
    return res.json({
      success: true,
      data: coach
    });
  } catch (error) {
    console.error('[Coach Profile] Error getting coach profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving coach profile'
    });
  }
});

// Update coach profile
router.patch('/profile', requireCoach, async (req, res) => {
  try {
    const userId = req.user!.id;
    const coach = await storage.getCoachByUserId(userId);
    
    if (!coach) {
      return res.status(404).json({
        success: false,
        message: 'Coach profile not found'
      });
    }
    
    // Update coach profile
    const updatedCoach = await storage.updateCoach(coach.id, req.body);
    
    return res.json({
      success: true,
      data: updatedCoach
    });
  } catch (error) {
    console.error('[Coach Profile] Error updating coach profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while updating coach profile'
    });
  }
});

export default router;