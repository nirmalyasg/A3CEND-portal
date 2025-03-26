import { Router, Request, Response } from "express";
import fs from 'fs';
import { db } from "../db";
import { storage } from "../storage";
import { requireAuth } from "../middleware/auth";
import { openai } from "../utils/openai-client";
import { 
  analyzeAssessmentReport, 
  TextChunk, 
  chunkDocument, 
  analyzeDocumentChunks,
  preprocessPdfText
} from "../utils/openai";
import { parsePdf } from "../utils/pdf-parser";

export const assessmentInsightsRouter = Router();

// Get insights for a specific assessment assignment
assessmentInsightsRouter.get("/:assignmentId", requireAuth, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.assignmentId);
    
    if (isNaN(assignmentId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid assignment ID format"
      });
    }
    
    // Fetch the assignment to ensure it exists and user has access
    const assignment = await storage.getAssessmentAssignment(assignmentId);
    
    if (!assignment) {
      return res.status(404).json({
        success: false,
        error: "Assessment assignment not found"
      });
    }
    
    // Check if the user has permission to view these insights
    if (req.user?.id !== assignment.assignedToUserId && !req.user?.isAdmin) {
      return res.status(403).json({
        success: false,
        error: "You don't have permission to view these insights"
      });
    }
    
    // Get insights from existing report or generate new ones
    const insights = await generateAssessmentInsights(assignment);
    
    res.json({
      success: true,
      data: insights
    });
    
  } catch (error) {
    console.error("Error fetching assessment insights:", error);
    res.status(500).json({
      success: false,
      error: "Failed to get assessment insights"
    });
  }
});

// Helper function to extract insights from assessment data
async function generateAssessmentInsights(assignment: any) {
  // Check if we already have generated insights
  if (assignment.report?.insights) {
    return assignment.report.insights;
  }
  
  try {
    // Check if this is a PDF upload based assessment
    const isPdfBasedAssessment = 
      assignment.assessment?.type === "pdf-upload" || 
      (assignment.report && assignment.report.reportUrl?.toLowerCase().endsWith('.pdf'));

    if (isPdfBasedAssessment) {
      console.log("Processing PDF-based assessment report");
      return await processUploadedPdfAssessment(assignment);
    }
    
    // Standard 360 assessment processing
    console.log("Processing standard 360 assessment with responses");
    
    // Fetch all responses for this assessment
    const responses = await storage.getAssessmentResponses(assignment.id);
    if (!responses || responses.length === 0) {
      throw new Error("No responses available for analysis");
    }
    
    // Fetch self-assessment response
    const selfResponse = await storage.getSelfAssessmentResponse(assignment.id);
    if (!selfResponse) {
      throw new Error("Self-assessment response not found");
    }
    
    // Extract assessment data to analyze
    const assessmentData = {
      assessment: assignment.assessment,
      responses: responses.map((r: any) => ({
        relationship: r.respondent?.relationship || "other",
        answers: r.responseData?.answers || []
      })),
      selfAssessment: selfResponse.responseData?.answers || []
    };
    
    // Use OpenAI to analyze the assessment data
    const insights = await analyzeAssessmentData(assessmentData);
    
    // Store the insights in the assessment report
    if (assignment.report) {
      console.log("Attempting to update report with insights");
      // The report object itself will be updated and saved in the database 
      // when the next assessment report is requested
      // We don't actually update it directly since there's no updateAssessmentReport method
    }
    
    return insights;
  } catch (error) {
    console.error("Error generating assessment insights:", error);
    throw error;
  }
}

// Process a PDF-based assessment report
async function processUploadedPdfAssessment(assignment: any): Promise<any> {
  try {
    if (!assignment.report?.reportUrl) {
      throw new Error("Assessment report URL not found");
    }

    // Get the report download URL
    const reportUrl = assignment.report.reportUrl;
    console.log(`Processing PDF assessment report from: ${reportUrl}`);
    
    // Download the report content from S3 or fetch from database
    let pdfContent: string;
    let extractionMethod: string = "unknown";
    
    try {
      // Try to get the report from the assessment report table
      if (assignment.report.reportContent) {
        console.log("Using report content from database");
        pdfContent = assignment.report.reportContent;
        extractionMethod = "database";
      } else {
        // Get the file content from S3
        console.log("Fetching report content from S3");
        const { getFileContentFromS3 } = await import("../utils/s3");
        const fileKey = reportUrl.split('/').pop();
        
        if (!fileKey) {
          throw new Error("Invalid report URL format");
        }
        
        const pdfBuffer = await getFileContentFromS3(fileKey) as Buffer;
        
        // Check if buffer exists and has content
        if (!pdfBuffer || pdfBuffer.length === 0) {
          console.error("PDF buffer is empty after loading from S3");
          throw new Error("Received empty PDF file or failed to load from S3");
        }
        
        console.log(`Parsing PDF buffer from S3 with size: ${pdfBuffer.length} bytes`);
          
        // Extract text from PDF using our custom parser wrapper
        try {
          // Use our improved PDF parser that handles debug mode issues
          const pdfData = await parsePdf(pdfBuffer, {
            // Set PDF.js rendering options for better text extraction
            pagerender: function(pageData: any) {
              // Return text using the built-in text extraction
              return pageData.getTextContent({
                normalizeWhitespace: true,
                disableCombineTextItems: false
              });
            }
          });
          
          pdfContent = pdfData.text;
          extractionMethod = "pdf-parser";
          
          console.log(`Successfully extracted ${pdfContent.length} characters from PDF using improved parser`);
          
          // If primary extraction returned very little text, try alternate method
          if (pdfContent.length < 500 && pdfBuffer.length > 10000) {
            console.log("Primary extraction yielded limited text. Checking if PDF might be scanned/image-based...");
            
            // Log detailed buffer information for debugging
            console.log(`PDF buffer info: size=${pdfBuffer.length}, starts with ${pdfBuffer.slice(0, 20).toString('hex')}`);
            console.log(`PDF metadata: ${JSON.stringify(pdfData.info || {})}, pages: ${pdfData.numpages}`);
          }
        } catch (pdfParseError) {
          console.error("Error in PDF parsing:", pdfParseError);
          throw new Error(`PDF parsing failed: ${pdfParseError instanceof Error ? pdfParseError.message : "Unknown error"}`);
        }
      }
      
      // Preprocess the extracted text to clean up common PDF extraction issues
      console.log("Preprocessing PDF text to clean up extraction artifacts...");
      const originalLength = pdfContent.length;
      pdfContent = preprocessPdfText(pdfContent);
      console.log(`Text preprocessing complete. Length before: ${originalLength}, after: ${pdfContent.length}`);
      
    } catch (downloadError) {
      console.error("Error downloading or parsing PDF report:", downloadError);
      throw new Error(`Failed to process PDF: ${downloadError instanceof Error ? downloadError.message : "Unknown error"}`);
    }
    
    // If PDF content is too short, return error
    if (!pdfContent || pdfContent.length < 100) {
      return {
        summary: "The assessment report appears to be empty or could not be processed correctly.",
        strengths: ["PDF extraction failed"],
        developmentAreas: ["Unable to analyze report due to extraction issues"],
        recommendations: [
          "Please ensure the PDF is not password protected",
          "Check that the PDF contains actual text (not just images)",
          "Try converting the document to a different PDF format and re-upload"
        ],
        extractionMethod
      };
    }
    
    // Process the content using our improved document chunking and analysis system
    console.log(`Analyzing assessment report content (${pdfContent.length} chars) extracted via ${extractionMethod}`);
    
    // For large documents, use our chunking mechanism to avoid token limits
    let analysisResult;
    
    if (pdfContent.length > 10000) {
      console.log("Document is large, using chunking mechanism for processing");
      
      // Divide document into semantically meaningful chunks
      const chunks = chunkDocument(pdfContent);
      console.log(`Document divided into ${chunks.length} chunks for processing`);
      
      // Log chunk info for debugging
      chunks.forEach((chunk, index) => {
        console.log(`Chunk ${index + 1}: ${chunk.text.length} chars, importance: ${chunk.importance}, section: ${chunk.sectionTitle || 'N/A'}`);
      });
      
      // Process chunks and combine results
      analysisResult = await analyzeDocumentChunks(chunks);
      console.log("Successfully analyzed document using chunking mechanism");
    } else {
      // For smaller documents, use the standard approach
      console.log("Document is small enough for standard processing");
      analysisResult = await analyzeAssessmentReport(pdfContent);
    }
    
    // Add metadata about the extraction process
    return {
      ...analysisResult,
      extractionMethod,
      textLength: pdfContent.length,
      processingMethod: pdfContent.length > 10000 ? "chunked" : "standard"
    };
    
  } catch (error) {
    console.error("Error processing PDF assessment:", error);
    return {
      summary: "An error occurred while processing the assessment report.",
      strengths: [],
      developmentAreas: [],
      recommendations: [
        `Technical error: ${error instanceof Error ? error.message : "Unknown error"}`,
        "Please try uploading the document again in a different format",
        "If the problem persists, contact support for assistance"
      ]
    };
  }
}

// Function to analyze assessment data using OpenAI
async function analyzeAssessmentData(assessmentData: any) {
  try {
    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      console.warn("OpenAI API key is not configured, cannot generate assessment insights");
      return {
        summary: "Assessment insights generation requires an OpenAI API key. Please configure the OPENAI_API_KEY environment variable.",
        strengths: [],
        developmentAreas: [],
        recommendations: []
      };
    }

    // Extract question text for better context
    const questionTexts = assessmentData.assessment?.questions?.map((q: any) => ({
      id: q.id,
      text: q.question,
      competency: q.competency || q.category || 'Uncategorized'
    })) || [];
    
    // Process and format the assessment data for more meaningful analysis
    const formattedResponses = assessmentData.responses.map((r: any) => {
      return {
        relationship: r.relationship,
        answers: r.answers.map((a: any) => {
          // Find the question text for this answer
          const question = questionTexts.find((q: any) => q.id === a.questionId);
          return {
            questionId: a.questionId,
            rating: a.rating,
            questionText: question?.text || 'Unknown question',
            competency: question?.competency || 'Uncategorized'
          };
        })
      };
    });
    
    // Format self-assessment with question text
    const formattedSelfAssessment = assessmentData.selfAssessment.map((a: any) => {
      const question = questionTexts.find((q: any) => q.id === a.questionId);
      return {
        questionId: a.questionId,
        rating: a.rating,
        questionText: question?.text || 'Unknown question',
        competency: question?.competency || 'Uncategorized'
      };
    });

    // Compile the prompt for analysis
    const prompt = `
Analyze the following 360-degree assessment data. The assessment contains questions about different competencies. 
Each question is rated on a scale from 1-5 (1 being lowest, 5 being highest).

Self-assessment ratings: ${JSON.stringify(formattedSelfAssessment)}

Feedback from others: ${JSON.stringify(formattedResponses)}

Based on this data, please provide:
1. A concise summary of the overall assessment results
2. Key strengths (areas where self and others rate highly)
3. Development areas (areas where ratings are lower)
4. Blind spots (areas the person rates themselves higher than others do)
5. Hidden strengths (areas the person rates themselves lower than others do)
6. Specific, actionable recommendations for professional development

Format your response as a structured JSON with the following fields:
{
  "summary": "concise overall assessment summary",
  "strengths": ["strength 1", "strength 2", ...],
  "developmentAreas": ["area 1", "area 2", ...],
  "blindSpots": ["blind spot 1", "blind spot 2", ...],
  "hiddenStrengths": ["hidden strength 1", "hidden strength 2", ...],
  "recommendations": ["recommendation 1", "recommendation 2", ...]
}
`;

    console.log("Sending 360 assessment data to OpenAI for analysis");
    
    // Call OpenAI for analysis
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo", // Fallback to 3.5 if 4-turbo is not available
      messages: [
        { role: "system", content: "You are an expert in 360-degree assessments and professional development. Your task is to analyze assessment data and provide clear, actionable insights." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5
    });
    
    // Parse the insights from the AI response
    const insightsText = response.choices[0]?.message?.content || "{}";
    const insights = JSON.parse(insightsText);
    
    // Log success
    console.log("Successfully generated assessment insights from OpenAI");
    
    return insights;
  } catch (error) {
    console.error("Error in OpenAI assessment analysis:", error);
    return {
      summary: "Unable to generate insights at this time. Error: " + (error instanceof Error ? error.message : String(error)),
      strengths: [],
      developmentAreas: [],
      recommendations: []
    };
  }
}