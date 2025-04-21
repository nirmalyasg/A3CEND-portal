import { Router, Request, Response } from "express";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { openai } from "../utils/openai-client";
import { parsePdf } from "../utils/pdf-parser";
import type { TextChunk } from "../utils/openai";
import { log } from "../vite";
import fs from "fs";
import path from "path";
import util from "util";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import { fileUploadMiddleware } from "../index";
import { uploadFileToS3WithMeta, testS3Connection, testBucketPath, testUpload } from "../utils/s3";

// Create a storage engine for multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, '/tmp');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

// Create the multer instance
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max file size
  },
  fileFilter: (req, file, cb) => {
    // Accept only PDF files
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('Only PDF files are allowed'));
    }
    cb(null, true);
  }
});

/**
 * Debug Routes for testing assessment PDF processing with improved error handling and diagnostics
 * Note: This router uses the app-level fileUpload middleware configured in server/index.ts
 */
const router = Router();

// Note: We rely on the app-level express-fileupload middleware
// which is configured in server/index.ts
// Additional middleware at the router level causes conflicts

/**
 * Preprocessing of PDF text to improve quality for analysis
 */
function preprocessPdfText(text: string): string {
  // Remove page headers/footers and unnecessary whitespace
  let cleaned = text.replace(/^.*\d+\s*$|^\s*(\d+)\s*$|\n\s*\d+\s*\n/gm, "\n");

  // Clean up excess newlines
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n");
  
  // Remove common PDF extraction artifacts
  cleaned = cleaned.replace(/\f/g, ""); // Form feed characters
  cleaned = cleaned.replace(/\u000C/g, ""); // Another form of form feed
  cleaned = cleaned.replace(/\r/g, ""); // Carriage returns

  // Fix broken sentences (when possible)
  cleaned = cleaned.replace(/(\w)-\n(\w)/g, "$1$2");
  
  // Remove excess whitespace
  cleaned = cleaned.replace(/[ \t]+/g, " ");
  cleaned = cleaned.replace(/\n[ \t]+/g, "\n");
  
  return cleaned.trim();
}

/**
 * Identify sections and divide text into meaningful chunks
 */
function chunkDocument(fullText: string, maxChunkSize: number = 4000): TextChunk[] {
  // Detect common section patterns in assessment documents
  const sectionPatterns = [
    // Major section headers
    { pattern: /^([A-Z][A-Z\s]{3,}:?)$/m, importance: 0.9 },
    { pattern: /^(SECTION \d+:[\s\w]+)$/mi, importance: 0.9 },
    // Numbered section headers
    { pattern: /^(\d+\.\d*)\s+([A-Z][\w\s]+)$/m, importance: 0.8 },
    { pattern: /^(\d+)\.\s+([A-Z][\w\s]+)$/m, importance: 0.7 },
    // Named sections
    { pattern: /^(STRENGTHS|WEAKNESSES|DEVELOPMENT AREAS|RECOMMENDATIONS|SUMMARY|CONCLUSION|INTRODUCTION|OVERVIEW|BACKGROUND|ASSESSMENT RESULTS)$/mi, importance: 0.9 },
    { pattern: /^([A-Z][\w\s]+:)$/m, importance: 0.5 },
    // Common assessment sections
    { pattern: /^(Competency (?:Analysis|Assessment|Evaluation|Rating|Score):?\s*[\w\s]+)$/mi, importance: 0.8 },
    { pattern: /^([\w\s]+ (?:Assessment|Analysis|Profile|Score|Rating):?)$/m, importance: 0.7 }
  ];

  // Find all possible section breaks with their importance
  type SectionMarker = { 
    title: string; 
    importance: number; 
    position: number;
    text: string;
  };
  
  const sections: SectionMarker[] = [];
  
  // Always include the beginning of the document as a section
  sections.push({
    title: "Introduction",
    importance: 0.8,
    position: 0,
    text: ""
  });

  // Find all sections based on the patterns
  for (const {pattern, importance} of sectionPatterns) {
    // Use regex.exec in a loop instead of matchAll for better compatibility
    const regex = new RegExp(pattern, 'gm');
    let match;
    while ((match = regex.exec(fullText)) !== null) {
      if (match.index !== undefined) {
        const title = match[0].replace(/^\d+\.\d*\s*/, '').replace(/\s+$/, '');
        sections.push({
          title,
          importance,
          position: match.index,
          text: match[0]
        });
      }
    }
  }

  // Sort sections by position
  sections.sort((a, b) => a.position - b.position);

  // Create chunks from sections (merging small sections if necessary)
  const chunks: TextChunk[] = [];
  let currentChunk: TextChunk | null = null;
  let currentSize = 0;

  // If no sections are detected, use fallback chunking strategy
  if (sections.length <= 1) {
    // Fallback to simple paragraph-based chunking
    const paragraphs = fullText.split(/\n\s*\n/);
    let currentText = "";
    let chunkImportance = 0.5; // Default importance
    
    for (const paragraph of paragraphs) {
      if (currentText.length + paragraph.length > maxChunkSize && currentText.length > 0) {
        chunks.push({
          text: currentText,
          importance: chunkImportance,
          position: chunks.length,
          sectionTitle: `Chunk ${chunks.length + 1}`
        });
        currentText = paragraph;
      } else {
        if (currentText.length > 0) currentText += "\n\n";
        currentText += paragraph;
      }
    }
    
    if (currentText.length > 0) {
      chunks.push({
        text: currentText,
        importance: chunkImportance,
        position: chunks.length,
        sectionTitle: `Chunk ${chunks.length + 1}`
      });
    }
    
    return chunks;
  }

  // Process identified sections
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    const nextPosition = i < sections.length - 1 ? sections[i + 1].position : fullText.length;
    const sectionText = fullText.substring(section.position, nextPosition);
    const sectionSize = sectionText.length;

    // If this section alone is too big, split it further
    if (sectionSize > maxChunkSize) {
      // Split large section into paragraphs
      const paragraphs = sectionText.split(/\n\s*\n/);
      let paragraphChunk = "";
      
      for (const paragraph of paragraphs) {
        // If adding this paragraph exceeds max size, create a new chunk
        if (paragraphChunk.length + paragraph.length > maxChunkSize && paragraphChunk.length > 0) {
          chunks.push({
            text: paragraphChunk,
            importance: section.importance,
            position: chunks.length,
            sectionTitle: `${section.title} (part ${chunks.length + 1})`
          });
          paragraphChunk = paragraph;
        } else {
          if (paragraphChunk.length > 0) paragraphChunk += "\n\n";
          paragraphChunk += paragraph;
        }
      }
      
      // Add the final paragraph chunk if it's not empty
      if (paragraphChunk.length > 0) {
        chunks.push({
          text: paragraphChunk,
          importance: section.importance,
          position: chunks.length,
          sectionTitle: `${section.title} (part ${chunks.length + 1})`
        });
      }
    } 
    // Can we add this section to the current chunk?
    else if (currentChunk && currentSize + sectionSize <= maxChunkSize) {
      currentChunk.text += sectionText;
      currentSize += sectionSize;
      // If this section is more important, update the chunk title
      if (currentChunk.importance === undefined || section.importance > currentChunk.importance) {
        currentChunk.sectionTitle = section.title;
        currentChunk.importance = section.importance;
      }
    } 
    // Start a new chunk with this section
    else {
      if (currentChunk) {
        chunks.push(currentChunk);
      }
      currentChunk = {
        text: sectionText,
        importance: section.importance,
        position: chunks.length,
        sectionTitle: section.title
      };
      currentSize = sectionSize;
    }
  }

  // Add the last chunk if it exists
  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}

/**
 * Test the PDF processing pipeline
 * Returns detailed information about the processing steps and chunk analysis
 * Using multer middleware for reliable file uploads
 */
router.post("/test-pdf-processing", requireAuth, upload.single('pdfFile'), async (req: Request, res: Response) => {
  console.log("⚡ Processing PDF for analysis test with multer", {
    hasFile: !!req.file,
    contentType: req.headers['content-type'],
    contentLength: req.headers['content-length'],
    body: typeof req.body === 'object' ? Object.keys(req.body) : 'No body fields'
  });

  try {
    // Check if a file was uploaded
    if (!req.file) {
      console.error("🚫 No file was uploaded with multer");
      return res.status(400).json({ 
        success: false, 
        error: "No file was uploaded. Please submit a PDF file with field name 'pdfFile'.", 
        requestHeaders: {
          contentType: req.headers['content-type'],
          contentLength: req.headers['content-length']
        }
      });
    }
    
    const startTime = Date.now();
    
    // File was uploaded successfully with multer
    console.log(`📄 Processing PDF with multer: ${req.file.originalname}, size: ${req.file.size} bytes, path: ${req.file.path}`);
    
    // Read the file from the file system (multer already saved it)
    let pdfBuffer: Buffer;
    try {
      pdfBuffer = fs.readFileSync(req.file.path);
      console.log(`Read ${pdfBuffer.length} bytes from ${req.file.path}`);
    } catch (readError) {
      console.error("Error reading uploaded file:", readError);
      return res.status(500).json({
        success: false,
        error: `Failed to read uploaded file: ${readError instanceof Error ? readError.message : 'Unknown error'}`
      });
    }
    
    // Double-check buffer exists and has content
    if (!pdfBuffer || pdfBuffer.length === 0) {
      console.error("PDF buffer is empty after processing upload");
      return res.status(400).json({
        success: false,
        error: "Received empty PDF file or failed to process upload"
      });
    }

    // Extract text from PDF
    console.log(`Parsing PDF file: ${req.file.originalname}, size: ${pdfBuffer.length} bytes`);
    
    let pdfData;
    try {
      pdfData = await parsePdf(pdfBuffer);
    } catch (pdfError: unknown) {
      console.error("PDF parsing error:", pdfError);
      return res.status(400).json({ 
        success: false, 
        error: `Failed to parse PDF: ${pdfError instanceof Error ? pdfError.message : 'Unknown PDF parsing error'}`
      });
    }
    
    const originalText = pdfData.text;
    console.log(`Extracted ${originalText.length} characters of text from PDF`);
    
    // Preprocess the text
    const preprocessedText = preprocessPdfText(originalText);
    console.log(`Preprocessed text is ${preprocessedText.length} characters`);
    
    // Chunk the document
    const chunks = chunkDocument(preprocessedText);
    console.log(`Document split into ${chunks.length} chunks`);

    // Add character counts to chunks for display
    const displayChunks = chunks.map(chunk => ({
      ...chunk,
      textLength: chunk.text.length,
      textPreview: chunk.text.substring(0, 200) + (chunk.text.length > 200 ? '...' : '')
    }));
    
    // Upload the file to S3 (optional - if it fails, we still return text analysis)
    let uploadResult;
    let skipS3Upload = false;
    
    try {
      // Verify AWS credentials are available
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY || !process.env.S3_BUCKET_NAME) {
        console.warn('AWS credentials or bucket name missing - skipping S3 upload');
        skipS3Upload = true;
      }
      
      if (!skipS3Upload) {
        // Get user info from the request for the S3 path
        const userId = req.user?.id || 1;
        const username = req.user?.username || 'anonymous';
        const documentType = 'assessment';
        
        console.log(`Uploading file to S3 for user ${username} (ID: ${userId}), filename: ${req.file.originalname}`);
        console.log(`File details: size=${pdfBuffer.length} bytes, mimetype=${req.file.mimetype || 'application/pdf'}`);
        
        // Upload file to S3
        uploadResult = await uploadFileToS3WithMeta(
          pdfBuffer,
          req.file.originalname,
          req.file.mimetype || 'application/pdf',
          username,
          userId,
          req.file.originalname,
          documentType
        );
        
        console.log('S3 upload result:', uploadResult);
      }
    } catch (uploadError) {
      console.error('Failed to upload file to S3:', uploadError);
      console.error('Error details:', uploadError instanceof Error ? uploadError.stack : String(uploadError));
      // Continue with processing - we'll note the error but still return the text analysis
      uploadResult = { 
        success: false,
        error: uploadError instanceof Error ? uploadError.message : String(uploadError)
      };
    }
    
    // Return detailed processing results
    const processingTime = Date.now() - startTime;
    return res.json({
      success: true,
      originalTextLength: originalText.length,
      preprocessedTextLength: preprocessedText.length,
      chunkCount: chunks.length,
      processingTime: `${processingTime}ms`,
      textSample: preprocessedText.substring(0, 1000) + (preprocessedText.length > 1000 ? '...' : ''),
      uploadResult: uploadResult || { error: 'File was not uploaded to S3' },
      chunks: displayChunks
    });
    
  } catch (error: unknown) {
    console.error("Error in PDF processing:", error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error during PDF processing' 
    });
  }
});

/**
 * Analyzes each chunk of an assessment document
 * @param chunks Array of text chunks to analyze
 * @param userId Optional user ID for authentication tracking
 */
async function analyzeDocumentChunks(chunks: TextChunk[], userId?: number): Promise<{
  success: boolean;
  data?: any;
  meta?: any;
  error?: string;
}> {
  try {
    const startTime = Date.now();
    
    // Analysis prompt with detailed instructions for assessment reports
    const baseSystemPrompt = `
You are an expert in analyzing 360-degree feedback and performance assessment reports.
Your task is to carefully analyze assessment content and extract key insights.

Analyze the provided assessment report segment and extract:
1. Key strengths and specific competencies the person excels in
2. Development areas or competencies that need improvement
3. Pertinent scores, ratings, or metrics mentioned (if any)
4. Notable feedback from raters/reviewers
5. Any recommendations for development

Format all extracted data in a structured way that can be easily combined with analysis of other report segments.
`;

    // Process each chunk individually
    const chunkResults = [];
    for (const chunk of chunks) {
      // Weight prompts by section importance
      let systemPrompt = baseSystemPrompt;
      if (chunk.sectionTitle?.toLowerCase().includes('strengths')) {
        systemPrompt += "\nThis segment focuses on strengths. Pay particular attention to competencies highlighted as strengths and supporting evidence.";
      } else if (chunk.sectionTitle?.toLowerCase().includes('development') || chunk.sectionTitle?.toLowerCase().includes('weakness')) {
        systemPrompt += "\nThis segment focuses on development areas. Pay particular attention to competencies requiring development and recommended actions.";
      }
      
      // Process chunk with OpenAI
      try {
        // Try to get JSON response for better structured data
        const response = await openai.chat.completions.create({
          model: "gpt-4-turbo",
          messages: [
            { role: "system", content: systemPrompt + "\n\nFormat your response as JSON with 'strengths' and 'developmentAreas' as arrays of objects (each with 'competency' and 'description' fields)." },
            { role: "user", content: `Assessment report segment (${chunk.sectionTitle || 'Untitled Section'}):\n\n${chunk.text}` }
          ],
          temperature: 0.2,
          response_format: { type: "json_object" }
        });
        
        const analysis = response.choices[0]?.message?.content || "";
        chunkResults.push({
          sectionTitle: chunk.sectionTitle,
          importance: chunk.importance,
          length: chunk.text.length,
          analysis
        });
        console.log(`Successfully analyzed chunk "${chunk.sectionTitle}" (${chunk.text.length} chars)`);
      } catch (chunkError: unknown) {
        console.error(`Error analyzing chunk "${chunk.sectionTitle}":`, chunkError);
        chunkResults.push({
          sectionTitle: chunk.sectionTitle,
          importance: chunk.importance,
          length: chunk.text.length,
          error: chunkError instanceof Error ? chunkError.message : 'Unknown error',
          analysis: null
        });
      }
    }
    
    // Meta-analysis to combine results
    const summaryPrompt = `
You are an expert assessment analyst. Review and synthesize these analysis segments from different parts of a 360-degree assessment report.

Create a comprehensive, unified assessment summary with these components:
1. Overall Summary (2-3 paragraphs)
2. Personality Profile (if enough information is available)
3. Key Strengths (list with descriptions)
4. Development Areas (list with descriptions)
5. Recommendations for Development (actionable next steps)

Present this information in a structured JSON format with these keys:
- summary
- personality (optional)
- strengths (array of objects with competency/name and description)
- developmentAreas (array of objects with competency/name, description, and advice)
- recommendations

Only include sections where you have sufficient information to provide value.
`;

    // Combine all successful analyses
    const combinedAnalyses = chunkResults
      .filter(r => r.analysis)
      .map(r => `=== ${r.sectionTitle} ===\n${r.analysis}`)
      .join("\n\n");
    
    // Final meta-analysis
    const finalResponse = await openai.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { role: "system", content: summaryPrompt },
        { role: "user", content: combinedAnalyses }
      ],
      temperature: 0.2,
      response_format: { type: "json_object" }
    });
    
    // Parse the JSON response
    let parsedResult = {};
    try {
      parsedResult = JSON.parse(finalResponse.choices[0]?.message?.content || "{}");
    } catch (parseError: unknown) {
      console.error("Error parsing JSON from OpenAI:", parseError);
      console.log("Raw content:", finalResponse.choices[0]?.message?.content);
      parsedResult = { 
        summary: "Error parsing results into structured format. Please see raw analysis.",
        raw: finalResponse.choices[0]?.message?.content 
      };
    }
    
    // Process the parsed result to ensure all arrays are properly structured
    // First ensure we're working with a real object with a proper type
    const parsedObject = typeof parsedResult === 'object' && parsedResult !== null 
      ? parsedResult as Record<string, unknown>
      : {};
    
    const cleanedResult: {
      summary: string;
      strengths: Array<{competency: string; description: string}>;
      developmentAreas: Array<{competency: string; description: string}>;
      recommendations: Array<{text: string}>;
      processingMethod?: string;
      extractionMethod?: string;
      chunkCount?: number;
      textLength?: number;
    } = {
      summary: typeof parsedObject.summary === 'string' ? parsedObject.summary : "Assessment analysis complete.",
      strengths: [],
      developmentAreas: [],
      recommendations: []
    };
    
    // Ensure strengths is an array of objects
    if (parsedObject.strengths) {
      if (Array.isArray(parsedObject.strengths)) {
        cleanedResult.strengths = parsedObject.strengths.map((item: any) => {
          // Handle if item is a string
          if (typeof item === 'string') {
            return { competency: item, description: item };
          }
          // Handle if item is an object but missing fields
          return {
            competency: item.competency || item.name || "Unnamed Strength",
            description: item.description || item.competency || item.name || "No description available"
          };
        });
      } else if (typeof parsedObject.strengths === 'object') {
        // Handle if strengths is an object with keys
        cleanedResult.strengths = Object.entries(parsedObject.strengths as Record<string, unknown>).map(([key, value]) => ({
          competency: key,
          description: typeof value === 'string' ? value : JSON.stringify(value)
        }));
      }
    }
    
    // Ensure developmentAreas is an array of objects
    if (parsedObject.developmentAreas) {
      if (Array.isArray(parsedObject.developmentAreas)) {
        cleanedResult.developmentAreas = parsedObject.developmentAreas.map((item: any) => {
          // Handle if item is a string
          if (typeof item === 'string') {
            return { competency: item, description: item };
          }
          // Handle if item is an object but missing fields
          return {
            competency: item.competency || item.name || "Unnamed Development Area",
            description: item.description || item.competency || item.name || "No description available"
          };
        });
      } else if (typeof parsedObject.developmentAreas === 'object') {
        // Handle if developmentAreas is an object with keys
        cleanedResult.developmentAreas = Object.entries(parsedObject.developmentAreas as Record<string, unknown>).map(([key, value]) => ({
          competency: key,
          description: typeof value === 'string' ? value : JSON.stringify(value)
        }));
      }
    }
    
    // Ensure recommendations is an array of objects
    if (parsedObject.recommendations) {
      if (Array.isArray(parsedObject.recommendations)) {
        cleanedResult.recommendations = parsedObject.recommendations.map((item: any) => {
          // Handle if item is a string
          if (typeof item === 'string') {
            return { text: item };
          }
          // Handle if item is an object but missing fields
          return {
            text: item.text || item.recommendation || "No recommendation text available"
          };
        });
      } else if (typeof parsedObject.recommendations === 'object') {
        // Handle if recommendations is an object with keys
        cleanedResult.recommendations = Object.entries(parsedObject.recommendations as Record<string, unknown>).map(([key, value]) => ({
          text: typeof value === 'string' ? value : JSON.stringify(value)
        }));
      }
    }

    // Include additional meta information
    cleanedResult.processingMethod = 'improved';
    cleanedResult.extractionMethod = 'openai';
    cleanedResult.chunkCount = chunks.length;
    cleanedResult.textLength = chunks.reduce((acc, chunk) => acc + chunk.text.length, 0);
    
    // Return combined results
    const processingTime = Date.now() - startTime;
    return {
      success: true,
      data: cleanedResult,
      meta: {
        processingTime: `${processingTime}ms`,
        chunkCount: chunks.length,
        textLength: chunks.reduce((acc, chunk) => acc + chunk.text.length, 0),
        analysisSegments: chunkResults.length
      }
    };
  } catch (error: unknown) {
    console.error("Error in assessment analysis:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error during analysis'
    };
  }
}

/**
 * Test the S3 connection and return diagnostics
 * This endpoint helps troubleshoot S3 upload/configuration issues
 */
router.get("/test-s3-connection", async (req: Request, res: Response) => {
  console.log("Testing S3 connection and configuration...");
  
  try {
    // First, test the basic S3 connection
    const connectionResult = await testS3Connection();
    console.log("S3 connection test result:", connectionResult);
    
    // Test bucket path
    const bucketPathResult = await testBucketPath("Assessment Reports");
    console.log("Bucket path test result:", bucketPathResult);
    
    // Test a simple upload if connection is successful
    let uploadTestResult = null;
    if (connectionResult.success) {
      try {
        uploadTestResult = await testUpload();
        console.log("Upload test result:", uploadTestResult);
      } catch (uploadError) {
        console.error("Upload test failed:", uploadError);
        uploadTestResult = { 
          success: false, 
          error: uploadError instanceof Error ? uploadError.message : 'Unknown upload error' 
        };
      }
    }
    
    // Return all test results
    return res.json({
      success: true,
      connection: connectionResult,
      bucketPath: bucketPathResult,
      upload: uploadTestResult,
      environment: {
        region: process.env.AWS_REGION || 'eu-north-1',
        accessKeyConfigured: !!process.env.AWS_ACCESS_KEY_ID,
        secretKeyConfigured: !!process.env.AWS_SECRET_ACCESS_KEY,
        bucketName: process.env.S3_BUCKET_NAME || 'a3cendkb'
      }
    });
  } catch (error) {
    console.error("S3 test failed:", error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error during S3 testing'
    });
  }
});

/**
 * Test the full PDF analysis pipeline
 * Extracts text, chunks the document, analyzes with AI, and returns insights
 * Using multer middleware for reliable file uploads
 */
router.post("/test-pdf-analysis", requireAuth, upload.single('pdfFile'), async (req: Request, res: Response) => {
  console.log("⚡ Starting full PDF analysis test with multer", {
    hasFile: !!req.file,
    contentType: req.headers['content-type'],
    contentLength: req.headers['content-length'],
    body: typeof req.body === 'object' ? Object.keys(req.body) : 'No body fields'
  });
  
  try {
    // Check if a file was uploaded
    if (!req.file) {
      console.error("🚫 No file was uploaded with multer");
      return res.status(400).json({ 
        success: false, 
        error: "No file was uploaded. Please submit a PDF file with field name 'pdfFile'.", 
        requestHeaders: {
          contentType: req.headers['content-type'],
          contentLength: req.headers['content-length']
        }
      });
    }
    
    // File was uploaded successfully with multer
    console.log(`📄 Processing PDF for analysis with multer: ${req.file.originalname}, size: ${req.file.size} bytes, path: ${req.file.path}`);
    
    // Read the file from the file system (multer already saved it)
    let pdfBuffer: Buffer;
    try {
      pdfBuffer = fs.readFileSync(req.file.path);
      console.log(`Read ${pdfBuffer.length} bytes from ${req.file.path}`);
    } catch (readError) {
      console.error("Error reading uploaded file:", readError);
      return res.status(500).json({
        success: false,
        error: `Failed to read uploaded file: ${readError instanceof Error ? readError.message : 'Unknown error'}`
      });
    }
    
    // Double-check buffer exists and has content
    if (!pdfBuffer || pdfBuffer.length === 0) {
      console.error("PDF buffer is empty after processing upload");
      return res.status(400).json({
        success: false,
        error: "Received empty PDF file or failed to process upload"
      });
    }

    // Extract text from PDF
    console.log(`Parsing PDF for full analysis: ${req.file.originalname}, size: ${pdfBuffer.length} bytes`);
    
    let pdfData;
    try {
      pdfData = await parsePdf(pdfBuffer);
    } catch (pdfError: unknown) {
      console.error("PDF parsing error:", pdfError);
      return res.status(400).json({ 
        success: false, 
        error: `Failed to parse PDF: ${pdfError instanceof Error ? pdfError.message : 'Unknown PDF parsing error'}`
      });
    }
    
    const originalText = pdfData.text;
    console.log(`Extracted ${originalText.length} characters from PDF`);
    
    // Preprocess the text
    const preprocessedText = preprocessPdfText(originalText);
    console.log(`Preprocessed ${preprocessedText.length} characters for analysis`);
    
    // Chunk the document
    const chunks = chunkDocument(preprocessedText);
    console.log(`Split document into ${chunks.length} chunks for analysis`);

    // Check for authenticated user
    const userId = req.user?.id;
    if (!userId) {
      console.error("⚠️ Authenticated user ID not found when analyzing PDF");
      console.log("Auth debug info:", {
        isAuthenticated: req.isAuthenticated ? req.isAuthenticated() : false,
        hasUser: !!req.user,
        userId: req.user?.id
      });
    } else {
      console.log(`✅ Confirmed authenticated user ID: ${userId}`);
    }
    
    // Analyze the chunks
    const analysisResults = await analyzeDocumentChunks(chunks, userId);
    
    // Return the analysis results
    return res.json(analysisResults);
    
  } catch (error: unknown) {
    console.error("Error in PDF analysis:", error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error during PDF analysis' 
    });
  }
});

/**
 * Analyze a document by URL
 * This endpoint allows for analysis of a document that's already uploaded to S3
 * using its URL directly, without requiring a new file upload
 */
router.post("/analyze-by-url", requireAuth, async (req: Request, res: Response) => {
  console.log("⚡ Starting document analysis by URL", {
    body: typeof req.body === 'object' ? Object.keys(req.body) : 'No body fields',
    hasUrl: !!req.body.documentUrl,
    documentId: req.body.documentId || 'No document ID provided'
  });
  
  try {
    // Check if document URL was provided
    const documentUrl = req.body.documentUrl;
    if (!documentUrl) {
      console.error("🚫 No document URL provided");
      return res.status(400).json({ 
        success: false, 
        error: "No document URL was provided. Please include 'documentUrl' in your request." 
      });
    }
    
    console.log(`📄 Processing document for analysis from URL: ${documentUrl}`);
    
    // Download the file from the URL
    let pdfBuffer: Buffer;
    try {
      // Use node-fetch or axios to download the file
      const response = await fetch(documentUrl);
      if (!response.ok) {
        throw new Error(`Failed to download document: ${response.status} ${response.statusText}`);
      }
      
      pdfBuffer = Buffer.from(await response.arrayBuffer());
      console.log(`Downloaded ${pdfBuffer.length} bytes from ${documentUrl}`);
    } catch (downloadError) {
      console.error("Error downloading document:", downloadError);
      return res.status(500).json({
        success: false,
        error: `Failed to download document: ${downloadError instanceof Error ? downloadError.message : 'Unknown error'}`
      });
    }
    
    // Double-check buffer exists and has content
    if (!pdfBuffer || pdfBuffer.length === 0) {
      console.error("PDF buffer is empty after downloading");
      return res.status(400).json({
        success: false,
        error: "Downloaded empty PDF file or failed to retrieve document"
      });
    }

    // Extract text from PDF
    console.log(`Parsing PDF for analysis from URL, size: ${pdfBuffer.length} bytes`);
    
    let pdfData;
    try {
      pdfData = await parsePdf(pdfBuffer);
    } catch (pdfError: unknown) {
      console.error("PDF parsing error:", pdfError);
      return res.status(400).json({ 
        success: false, 
        error: `Failed to parse PDF: ${pdfError instanceof Error ? pdfError.message : 'Unknown PDF parsing error'}`
      });
    }
    
    const originalText = pdfData.text;
    console.log(`Extracted ${originalText.length} characters from PDF`);
    
    // Preprocess the text
    const preprocessedText = preprocessPdfText(originalText);
    console.log(`Preprocessed ${preprocessedText.length} characters for analysis`);
    
    // Chunk the document
    const chunks = chunkDocument(preprocessedText);
    console.log(`Split document into ${chunks.length} chunks for analysis`);

    // Check for authenticated user
    const userId = req.user?.id;
    if (!userId) {
      console.error("⚠️ Authenticated user ID not found when analyzing PDF by URL");
      console.log("Auth debug info:", {
        isAuthenticated: req.isAuthenticated ? req.isAuthenticated() : false,
        hasUser: !!req.user,
        userId: req.user?.id
      });
    } else {
      console.log(`✅ Confirmed authenticated user ID: ${userId}`);
    }
    
    // Analyze the chunks
    const analysisResults = await analyzeDocumentChunks(chunks, userId);
    
    // Return the analysis results
    return res.json(analysisResults);
    
  } catch (error: unknown) {
    console.error("Error in document analysis by URL:", error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error during document analysis' 
    });
  }
});

// Export the router for use in the application
export { router as debugAssessmentImprovedRouter };