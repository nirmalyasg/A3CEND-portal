import { Router, Request, Response } from "express";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { 
  analyzeAssessmentReport, 
  chunkDocument, 
  TextChunk,
  analyzeDocumentChunks,
  preprocessPdfText
} from "../utils/openai";
import { isOpenAIConfigured, testOpenAIAccess } from "../utils/openai-client";
import * as fileUpload from "express-fileupload";

const router = Router();

// Debugging endpoint to test OpenAI configuration
router.get("/test-openai", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    console.log("Testing OpenAI API access...");
    
    // Check if OpenAI is configured
    if (!isOpenAIConfigured()) {
      console.warn("OpenAI API key is not configured");
      return res.json({
        success: false,
        configured: false,
        message: "OpenAI API key is not configured"
      });
    }
    
    // Test direct API access
    const testResult = await testOpenAIAccess();
    console.log("OpenAI test result:", testResult);
    
    return res.json({
      success: testResult.success,
      configured: true,
      message: testResult.message
    });
  } catch (error) {
    console.error("Error testing OpenAI:", error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Debugging endpoint to directly test assessment analysis
router.post("/test-analysis", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { text } = req.body;
    
    if (!text || typeof text !== 'string' || text.length < 10) {
      return res.status(400).json({
        success: false,
        error: "Please provide valid text content (minimum 10 characters)"
      });
    }
    
    console.log(`Starting test analysis with text length: ${text.length} chars`);
    
    // Check if OpenAI is configured first
    if (!isOpenAIConfigured()) {
      return res.status(500).json({
        success: false,
        error: "OpenAI API key is not configured"
      });
    }
    
    // Call the OpenAI analysis directly
    const result = await analyzeAssessmentReport(text);
    
    res.json({
      success: true,
      data: result,
      meta: {
        textLength: text.length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("Error in test analysis:", error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Test endpoint for PDF processing and chunking
router.post("/test-pdf-processing", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    // Check for file upload
    if (!req.files || !req.files.pdfFile) {
      return res.status(400).json({
        success: false,
        error: "No PDF file uploaded. Please upload a file with the key 'pdfFile'"
      });
    }
    
    const pdfFile = req.files.pdfFile as fileUpload.UploadedFile;
    
    // Check file type
    if (!pdfFile.mimetype.includes('pdf')) {
      return res.status(400).json({
        success: false,
        error: "Uploaded file is not a PDF"
      });
    }
    
    console.log(`Processing uploaded PDF (${pdfFile.size} bytes)`);
    
    // Extract text from PDF
    let pdfText: string;
    try {
      // First check if the buffer is valid
      if (!pdfFile.data || !Buffer.isBuffer(pdfFile.data)) {
        console.error("Invalid PDF buffer - not a Buffer object");
        return res.status(400).json({
          success: false,
          error: "Invalid PDF file format - could not read file data"
        });
      }
      
      console.log(`PDF buffer size: ${pdfFile.data.length} bytes`);
      
      // Log first few bytes for debugging
      if (pdfFile.data.length > 20) {
        const header = pdfFile.data.slice(0, 20).toString('hex');
        console.log(`PDF header hex: ${header}`);
        console.log(`PDF header ASCII: ${pdfFile.data.slice(0, 20).toString().replace(/[^\x20-\x7E]/g, '.')}`);
      }
      
      // Use our custom wrapper to avoid debug mode issues
      const { parsePdf } = await import('../utils/pdf-parser');
      const pdfData = await parsePdf(pdfFile.data, {
        // Parse up to 10 pages max
        max: 10
      });
      
      if (!pdfData || !pdfData.text) {
        throw new Error("PDF parsing succeeded but no text was extracted");
      }
      
      pdfText = pdfData.text;
      console.log(`Raw PDF text extracted: ${pdfText.length} chars, ${pdfData.numpages} pages`);
    } catch (pdfError) {
      console.error("Error extracting text from PDF:", pdfError);
      return res.status(500).json({
        success: false,
        error: `PDF text extraction failed: ${pdfError instanceof Error ? pdfError.message : "Unknown error"}`,
        details: {
          fileSize: pdfFile.size,
          mimetype: pdfFile.mimetype,
          errorName: pdfError.name,
          errorStack: process.env.NODE_ENV === 'development' ? pdfError.stack : undefined
        }
      });
    }
    
    // Preprocess the text
    const preprocessedText = preprocessPdfText(pdfText);
    console.log(`Text after preprocessing: ${preprocessedText.length} chars`);
    
    // Create document chunks 
    const chunks = chunkDocument(preprocessedText);
    console.log(`Document chunked into ${chunks.length} parts`);
    
    // Return detailed information about the chunking process
    return res.json({
      success: true,
      originalTextLength: pdfText.length,
      preprocessedTextLength: preprocessedText.length,
      chunkCount: chunks.length,
      chunks: chunks.map((chunk: TextChunk) => ({
        sectionTitle: chunk.sectionTitle || "Unnamed Section",
        importance: chunk.importance,
        position: chunk.position,
        textLength: chunk.text.length,
        // Include a preview of the text (first 100 chars)
        textPreview: chunk.text.substring(0, 100) + "..."
      })),
      // Return a sample of the preprocessed text (first 500 chars)
      textSample: preprocessedText.substring(0, 500) + "..."
    });
    
  } catch (error) {
    console.error("Error in PDF processing test:", error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Test the entire PDF analysis pipeline 
router.post("/test-pdf-analysis", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    // Check for file upload
    if (!req.files || !req.files.pdfFile) {
      return res.status(400).json({
        success: false,
        error: "No PDF file uploaded. Please upload a file with the key 'pdfFile'"
      });
    }
    
    const pdfFile = req.files.pdfFile as fileUpload.UploadedFile;
    
    // Check file type
    if (!pdfFile.mimetype.includes('pdf')) {
      return res.status(400).json({
        success: false,
        error: "Uploaded file is not a PDF"
      });
    }
    
    // Check if OpenAI is configured
    if (!isOpenAIConfigured()) {
      return res.status(500).json({
        success: false,
        error: "OpenAI API key is not configured"
      });
    }
    
    console.log(`Testing full PDF analysis pipeline (${pdfFile.size} bytes)`);
    
    // Extract text from PDF
    let pdfText: string;
    try {
      // First check if the buffer is valid
      if (!pdfFile.data || !Buffer.isBuffer(pdfFile.data)) {
        console.error("Invalid PDF buffer - not a Buffer object");
        return res.status(400).json({
          success: false,
          error: "Invalid PDF file format - could not read file data"
        });
      }
      
      console.log(`PDF buffer size: ${pdfFile.data.length} bytes`);
      
      // Log first few bytes for debugging
      if (pdfFile.data.length > 20) {
        const header = pdfFile.data.slice(0, 20).toString('hex');
        console.log(`PDF header hex: ${header}`);
        console.log(`PDF header ASCII: ${pdfFile.data.slice(0, 20).toString().replace(/[^\x20-\x7E]/g, '.')}`);
      }
      
      // Use our custom wrapper to avoid debug mode issues
      const { parsePdf } = await import('../utils/pdf-parser');
      const pdfData = await parsePdf(pdfFile.data, {
        // Parse up to 10 pages max
        max: 10
      });
      
      if (!pdfData || !pdfData.text) {
        throw new Error("PDF parsing succeeded but no text was extracted");
      }
      
      pdfText = pdfData.text;
      console.log(`Raw PDF text extracted: ${pdfText.length} chars, ${pdfData.numpages} pages`);
    } catch (pdfError) {
      console.error("Error extracting text from PDF:", pdfError);
      return res.status(500).json({
        success: false,
        error: `PDF text extraction failed: ${pdfError instanceof Error ? pdfError.message : "Unknown error"}`,
        details: {
          fileSize: pdfFile.size,
          mimetype: pdfFile.mimetype,
          errorName: pdfError.name,
          errorStack: process.env.NODE_ENV === 'development' ? pdfError.stack : undefined
        }
      });
    }
    
    console.log(`Starting assessment analysis for PDF (${pdfText.length} chars)`);
    
    // Full pipeline: preprocessing + chunking + analysis
    const startTime = Date.now();
    const results = await analyzeAssessmentReport(pdfText);
    const duration = Date.now() - startTime;
    
    return res.json({
      success: true,
      data: results,
      meta: {
        textLength: pdfText.length,
        processingTime: `${(duration / 1000).toFixed(2)}s`,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error("Error in full PDF analysis:", error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export const debugAssessmentRouter = router;