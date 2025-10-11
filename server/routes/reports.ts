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

    // Get the user's information for the report
    let userName = 'User';
    if (assignment.assignedToUser) {
      userName = assignment.assignedToUser.displayName || assignment.assignedToUser.username || 'User';
      console.log(`[Inline View] Found user name: ${userName} from assignedToUser`);
    } else {
      // If we don't have the user information in assignment, get it directly
      try {
        const user = await storage.getUser(assignment.assignedToUserId);
        if (user) {
          userName = user.displayName || user.username || 'User';
          console.log(`[Inline View] Found user name: ${userName} directly from user ID: ${assignment.assignedToUserId}`);
        }
      } catch (error) {
        console.error(`[Inline View] Error fetching user: ${error.message}`);
      }
    }

    // Always generate a fresh real-time report to ensure latest data
    console.log(`[Inline View] Generating fresh real-time report for assignment ${assignmentId}`);
    const realTimeReport = await storage.generateRealTimeAssessmentReport(assignmentId);
    
    // Format it to match the expected structure
    let report = {
      id: 0, // Temporary ID
      assessmentId: assignment.assessmentId,
      assessmentAssignmentId: assignmentId,
      assignedToUserId: assignment.assignedToUserId,
      reportData: {
        ...realTimeReport.reportData,
        // Add user information to the report data to ensure it's accessible in the PDF generator
        userInfo: {
          name: userName,
          id: assignment.assignedToUserId
        },
        assignment: {
          ...assignment,
          user: {
            displayName: userName,
            id: assignment.assignedToUserId
          }
        }
      },
      reportUrl: null,
      generatedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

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
      // This will completely replace the previous question details to avoid duplication
      try {
        // Use the storage interface's getRawAssessmentResponses function instead of direct DB access
        const rawResponsesResult = await storage.getRawAssessmentResponses(assignmentId);
        
        if (rawResponsesResult.rows && rawResponsesResult.rows.length > 0) {
          console.log(`[Inline View] Found ${rawResponsesResult.rows.length} raw responses for enhanced processing`);
          
          // Start with a clean slate - remove all existing question details
          report.reportData.questionDetails = [];
          
          // Create fresh maps to aggregate data by question ID
          const questionMap = new Map();
          const questionResponses = new Map();
          
          // First pass: Group all answers by question ID and collect all responses
          for (const response of rawResponsesResult.rows) {
            if (!response.response_data || !response.response_data.answers) {
              continue;
            }
            
            const responseRelationship = response.is_self_assessment ? 'self' : (response.relationship || 'other');
            const respondentId = response.respondent_id || 0;
            
            // Process each answer in this response
            for (const answer of response.response_data.answers) {
              const questionId = answer.questionId;
              if (!questionId) continue;
              
              // Initialize response collection for this question if needed
              if (!questionResponses.has(questionId)) {
                questionResponses.set(questionId, []);
                
                // Also initialize the question object with metadata
                questionMap.set(questionId, {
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
                });
                
                console.log(`[Inline View] Created new question entry for ID ${questionId}: "${answer.question?.substring(0, 30)}..."`);
              }
              
              // Only store the response data, not the full question details yet
              questionResponses.get(questionId).push({
                relationship: responseRelationship,
                rating: answer.answer,
                comments: answer.comments || '',
                respondentId: respondentId
              });
            }
          }
          
          // Second pass: Process all responses for each question and add to report
          for (const [questionId, responses] of questionResponses) {
            const questionDetail = questionMap.get(questionId);
            if (!questionDetail) continue; // Should never happen
            
            // Clear any existing data that might have been present
            questionDetail.relationshipRatings = [];
            questionDetail.frequencyDistribution = {};
            questionDetail.selfRating = null;
            
            // Variables to calculate ratings by relationship type
            let selfRatingValue = null;
            let othersTotal = 0;
            let othersCount = 0;
            
            // Frequency distribution by rating value
            const frequencyCounts = {};
            
            // Process each response for this question
            for (const response of responses) {
              // Skip invalid ratings
              if (response.rating === null || response.rating === undefined || isNaN(response.rating)) {
                continue;
              }
              
              // Add to relationship ratings array
              questionDetail.relationshipRatings.push({
                relationship: response.relationship,
                rating: response.rating,
                comments: response.comments || '',
                respondentId: response.respondentId
              });
              
              // Update frequency distribution
              const ratingKey = response.rating.toString();
              frequencyCounts[ratingKey] = (frequencyCounts[ratingKey] || 0) + 1;
              
              // If it's a self rating, capture it separately
              if (response.relationship === 'self') {
                selfRatingValue = response.rating;
              } else {
                // If not self, add to others average calculation
                othersTotal += response.rating;
                othersCount++;
              }
            }
            
            // Set frequency distribution on the question detail
            questionDetail.frequencyDistribution = frequencyCounts;
            
            // Set the self rating if found
            if (selfRatingValue !== null) {
              questionDetail.selfRating = selfRatingValue;
            }
            
            // Calculate others average
            if (othersCount > 0) {
              questionDetail.averageRating = othersTotal / othersCount;
            }
            
            // Add the processed question detail to the report
            report.reportData.questionDetails.push(questionDetail);
          }
          
          console.log(`[Inline View] Successfully processed ${report.reportData.questionDetails.length} unique questions with their responses`);
          
          // We don't need to calculate averages here as we already did it in the previous step
          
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
      const { pdfBuffer } = await generate360AssessmentReportPDF(report,assignment,userName);
      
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

    // Get the user's information for the report
    let userName = 'User';
    if (assignment.assignedToUser) {
      userName = assignment.assignedToUser.displayName || assignment.assignedToUser.username || 'User';
      console.log(`[Download PDF] Found user name: ${userName} from assignedToUser`);
    } else {
      // If we don't have the user information in assignment, get it directly
      try {
        const user = await storage.getUser(assignment.assignedToUserId);
        if (user) {
          userName = user.displayName || user.username || 'User';
          console.log(`[Download PDF] Found user name: ${userName} directly from user ID: ${assignment.assignedToUserId}`);
        }
      } catch (error) {
        console.error(`[Download PDF] Error fetching user: ${error.message}`);
      }
    }

    // Always generate a fresh real-time report to ensure latest data
    console.log(`[Download PDF] Generating fresh real-time report for assignment ${assignmentId}`);
    const realTimeReport = await storage.generateRealTimeAssessmentReport(assignmentId);
    
    // Format it to match the expected structure
    let report = {
      id: 0, // Temporary ID
      assessmentId: assignment.assessmentId,
      assessmentAssignmentId: assignmentId,
      assignedToUserId: assignment.assignedToUserId,
      reportData: {
        ...realTimeReport.reportData,
        // Add user information to the report data to ensure it's accessible in the PDF generator
        userInfo: {
          name: userName,
          id: assignment.assignedToUserId
        },
        assignment: {
          ...assignment,
          user: {
            displayName: userName,
            id: assignment.assignedToUserId
          }
        }
      },
      reportUrl: null,
      generatedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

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
          // Use the storage interface's getRawAssessmentResponses function 
          const rawResponsesResult = await storage.getRawAssessmentResponses(assignmentId);
          
          if (rawResponsesResult.rows && rawResponsesResult.rows.length > 0) {
            console.log(`[Download PDF] Found ${rawResponsesResult.rows.length} raw responses for enhanced processing`);
            
            // Start with a clean slate - remove all existing question details
            report.reportData.questionDetails = [];
            
            // Create fresh maps to aggregate data by question ID
            const questionMap = new Map();
            const questionResponses = new Map();
            
            // First pass: Group all answers by question ID and collect all responses
            for (const response of rawResponsesResult.rows) {
              if (!response.response_data || !response.response_data.answers) {
                continue;
              }
              
              const responseRelationship = response.is_self_assessment ? 'self' : (response.relationship || 'other');
              const respondentId = response.respondent_id || 0;
              
              // Process each answer in this response
              for (const answer of response.response_data.answers) {
                const questionId = answer.questionId;
                if (!questionId) continue;
                
                // Initialize response collection for this question if needed
                if (!questionResponses.has(questionId)) {
                  questionResponses.set(questionId, []);
                  
                  // Also initialize the question object with metadata
                  questionMap.set(questionId, {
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
                  });
                  
                  console.log(`[Download PDF] Created new question entry for ID ${questionId}: "${answer.question?.substring(0, 30)}..."`);
                }
                
                // Store the response data
                questionResponses.get(questionId).push({
                  relationship: responseRelationship,
                  rating: answer.answer,
                  comments: answer.comments || '',
                  respondentId: respondentId
                });
              }
            }
            
            // Second pass: Process all responses for each question and add to report
            // Use Array.from to handle the map entries in a more compatible way
            for (const entry of Array.from(questionResponses.entries())) {
              const questionId = entry[0];
              const responses = entry[1];
              const questionDetail = questionMap.get(questionId);
              if (!questionDetail) continue; // Should never happen
              
              // Clear any existing data that might have been present
              questionDetail.relationshipRatings = [];
              questionDetail.frequencyDistribution = {};
              questionDetail.selfRating = null;
              
              // Variables to calculate ratings by relationship type
              let selfRatingValue = null;
              let othersTotal = 0;
              let othersCount = 0;
              
              // Frequency distribution by rating value
              const frequencyCounts = {};
              
              // Process each response for this question
              for (const response of responses) {
                // Skip invalid ratings
                if (response.rating === null || response.rating === undefined || isNaN(Number(response.rating))) {
                  continue;
                }
                
                // Add to relationship ratings array
                questionDetail.relationshipRatings.push({
                  relationship: response.relationship,
                  rating: response.rating,
                  comments: response.comments || '',
                  respondentId: response.respondentId
                });
                
                // Update frequency distribution
                const ratingKey = response.rating.toString();
                frequencyCounts[ratingKey] = (frequencyCounts[ratingKey] || 0) + 1;
                
                // If it's a self rating, capture it separately
                if (response.relationship === 'self') {
                  selfRatingValue = response.rating;
                } else {
                  // If not self, add to others average calculation
                  othersTotal += Number(response.rating);
                  othersCount++;
                }
              }
              
              // Set frequency distribution on the question detail
              questionDetail.frequencyDistribution = frequencyCounts;
              
              // Set the self rating if found
              if (selfRatingValue !== null) {
                questionDetail.selfRating = selfRatingValue;
              }
              
              // Calculate others average
              if (othersCount > 0) {
                questionDetail.averageRating = othersTotal / othersCount;
              }
              
              // Add the processed question detail to the report
              report.reportData.questionDetails.push(questionDetail);
            }
            
            console.log(`[Download PDF] Successfully processed ${report.reportData.questionDetails.length} unique questions with their responses`);
          }
        } catch (enhancementError) {
          console.error('[Download PDF] Error during enhanced data processing:', enhancementError);
          // Continue with existing data even if enhancement fails
        }
      }
      
      // Generate PDF file with complete data
      const { filePath, pdfBuffer } = await generate360AssessmentReportPDF(report,assignment,userName);
      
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