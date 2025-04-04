import express, { Request, Response } from 'express';
import fileUpload from 'express-fileupload';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import { IStorage, storage } from '../storage';
import { s3Client } from '../utils/s3';
import { 
  uploadAssessmentReport, 
  processAssessmentReport, 
  checkForDuplicateReport 
} from '../utils/assessment-report-uploader';
import { requireAuth } from '../middleware/auth';

const router = express.Router();

// Add authentication middleware
router.use(requireAuth);

// Configure file upload middleware with improved reliability
router.use(fileUpload({
  createParentPath: true,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB max file size
  },
  abortOnLimit: true,
  responseOnLimit: "File size limit has been reached (50MB)",
  useTempFiles: true,
  tempFileDir: '/tmp/',
  debug: true, // Enable debug mode to get more logs about the upload process
  parseNested: false // Disable nested parsing which can cause issues with file uploads
}));

/**
 * Upload an assessment document
 * POST /api/assessment-documents/upload
 */
router.post("/upload", async (req: Request, res: Response) => {
  try {
    console.log("Assessment document upload request received", {
      hasUser: !!req.user,
      hasFiles: !!req.files,
      hasFile: req.files && !!req.files.file,
      contentType: req.headers['content-type'],
      body: Object.keys(req.body || {})
    });

    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    // Enhanced error handling for file upload
    if (!req.files) {
      console.error("No files object in the request");
      return res.status(400).json({ success: false, message: "No file uploaded - files object missing" });
    }
    
    let file: fileUpload.UploadedFile;
    
    // Handle different types of file uploads
    if (req.files.file) {
      // Direct file upload with 'file' field
      file = Array.isArray(req.files.file) ? req.files.file[0] : req.files.file;
    } else {
      // Try to find any file in the request
      const fileKeys = Object.keys(req.files);
      if (fileKeys.length === 0) {
        console.error("No file fields found in request");
        return res.status(400).json({ success: false, message: "No file uploaded - no file fields found" });
      }
      
      // Use the first file found
      const firstFileKey = fileKeys[0];
      file = Array.isArray(req.files[firstFileKey]) 
        ? req.files[firstFileKey][0] 
        : req.files[firstFileKey] as fileUpload.UploadedFile;
    }
    
    if (!file || !file.name) {
      console.error("Invalid file object:", file);
      return res.status(400).json({ success: false, message: "Invalid file uploaded" });
    }
    
    console.log("File received:", {
      name: file.name,
      size: file.size,
      mimetype: file.mimetype,
      tempFilePath: file.tempFilePath // Should be available with useTempFiles: true
    });
    
    const title = req.body?.title || file.name;
    const description = req.body?.description || '';
    
    // If useTempFiles is true, the file should already be saved
    let tempFilePath = file.tempFilePath;
    
    // If not, create a temp file manually
    if (!tempFilePath) {
      // Create a temporary directory for the file
      const tempDir = path.join(__dirname, '../../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      // Save the file temporarily
      tempFilePath = path.join(tempDir, `${uuidv4()}-${file.name}`);
      await file.mv(tempFilePath);
    }

    // Check for duplicates (optional)
    const isDuplicate = await checkForDuplicateReport(req.user.id, file.name, s3Client);
    if (isDuplicate) {
      // Clean up the temporary file
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
      return res.status(409).json({ 
        success: false, 
        message: "A similar assessment report has already been uploaded" 
      });
    }

    // Upload the file to S3
    const uploadResult = await uploadAssessmentReport({
      originalName: file.name,
      tempPath: tempFilePath,
      size: file.size,
      mimeType: file.mimetype,
      userId: req.user.id,
      title,
      description
    });

    // Create a document record in the database
    const document = await storage.createUserDocument({
      userId: req.user.id,
      title,
      documentType: 'assessment',
      fileKey: uploadResult.fileKey,
      url: uploadResult.url,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: uploadResult.metadata
    });

    return res.status(200).json({
      success: true,
      message: "Assessment report uploaded successfully",
      data: {
        document
      }
    });
  } catch (error) {
    console.error('Error uploading assessment document:', error);
    return res.status(500).json({
      success: false,
      message: "Failed to upload assessment report",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

/**
 * Analyze an existing assessment document to extract insights
 * POST /api/assessment-documents/:id/analyze
 */
router.post("/:id/analyze", async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({ success: false, message: "Invalid document ID" });
    }

    // Fetch the document
    const document = await storage.getUserDocumentById(documentId);
    if (!document) {
      return res.status(404).json({ success: false, message: "Document not found" });
    }

    // Check document ownership
    if (document.userId !== req.user.id) {
      return res.status(403).json({ 
        success: false, 
        message: "You don't have permission to analyze this document" 
      });
    }

    // Check document type
    if (document.documentType !== 'assessment') {
      return res.status(400).json({ 
        success: false, 
        message: "Document is not an assessment report" 
      });
    }

    // Process the document to extract text and analyze
    // Ensure we have a valid URL and fileKey before processing
    if (!document.url) {
      console.error('Missing URL for document analysis:', document.id);
      return res.status(400).json({
        success: false,
        message: "Document URL is missing, cannot process document"
      });
    }

    if (!document.fileKey) {
      console.error('Missing fileKey for document analysis:', document.id);
      return res.status(400).json({
        success: false,
        message: "Document file key is missing, cannot process document"
      });
    }
    
    const processResult = await processAssessmentReport(document.fileKey, document.url);

    // Update the document with analysis results
    const userDocument = document;
    const updatedDocument = await storage.updateUserDocument(userDocument.id, {
      metadata: {
        ...userDocument.metadata,
        fileSize: userDocument.metadata?.fileSize,
        mimeType: userDocument.metadata?.mimeType,
        uploadedAt: userDocument.metadata?.uploadedAt || new Date().toISOString(),
        description: userDocument.metadata?.description,
        assessmentInsights: {
          summary: processResult.insights.summary,
          strengths: processResult.insights.strengths,
          developmentAreas: processResult.insights.developmentAreas,
          recommendations: processResult.insights.recommendations
        },
        analyzedAt: new Date().toISOString()
      }
    });

    return res.status(200).json({
      success: true,
      message: "Assessment report analyzed successfully",
      data: {
        document: updatedDocument,
        insights: processResult.insights
      }
    });
  } catch (error) {
    console.error('Error analyzing assessment document:', error);
    return res.status(500).json({
      success: false,
      message: "Failed to analyze assessment report",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

/**
 * Get all assessment documents for the current user
 * GET /api/assessment-documents
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    // Get all assessment documents for the user
    const documents = await storage.getUserDocuments(req.user.id);
    
    // Filter for assessment documents
    const assessmentDocuments = documents.filter(doc => doc.documentType === 'assessment');

    return res.status(200).json({
      success: true,
      data: assessmentDocuments
    });
  } catch (error) {
    console.error('Error fetching assessment documents:', error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch assessment documents",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

/**
 * Get insights for a specific assessment document
 * GET /api/assessment-documents/:id/insights
 */
router.get("/:id/insights", async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({ success: false, message: "Invalid document ID" });
    }

    // Fetch the document
    const document = await storage.getUserDocumentById(documentId);
    if (!document) {
      return res.status(404).json({ success: false, message: "Document not found" });
    }

    // Check document ownership
    if (document.userId !== req.user.id) {
      return res.status(403).json({ 
        success: false, 
        message: "You don't have permission to access this document" 
      });
    }

    // Check if document has insights
    if (!document.metadata?.assessmentInsights) {
      return res.status(404).json({ 
        success: false, 
        message: "No insights available for this document. Analyze the document first." 
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        insights: document.metadata.assessmentInsights,
        analyzedAt: document.metadata.analyzedAt,
        document: {
          id: document.id,
          title: document.title,
          url: document.url,
          createdAt: document.createdAt
        }
      }
    });
  } catch (error) {
    console.error('Error fetching assessment insights:', error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch assessment insights",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export const assessmentDocumentAnalysisRouter = router;