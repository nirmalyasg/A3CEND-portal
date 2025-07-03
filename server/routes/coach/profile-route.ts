import { Router } from 'express';
import { storage } from '../../storage';
import { requireCoach } from '../../middleware/coach-auth';
import { generateSignedUrl } from '../../utils/s3';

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
    
    // If coach has a profile image, generate a signed URL for it
    if (coach.profileImage) {
      try {
        const signedUrl = await generateSignedUrl(coach.profileImage);
        console.log('[Coach Profile] Generated signed URL for profile image:', signedUrl);
        // Update the coach object with the signed URL
        coach.profileImage = signedUrl;
      } catch (urlError) {
        console.error('[Coach Profile] Error generating signed URL for profile image:', urlError);
        // Keep the S3 key if we can't generate a signed URL
      }
    }
    if (coach.coverImage) {
      try {
        const signedUrl = await generateSignedUrl(coach.coverImage);
        console.log('[Coach Profile] Generated signed URL for cover image:', signedUrl);
        // Update the coach object with the signed URL
        coach.coverImage = signedUrl;
      } catch (urlError) {
        console.error('[Coach Profile] Error generating signed URL for cover image:', urlError);
        // Keep the S3 key if we can't generate a signed URL
      }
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
    
    // If coach has a profile image, generate a signed URL for it
    if (updatedCoach.profileImage) {
      try {
        const signedUrl = await generateSignedUrl(updatedCoach.profileImage);
        console.log('[Coach Profile] Generated signed URL for updated profile image:', signedUrl);
        // Update the coach object with the signed URL
        updatedCoach.profileImage = signedUrl;
      } catch (urlError) {
        console.error('[Coach Profile] Error generating signed URL for updated profile image:', urlError);
        // Keep the S3 key if we can't generate a signed URL
      }
    }
    // If coach has a profile image, generate a signed URL for it
    if (updatedCoach.coverimage) {
      try {
        const signedUrl = await generateSignedUrl(updatedCoach.coverimage);
        console.log('[Coach Profile] Generated signed URL for updated cover image:', signedUrl);
        // Update the coach object with the signed URL
        updatedCoach.coverimage = signedUrl;
      } catch (urlError) {
        console.error('[Coach Profile] Error generating signed URL for updated cover image:', urlError);
        // Keep the S3 key if we can't generate a signed URL
      }
    }
    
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