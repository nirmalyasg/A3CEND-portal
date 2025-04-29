import express, { Request, Response } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { storage } from '../storage';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const assessment360DebugRouter = express.Router();

// Get raw assessment assignment data for debugging
assessment360DebugRouter.get('/assignments/:id/raw', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.id);
    
    if (isNaN(assignmentId)) {
      return res.status(400).json({ success: false, error: "Invalid assignment ID" });
    }
    
    const assignment = await storage.getAssessmentAssignment(assignmentId);
    
    if (!assignment) {
      return res.status(404).json({ success: false, error: "Assignment not found" });
    }
    
    return res.json({ success: true, data: assignment });
  } catch (error) {
    console.error("[360 Debug] Error fetching raw assignment data:", error);
    return res.status(500).json({ success: false, error: "Failed to fetch assignment data" });
  }
});

// Get direct raw report data for debugging
assessment360DebugRouter.get('/report/:id/raw', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.id);
    
    if (isNaN(assignmentId)) {
      return res.status(400).json({ success: false, error: "Invalid assignment ID" });
    }
    
    // Step 1: Fetch direct assessment data from database
    const assessmentData = await db.execute(sql`
      SELECT aa.id, aa.assessment_id, a.title, aa.assigned_to_user_id, u.display_name, aa.status
      FROM assessment_assignments aa
      JOIN assessments a ON aa.assessment_id = a.id
      JOIN users u ON aa.assigned_to_user_id = u.id
      WHERE aa.id = ${assignmentId}
    `);
    
    // Step 2: Fetch all respondents for this assignment
    const respondentsData = await db.execute(sql`
      SELECT ar.id, ar.email, ar.name, ar.relationship, ar.status, ar.is_self_assessment
      FROM assessment_respondents ar
      WHERE ar.assessment_assignment_id = ${assignmentId}
    `);
    
    // Step 3: Fetch all responses for this assignment
    const responsesData = await db.execute(sql`
      SELECT ar.id, ar.respondent_id, ar.is_draft, ar.response_data
      FROM assessment_responses ar
      JOIN assessment_respondents resp ON ar.respondent_id = resp.id
      WHERE resp.assessment_assignment_id = ${assignmentId}
    `);
    
    return res.json({ 
      success: true, 
      data: {
        assignment: assessmentData.rows ? assessmentData.rows[0] : null,
        respondents: respondentsData.rows || [],
        responses: responsesData.rows || []
      }
    });
  } catch (error) {
    console.error("[360 Debug] Error fetching raw report data:", error);
    return res.status(500).json({ success: false, error: "Failed to fetch report data" });
  }
});

// Debug all assessment response data for a specific assessment assignment
assessment360DebugRouter.get('/responses/:id/raw', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.id);
    
    if (isNaN(assignmentId)) {
      return res.status(400).json({ success: false, error: "Invalid assignment ID" });
    }
    
    // Get all direct response data from the database
    const result = await db.execute(sql`
      SELECT 
        ar.id,
        ar.respondent_id,
        ar.is_draft,
        ar.response_data,
        resp.relationship,
        resp.is_self_assessment
      FROM 
        assessment_responses ar
      JOIN 
        assessment_respondents resp ON ar.respondent_id = resp.id
      WHERE 
        resp.assessment_assignment_id = ${assignmentId}
    `);
    
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, error: "No responses found for this assessment" });
    }
    
    // Extract and count answers by question
    const questionData = {};
    
    for (const response of result.rows) {
      const relationship = response.is_self_assessment ? 'self' : (response.relationship || 'other');
      const responseData = response.response_data;
      
      if (responseData && responseData.answers && Array.isArray(responseData.answers)) {
        for (const answer of responseData.answers) {
          const questionId = answer.questionId;
          
          if (!questionData[questionId]) {
            questionData[questionId] = {
              questionId,
              question: answer.question || '',
              category: answer.category || 'Uncategorized',
              selfRating: null,
              otherRatings: [],
              relationshipRatings: {}
            };
          }
          
          if (relationship === 'self' && typeof answer.answer === 'number') {
            questionData[questionId].selfRating = answer.answer;
          } else if (typeof answer.answer === 'number') {
            questionData[questionId].otherRatings.push(answer.answer);
            
            if (!questionData[questionId].relationshipRatings[relationship]) {
              questionData[questionId].relationshipRatings[relationship] = [];
            }
            
            questionData[questionId].relationshipRatings[relationship].push(answer.answer);
          }
        }
      }
    }
    
    // Calculate averages for other ratings
    for (const questionId in questionData) {
      const question = questionData[questionId];
      
      if (question.otherRatings.length > 0) {
        const sum = question.otherRatings.reduce((total, rating) => total + rating, 0);
        question.averageOthersRating = sum / question.otherRatings.length;
      }
      
      // Calculate average by relationship
      for (const relationship in question.relationshipRatings) {
        const ratings = question.relationshipRatings[relationship];
        if (ratings.length > 0) {
          const sum = ratings.reduce((total, rating) => total + rating, 0);
          question.relationshipRatings[relationship] = {
            count: ratings.length,
            average: sum / ratings.length,
            ratings: ratings
          };
        }
      }
    }
    
    return res.json({ 
      success: true, 
      data: {
        raw: result.rows,
        processed: Object.values(questionData)
      }
    });
  } catch (error) {
    console.error("[360 Debug] Error fetching response data:", error);
    return res.status(500).json({ success: false, error: "Failed to fetch response data" });
  }
});

export default assessment360DebugRouter;