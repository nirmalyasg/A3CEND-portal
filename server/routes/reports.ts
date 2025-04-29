import { Request, Response, Router } from 'express';
import { storage } from '../storage';
import { generate360AssessmentReportPDF } from '../utils/pdfGenerator';
import { sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';

const requireAuth = (req: Request, res: Response, next: Function) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({ success: false, error: "Authentication required" });
  }
  next();
};

export const reportsRouter = Router();

// PDF Download endpoint for assessment reports
// Inline view endpoint for assessment reports to open in browser window
reportsRouter.get('/inline-view/:assignmentId', requireAuth, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.assignmentId);
    if (isNaN(assignmentId)) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid assignment ID" 
      });
    }

    // Get the assignment and verify access
    const assignment = await storage.getAssessmentAssignment(assignmentId);
    if (!assignment) {
      return res.status(404).json({ 
        success: false, 
        error: "Assessment assignment not found" 
      });
    }

    // Check if the user is authorized to view this report
    const userId = req.user?.id;
    const isAdmin = req.user?.isAdmin;
    const isAssignedUser = assignment.assignedToUserId === userId;
    const isAssignedBy = assignment.assignedByUserId === userId;

    if (!isAdmin && !isAssignedUser && !isAssignedBy) {
      return res.status(403).json({ 
        success: false, 
        error: "Not authorized to view this report" 
      });
    }

    // Try to get existing report or generate real-time report
    let report = await storage.getAssessmentReport(assignmentId);
    
    // If no stored report exists, generate a real-time one
    if (!report) {
      console.log(`[Inline View] No stored report found for assignment ${assignmentId}, generating real-time report`);
      const realTimeReport = await storage.generateRealTimeAssessmentReport(assignmentId);
      
      // Format it to match the expected structure
      report = {
        id: 0, // Temporary ID
        assessmentId: assignment.assessmentId,
        assessmentAssignmentId: assignmentId,
        assignedToUserId: assignment.assignedToUserId,
        reportData: realTimeReport.reportData,
        reportUrl: null,
        generatedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };
    }

    console.log(`[Inline View] Processing report with ${report.reportData?.questionDetails?.length || 0} questions`);
    
    // Ensure report has all questions with both self and other responses
    if (report.reportData) {
      // Check if the report has the expected structure
      const questionCount = report.reportData.questionDetails?.length || 0;
      console.log(`[Inline View] Report contains ${questionCount} questions`);
      
      if (questionCount < 50) {
        console.warn(`[Inline View] Warning: Report has fewer than 50 questions (${questionCount}). Fetching all assessment questions...`);
        
        try {
          // Get the assignment to find the assessment ID
          if (assignment && assignment.assessmentId) {
            // Get the assessment with all questions
            const assessment = await storage.getAssessment(assignment.assessmentId);
            
            if (assessment && assessment.questions && Array.isArray(assessment.questions)) {
              console.log(`[Inline View] Found ${assessment.questions.length} questions in the assessment`);
              
              // Create a map of existing question details by ID for easy lookup
              const existingQuestionMap = new Map();
              if (report.reportData.questionDetails) {
                report.reportData.questionDetails.forEach(q => {
                  if (q.questionId) {
                    existingQuestionMap.set(q.questionId, q);
                  }
                });
              }
              
              // Ensure report.reportData.questionDetails is an array
              if (!report.reportData.questionDetails) {
                report.reportData.questionDetails = [];
              }
              
              // Add any missing questions from the assessment
              for (const question of assessment.questions) {
                if (!existingQuestionMap.has(question.id)) {
                  console.log(`[Inline View] Adding missing question ID ${question.id} to report`);
                  
                  // Add the missing question with placeholders for ratings
                  const questionDetail: any = {
                    questionId: question.id,
                    question: question.question,
                    questionText: question.question,
                    category: question.category || (question as any).competency || 'General',
                    competency: question.category || (question as any).competency || 'General',
                    selfRating: null,
                    averageRating: null,
                    responseCounts: {},
                    // Add empty arrays for comments and relationship ratings
                    comments: [],
                    frequencyDistribution: {}
                  };
                  
                  // Add relationship ratings array (this is critical for proper data extraction)
                  questionDetail.relationshipRatings = [];
                  
                  // Add a placeholder for self-rating in relationship ratings
                  questionDetail.relationshipRatings.push({
                    relationship: 'self',
                    rating: null,
                    comments: '',
                    respondentId: 0
                  });
                  
                  // Add placeholder for an "other" rating for completeness
                  questionDetail.relationshipRatings.push({
                    relationship: 'other',
                    rating: null,
                    comments: '',
                    respondentId: 0
                  });
                  
                  report.reportData.questionDetails.push(questionDetail);
                } else {
                  // Verify the existing question has all the data it needs
                  const existingQuestion = existingQuestionMap.get(question.id);
                  
                  // Ensure the question has category and competency fields
                  if (!existingQuestion.category && (question.category || (question as any).competency)) {
                    existingQuestion.category = question.category || (question as any).competency || 'General';
                  }
                  
                  if (!existingQuestion.competency && (question.category || (question as any).competency)) {
                    existingQuestion.competency = question.category || (question as any).competency || 'General';
                  }
                  
                  // Ensure question text is populated
                  if (!existingQuestion.question && question.question) {
                    existingQuestion.question = question.question;
                  }
                  
                  if (!existingQuestion.questionText && question.question) {
                    existingQuestion.questionText = question.question;
                  }
                  
                  // Ensure relationshipRatings array exists
                  if (!existingQuestion.relationshipRatings) {
                    existingQuestion.relationshipRatings = [];
                  }
                  
                  // Ensure comments array exists
                  if (!existingQuestion.comments) {
                    existingQuestion.comments = [];
                  }
                  
                  // Ensure frequencyDistribution exists
                  if (!existingQuestion.frequencyDistribution) {
                    existingQuestion.frequencyDistribution = {};
                  }
                }
              }
              
              console.log(`[Inline View] Updated report now contains ${report.reportData.questionDetails.length} questions`);
            }
          }
        } catch (error) {
          console.error('[Inline View] Error fetching all assessment questions:', error);
        }
      }
      
      // Add direct response data processing for inline view too
      // This will enhance data extraction by directly querying raw response data
      try {
        // Get direct response data to ensure we're not missing anything
        const rawResponsesResult = await storage.db.execute(sql`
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
            AND ar.is_draft = false
        `);
        
        if (rawResponsesResult.rows && rawResponsesResult.rows.length > 0) {
          console.log(`[Inline View] Found ${rawResponsesResult.rows.length} raw responses for enhanced processing`);
          
          // Create a map of existing question details
          const existingQuestionMap = new Map();
          if (report.reportData.questionDetails) {
            report.reportData.questionDetails.forEach(q => {
              if (q.questionId) {
                existingQuestionMap.set(q.questionId, q);
              }
            });
          }
          
          // Process raw response data to extract all answers
          for (const response of rawResponsesResult.rows) {
            if (!response.response_data || !response.response_data.answers) {
              continue;
            }
            
            const responseRelationship = response.is_self_assessment ? 'self' : (response.relationship || 'other');
            
            // Process each answer in this response
            for (const answer of response.response_data.answers) {
              const questionId = answer.questionId;
              if (!questionId) continue;
              
              // Get or create question detail
              let questionDetail = existingQuestionMap.get(questionId);
              if (!questionDetail) {
                // Create new question detail if it doesn't exist
                questionDetail = {
                  questionId,
                  question: answer.question || '',
                  questionText: answer.question || '',
                  category: answer.category || 'Uncategorized',
                  competency: answer.category || 'Uncategorized',
                  selfRating: null,
                  averageRating: null,
                  relationshipRatings: [],
                  responseCounts: {},
                  comments: [],
                  frequencyDistribution: {}
                };
                
                if (!report.reportData.questionDetails) {
                  report.reportData.questionDetails = [];
                }
                
                report.reportData.questionDetails.push(questionDetail);
                existingQuestionMap.set(questionId, questionDetail);
                
                console.log(`[Inline View] Created new question detail for ID ${questionId}`);
              }
              
              // Ensure relationshipRatings array exists
              if (!questionDetail.relationshipRatings) {
                questionDetail.relationshipRatings = [];
              }
              
              // Handle self assessment data
              if (responseRelationship === 'self' && typeof answer.answer === 'number') {
                // Update self rating directly
                questionDetail.selfRating = answer.answer;
                
                // Add or update self rating in relationshipRatings
                const existingSelfRating = questionDetail.relationshipRatings.find(r => r.relationship === 'self');
                if (existingSelfRating) {
                  existingSelfRating.rating = answer.answer;
                  if (answer.comments) {
                    existingSelfRating.comments = answer.comments;
                  }
                } else {
                  // Add new self rating
                  questionDetail.relationshipRatings.push({
                    relationship: 'self',
                    rating: answer.answer,
                    comments: answer.comments || '',
                    respondentId: response.respondent_id
                  });
                }
              }
              // Handle other respondent data
              else if (typeof answer.answer === 'number') {
                // Add to relationship ratings
                questionDetail.relationshipRatings.push({
                  relationship: responseRelationship,
                  rating: answer.answer,
                  comments: answer.comments || '',
                  respondentId: response.respondent_id
                });
                
                // Update response counts
                if (!questionDetail.responseCounts) {
                  questionDetail.responseCounts = {};
                }
                
                // Update frequency distribution
                if (!questionDetail.frequencyDistribution) {
                  questionDetail.frequencyDistribution = {};
                }
                
                const ratingKey = answer.answer.toString();
                questionDetail.frequencyDistribution[ratingKey] = (questionDetail.frequencyDistribution[ratingKey] || 0) + 1;
              }
            }
          }
          
          // Calculate average ratings for each question
          if (report.reportData.questionDetails) {
            report.reportData.questionDetails.forEach(question => {
              // Calculate average of other ratings
              const otherRatings = question.relationshipRatings?.filter(r => r.relationship !== 'self' && typeof r.rating === 'number')
                .map(r => r.rating) || [];
              
              if (otherRatings.length > 0) {
                const sum = otherRatings.reduce((total, rating) => total + rating, 0);
                question.averageRating = sum / otherRatings.length;
              }
            });
          }
          
          console.log(`[Inline View] Enhanced data processing complete for ${report.reportData.questionDetails?.length || 0} questions`);
        }
      } catch (enhancementError) {
        console.error('[Inline View] Error during enhanced data processing:', enhancementError);
        // Continue with existing data even if enhancement fails
      }
    }
    
    console.log(`[Inline View] Generating PDF for assessment report: ${report.id}`);
    
    try {
      // Generate PDF file with complete data
      const { pdfBuffer } = await generate360AssessmentReportPDF(report);
      
      // Set headers for inline display in browser (not download)
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      
      console.log(`[Inline View] Sending PDF buffer of size: ${pdfBuffer.length} bytes for inline display`);
      
      // Send the file as the response
      res.send(pdfBuffer);
    } catch (pdfError) {
      console.error('Error generating PDF for inline view:', pdfError);
      return res.status(500).json({
        success: false,
        error: 'Error generating PDF report'
      });
    }
  } catch (error) {
    console.error('Error in inline view endpoint:', error);
    return res.status(500).json({ 
      success: false, 
      error: "Server error" 
    });
  }
});

// Download endpoint for assessment reports
reportsRouter.get('/download/:assignmentId', requireAuth, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.assignmentId);
    if (isNaN(assignmentId)) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid assignment ID" 
      });
    }

    // Get the assignment and verify access
    const assignment = await storage.getAssessmentAssignment(assignmentId);
    if (!assignment) {
      return res.status(404).json({ 
        success: false, 
        error: "Assessment assignment not found" 
      });
    }

    // Check if the user is authorized to download this report
    const userId = req.user?.id;
    const isAdmin = req.user?.isAdmin;
    const isAssignedUser = assignment.assignedToUserId === userId;
    const isAssignedBy = assignment.assignedByUserId === userId;

    if (!isAdmin && !isAssignedUser && !isAssignedBy) {
      return res.status(403).json({ 
        success: false, 
        error: "Not authorized to download this report" 
      });
    }

    // Try to get existing report or generate real-time report
    let report = await storage.getAssessmentReport(assignmentId);
    
    // If no stored report exists, generate a real-time one
    if (!report) {
      console.log(`[Download PDF] No stored report found for assignment ${assignmentId}, generating real-time report`);
      const realTimeReport = await storage.generateRealTimeAssessmentReport(assignmentId);
      
      // Format it to match the expected structure
      report = {
        id: 0, // Temporary ID
        assessmentId: assignment.assessmentId,
        assessmentAssignmentId: assignmentId,
        assignedToUserId: assignment.assignedToUserId,
        reportData: realTimeReport.reportData,
        reportUrl: null,
        generatedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };
    }

    console.log(`Generating PDF for assessment report: ${report.id}`);

    try {
      console.log(`[Download PDF] Processing report data with ${report.reportData?.questionDetails?.length || 0} questions`);
      
      // Log report structure for debugging
      if (report.reportData) {
        // Check if the report has the expected structure
        const questionCount = report.reportData.questionDetails?.length || 0;
        console.log(`[Download PDF] Report contains ${questionCount} questions`);
        
        if (questionCount < 50) {
          console.warn(`[Download PDF] Warning: Report has fewer than 50 questions (${questionCount}). Fetching all assessment questions...`);
          
          try {
            // Use the assignment ID from the request parameters
            const assignmentId = parseInt(req.params.assignmentId);
            
            // Get the assignment to find the assessment ID
            const assignment = await storage.getAssessmentAssignment(assignmentId);
            if (assignment && assignment.assessmentId) {
              // Get the assessment with all questions
              const assessment = await storage.getAssessment(assignment.assessmentId);
              
              if (assessment && assessment.questions && Array.isArray(assessment.questions)) {
                console.log(`[Download PDF] Found ${assessment.questions.length} questions in the assessment`);
                
                // Create a map of existing question details by ID for easy lookup
                const existingQuestionMap = new Map();
                if (report.reportData.questionDetails) {
                  report.reportData.questionDetails.forEach(q => {
                    if (q.questionId) {
                      existingQuestionMap.set(q.questionId, q);
                    }
                  });
                }
                
                // Ensure report.reportData.questionDetails is an array
                if (!report.reportData.questionDetails) {
                  report.reportData.questionDetails = [];
                }
                
                // Add any missing questions from the assessment
                for (const question of assessment.questions) {
                  if (!existingQuestionMap.has(question.id)) {
                    console.log(`[Download PDF] Adding missing question ID ${question.id} to report`);
                    
                    // Add the missing question with placeholders for ratings
                    const questionDetail: any = {
                      questionId: question.id,
                      question: question.question,
                      questionText: question.question,
                      category: question.category || (question as any).competency || 'General',
                      competency: question.category || (question as any).competency || 'General',
                      selfRating: null,
                      averageRating: null,
                      responseCounts: {},
                      // Add empty arrays for comments and relationship ratings
                      comments: [],
                      frequencyDistribution: {}
                    };
                    
                    // Add relationship ratings array (this is critical for proper data extraction)
                    questionDetail.relationshipRatings = [];
                    
                    // Add a placeholder for self-rating in relationship ratings
                    questionDetail.relationshipRatings.push({
                      relationship: 'self',
                      rating: null,
                      comments: '',
                      respondentId: 0
                    });
                    
                    // Add placeholder for an "other" rating for completeness
                    questionDetail.relationshipRatings.push({
                      relationship: 'other',
                      rating: null,
                      comments: '',
                      respondentId: 0
                    });
                    
                    report.reportData.questionDetails.push(questionDetail);
                  } else {
                    // Verify the existing question has all the data it needs
                    const existingQuestion = existingQuestionMap.get(question.id);
                    
                    // Ensure the question has category and competency fields
                    if (!existingQuestion.category && (question.category || (question as any).competency)) {
                      existingQuestion.category = question.category || (question as any).competency || 'General';
                    }
                    
                    if (!existingQuestion.competency && (question.category || (question as any).competency)) {
                      existingQuestion.competency = question.category || (question as any).competency || 'General';
                    }
                    
                    // Ensure question text is populated
                    if (!existingQuestion.question && question.question) {
                      existingQuestion.question = question.question;
                    }
                    
                    if (!existingQuestion.questionText && question.question) {
                      existingQuestion.questionText = question.question;
                    }
                    
                    // Ensure relationshipRatings array exists
                    if (!existingQuestion.relationshipRatings) {
                      existingQuestion.relationshipRatings = [];
                    }
                    
                    // Ensure comments array exists
                    if (!existingQuestion.comments) {
                      existingQuestion.comments = [];
                    }
                    
                    // Ensure frequencyDistribution exists
                    if (!existingQuestion.frequencyDistribution) {
                      existingQuestion.frequencyDistribution = {};
                    }
                  }
                }
                
                console.log(`[Download PDF] Updated report now contains ${report.reportData.questionDetails.length} questions`);
              }
            }
          } catch (error) {
            console.error('[Download PDF] Error fetching all assessment questions:', error);
          }
        }
      }
      
      // Add direct response data processing
      // This will enhance data extraction by directly querying raw response data
      if (report.reportData) {
        try {
          // Get direct response data to ensure we're not missing anything
          const rawResponsesResult = await storage.db.execute(sql`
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
              AND ar.is_draft = false
          `);
          
          if (rawResponsesResult.rows && rawResponsesResult.rows.length > 0) {
            console.log(`[Download PDF] Found ${rawResponsesResult.rows.length} raw responses for enhanced processing`);
            
            // Create a map of existing question details
            const existingQuestionMap = new Map();
            if (report.reportData.questionDetails) {
              report.reportData.questionDetails.forEach(q => {
                if (q.questionId) {
                  existingQuestionMap.set(q.questionId, q);
                }
              });
            }
            
            // Process raw response data to extract all answers
            for (const response of rawResponsesResult.rows) {
              if (!response.response_data || !response.response_data.answers) {
                continue;
              }
              
              const responseRelationship = response.is_self_assessment ? 'self' : (response.relationship || 'other');
              
              // Process each answer in this response
              for (const answer of response.response_data.answers) {
                const questionId = answer.questionId;
                if (!questionId) continue;
                
                // Get or create question detail
                let questionDetail = existingQuestionMap.get(questionId);
                if (!questionDetail) {
                  // Create new question detail if it doesn't exist
                  questionDetail = {
                    questionId,
                    question: answer.question || '',
                    questionText: answer.question || '',
                    category: answer.category || 'Uncategorized',
                    competency: answer.category || 'Uncategorized',
                    selfRating: null,
                    averageRating: null,
                    relationshipRatings: [],
                    responseCounts: {},
                    comments: [],
                    frequencyDistribution: {}
                  };
                  
                  if (!report.reportData.questionDetails) {
                    report.reportData.questionDetails = [];
                  }
                  
                  report.reportData.questionDetails.push(questionDetail);
                  existingQuestionMap.set(questionId, questionDetail);
                  
                  console.log(`[Download PDF] Created new question detail for ID ${questionId}`);
                }
                
                // Ensure relationshipRatings array exists
                if (!questionDetail.relationshipRatings) {
                  questionDetail.relationshipRatings = [];
                }
                
                // Handle self assessment data
                if (responseRelationship === 'self' && typeof answer.answer === 'number') {
                  // Update self rating directly
                  questionDetail.selfRating = answer.answer;
                  
                  // Add or update self rating in relationshipRatings
                  const existingSelfRating = questionDetail.relationshipRatings.find(r => r.relationship === 'self');
                  if (existingSelfRating) {
                    existingSelfRating.rating = answer.answer;
                    if (answer.comments) {
                      existingSelfRating.comments = answer.comments;
                    }
                  } else {
                    // Add new self rating
                    questionDetail.relationshipRatings.push({
                      relationship: 'self',
                      rating: answer.answer,
                      comments: answer.comments || '',
                      respondentId: response.respondent_id
                    });
                  }
                }
                // Handle other respondent data
                else if (typeof answer.answer === 'number') {
                  // Add to relationship ratings
                  questionDetail.relationshipRatings.push({
                    relationship: responseRelationship,
                    rating: answer.answer,
                    comments: answer.comments || '',
                    respondentId: response.respondent_id
                  });
                  
                  // Update response counts
                  if (!questionDetail.responseCounts) {
                    questionDetail.responseCounts = {};
                  }
                  
                  // Update frequency distribution
                  if (!questionDetail.frequencyDistribution) {
                    questionDetail.frequencyDistribution = {};
                  }
                  
                  const ratingKey = answer.answer.toString();
                  questionDetail.frequencyDistribution[ratingKey] = (questionDetail.frequencyDistribution[ratingKey] || 0) + 1;
                }
              }
            }
            
            // Calculate average ratings for each question
            if (report.reportData.questionDetails) {
              report.reportData.questionDetails.forEach(question => {
                // Calculate average of other ratings
                const otherRatings = question.relationshipRatings?.filter(r => r.relationship !== 'self' && typeof r.rating === 'number')
                  .map(r => r.rating) || [];
                
                if (otherRatings.length > 0) {
                  const sum = otherRatings.reduce((total, rating) => total + rating, 0);
                  question.averageRating = sum / otherRatings.length;
                }
              });
            }
            
            console.log(`[Download PDF] Enhanced data processing complete for ${report.reportData.questionDetails?.length || 0} questions`);
          }
        } catch (enhancementError) {
          console.error('[Download PDF] Error during enhanced data processing:', enhancementError);
          // Continue with existing data even if enhancement fails
        }
      }
      
      // Generate PDF file with complete data
      const { filePath, pdfBuffer } = await generate360AssessmentReportPDF(report);
      
      // Get the filename from the path
      const filename = path.basename(filePath);
      
      // Set headers to force download and prevent caching
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      
      console.log(`[Download PDF] Sending PDF buffer of size: ${pdfBuffer.length} bytes`);
      
      // Send the file as the response
      res.send(pdfBuffer);
      
      // Clean up the temp file after sending
      setTimeout(() => {
        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`Temporary file ${filePath} deleted`);
          }
        } catch (cleanupError) {
          console.error('Error cleaning up temp file:', cleanupError);
        }
      }, 1000);
    } catch (pdfError) {
      console.error('Error generating PDF:', pdfError);
      return res.status(500).json({
        success: false,
        error: 'Error generating PDF report'
      });
    }
  } catch (error) {
    console.error('Error in reports download endpoint:', error);
    return res.status(500).json({ 
      success: false, 
      error: "Server error" 
    });
  }
});