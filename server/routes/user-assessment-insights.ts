import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { analyzeAssessmentResponses } from '../utils/openai';
import { fasterAnalyzeAssessmentResponses } from '../utils/faster-openai-insights';
import { z } from 'zod';
import { AssessmentAssignment, AssessmentResponse } from '@shared/schema';

const router = Router();

/**
 * GET /api/users/:userId/assessment-insights
 * Returns AI-generated insights from user assessment responses
 */
router.get('/:userId/assessment-insights', async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid user ID' 
      });
    }
    
    console.log(`Fetching assessment insights for user ${userId}`);
    
    // Get all assessments the user has been assigned
    const userAssignments = await storage.getUserAssessmentAssignments(userId);
    
    if (!userAssignments || userAssignments.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No assessment assignments found for this user'
      });
    }
    
    console.log(`Found ${userAssignments.length} assessment assignments`);
    
    // Get 360-degree assessments (those with respondents)
    const is360Assignments = userAssignments.filter((a) => a.assessment && a.assessment.is360Assessment);
    
    if (is360Assignments.length === 0) {
      console.log('No 360-degree assessments found, checking for other assessments');
      
      // If no 360 assessments, get the most recent assessment with responses
      const latestAssignment = userAssignments
        .sort((a, b) => {
          const dateA = a.expiresAt || a.createdAt;
          const dateB = b.expiresAt || b.createdAt;
          return new Date(dateB!).getTime() - new Date(dateA!).getTime();
        })[0];
      
      if (!latestAssignment) {
        return res.status(404).json({
          success: false,
          error: 'No assessment with responses found for this user'
        });
      }
      
      // Get responses for this assignment
      const responses = await storage.getAssessmentResponses(latestAssignment.id);
      
      if (!responses || responses.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'No assessment responses found for this user'
        });
      }
      
      console.log(`Found ${responses.length} responses for non-360 assessment`);
      
      // Analyze with OpenAI using the faster implementation
      const insights = await fasterAnalyzeAssessmentResponses(responses);
      
      return res.json({
        success: true,
        data: insights,
        metadata: {
          assessmentType: 'standard',
          assessmentTitle: latestAssignment.assessment?.title || 'Assessment',
          responseCount: responses.length
        }
      });
    }
    
    // Process 360 assessment (prioritize this if available)
    console.log(`Found ${is360Assignments.length} 360-degree assessments`);
    
    // Select the most recent 360 assessment
    const latest360Assignment = is360Assignments
      .sort((a, b) => {
        const dateA = a.expiresAt || a.createdAt;
        const dateB = b.expiresAt || b.createdAt;
        return new Date(dateB!).getTime() - new Date(dateA!).getTime();
      })[0];
    
    if (!latest360Assignment) {
      return res.status(404).json({
        success: false,
        error: 'No valid 360 assessment found for this user'
      });
    }
    
    // Get all responses for this assignment
    const responses = await storage.getAssessmentResponses(latest360Assignment.id);
    
    if (!responses || responses.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No assessment responses found for 360 assessment'
      });
    }
    
    console.log(`Found ${responses.length} responses for 360 assessment`);
    
    // Analyze with OpenAI using the faster implementation
    const insights = await fasterAnalyzeAssessmentResponses(responses);
    
    return res.json({
      success: true,
      data: insights,
      metadata: {
        assessmentType: '360',
        assessmentTitle: latest360Assignment.assessment?.title || 'Assessment',
        responseCount: responses.length,
        selfAssessmentIncluded: responses.some((r: AssessmentResponse) => r.isSelfAssessment),
        respondentCount: responses.filter((r: AssessmentResponse) => !r.isSelfAssessment).length
      }
    });
    
  } catch (error) {
    console.error('Error fetching assessment insights:', error);
    return res.status(500).json({
      success: false,
      error: 'Unable to fetch assessment insights'
    });
  }
});

export const userAssessmentInsightsRouter = router;