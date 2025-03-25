import { Router } from "express";
import { storage } from "../storage";
import { uploadFileToS3, getFileContentFromS3, checkUserResumeExists } from "../utils/s3";
import { insertUserDocumentSchema, UserDocument } from "../../shared/schema";
import { ZodError } from "zod";
import fileUpload from "express-fileupload";
import fs from "fs/promises";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "../utils/s3";
import { extractSkillsFromResume, analyzeAssessmentReport } from "../utils/openai";
import { eq } from 'drizzle-orm';
import { db } from "../db"; 
import { hrmsProfiles, userDocuments } from '../../shared/schema'; 
import { DocumentProcessor } from '../services/document-processor'; 

const documentProcessor = new DocumentProcessor();

const router = Router();

// Add file upload middleware with proper configuration
router.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max file size
  useTempFiles: true,
  tempFileDir: '/tmp/',
  debug: true
}));

// Middleware to check authentication
const checkAuth = (req: any, res: any, next: any) => {
  if (!req.isAuthenticated()) {
    console.log("Authentication failed - user not authenticated");
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
};

// Use authentication check for all routes
router.use(checkAuth);

// Upload a document
router.post("/upload", async (req, res) => {
  console.log("Upload request received:", {
    user: req.user,
    files: req.files,
    body: req.body
  });

  try {
    if (!req.user?.id) {
      console.log("Unauthorized upload attempt - no user");
      return res.status(401).json({ message: "Authentication required" });
    }

    const file = req.files?.document as fileUpload.UploadedFile | undefined;
    if (!file) {
      console.log("No file uploaded");
      return res.status(400).json({ message: "No file uploaded" });
    }

    console.log("File received:", {
      name: file.name,
      size: file.size,
      mimetype: file.mimetype,
      tempFilePath: file.tempFilePath
    });

    const { title, documentType, description, courseId } = req.body;
    console.log("Document metadata:", { title, documentType, description, courseId });

    // Validate input
    const validatedData = insertUserDocumentSchema.parse({
      userId: req.user.id,
      title,
      documentType,
      metadata: {
        fileSize: file.size,
        mimeType: file.mimetype,
        description,
        uploadedAt: new Date().toISOString(),
      },
      isActive: true,
    });

    try {
      // Read file from temp location and verify content
      const fileBuffer = await fs.readFile(file.tempFilePath);
      console.log("File buffer size:", fileBuffer.length);

      if (fileBuffer.length === 0) {
        throw new Error('File content is empty');
      }

      // Upload to S3 with user-specific folder structure
      console.log("Attempting S3 upload");
      const { fileKey, url } = await uploadFileToS3(
        fileBuffer,
        file.name,
        file.mimetype,
        req.user.username,
        req.user.id,
        title,
        documentType
      );
      console.log("File uploaded to S3:", { fileKey, size: fileBuffer.length });

      // Clean up temp file
      await fs.unlink(file.tempFilePath).catch(err =>
        console.warn("Failed to clean up temp file:", err)
      );

      // Save document record
      const document: UserDocument = await storage.createUserDocument({
        ...validatedData,
        fileKey,
        url,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Process document if it's part of a course
      if (courseId) {
        console.log("Processing course document:", {
          courseId,
          documentId: document!.id,
          fileKey
        });

        const processingResult = await documentProcessor.processDocument({
          courseId: parseInt(courseId),
          contentId: document!.id,
          fileKey,
          title,
          metadata: {
            mimeType: file.mimetype,
            fileSize: file.size,
            uploadDate: new Date().toISOString(),
            description,
            documentType
          }
        });

        if (!processingResult.success) {
          console.warn("Document processing warning:", processingResult.error);
        }

        // Return success with processing status
        return res.status(200).json({
          success: true,
          data: {
            document,
            processing: processingResult
          },
          message: processingResult.success 
            ? "Document uploaded and processed successfully"
            : "Document uploaded but processing encountered issues"
        });
      }

      // If not a course document, just return success
      res.status(200).json({
        success: true,
        data: document,
        message: "Document uploaded successfully"
      });

    } catch (s3Error) {
      console.error("S3 upload error:", s3Error);
      res.status(500).json({
        success: false,
        message: s3Error instanceof Error ? s3Error.message : 'Unknown error'
      });
    }
  } catch (error) {
    console.error("Error uploading document:", error);
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid input",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to upload document'
    });
  }
});

// Add a route to get a signed URL for document download
router.get("/:id/download", async (req, res) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID"
      });
    }

    const document: UserDocument | undefined = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found"
      });
    }

    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this document"
      });
    }

    // Generate a new signed URL for the AWS S3 SDK
    // This is a fix for the type issue
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME || '',
      Key: document.fileKey || '',
    });

    // Cast to any to avoid TypeScript errors with the AWS SDK types
    const url = await getSignedUrl(s3Client as any, command as any, { expiresIn: 3600 });

    res.json({
      success: true,
      url
    });
  } catch (error) {
    console.error("Error generating download URL:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate download URL"
    });
  }
});

// Get user documents
router.get("/", async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }
    const documents = await storage.getUserDocuments(req.user.id);
    res.json({
      success: true,
      data: documents
    });
  } catch (error) {
    console.error("Error fetching documents:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch documents"
    });
  }
});

// Delete a document
router.delete("/:id", async (req, res) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID"
      });
    }

    const document: UserDocument | undefined = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found"
      });
    }

    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this document"
      });
    }

    await storage.deleteUserDocument(documentId);
    res.json({
      success: true,
      message: "Document deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting document:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete document"
    });
  }
});

// Extract skills from a resume
router.get("/:id/extract-skills", async (req, res) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID"
      });
    }

    // Get document details
    const document: UserDocument | undefined = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found"
      });
    }

    // Check if document belongs to the user
    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this document"
      });
    }

    // Check if document type is resume or assessment
    if (document.documentType !== 'resume' && document.documentType !== 'assessment') {
      return res.status(400).json({
        success: false,
        message: "Document must be a resume or assessment report"
      });
    }

    console.log("Starting skill extraction for document:", {
      id: document!.id,
      fileKey: document.fileKey,
      mimeType: document.metadata?.mimeType
    });

    // Get file content from S3
    console.log("Fetching file content from S3...");
    let fileContent: string | Buffer;
    if (document.fileKey) {
      fileContent = await getFileContentFromS3(document.fileKey);
      console.log("Received file content type:", typeof fileContent,
        Buffer.isBuffer(fileContent) ? `Buffer of length ${fileContent.length}` : `String of length ${fileContent.toString().length}`);
    } else {
      throw new Error("Document has no file key");
    }

    if (!fileContent) {
      console.error("No file content received from S3");
      throw new Error("Failed to retrieve file content from S3");
    }

    // Convert Buffer to string if needed
    const contentString = typeof fileContent === 'string' 
      ? fileContent 
      : fileContent.toString('utf-8');

    // Extract skills using OpenAI
    const skills = await extractSkillsFromResume(contentString);

    console.log("Skills extracted:", skills);

    // Get user's HRMS profile
    const profile = await storage.getHrmsProfile(req.user.id);
    if (!profile) {
      throw new Error("HRMS profile not found");
    }

    // Update the HRMS profile with extracted skills
    await db
      .update(hrmsProfiles)
      .set({
        extractedSkills: skills,
        updatedAt: new Date()
      })
      .where(eq(hrmsProfiles.id, profile.id));

    console.log("Updated HRMS profile with skills:", skills);

    res.json({
      success: true,
      data: { skills }
    });
  } catch (error) {
    console.error("Error extracting skills:", error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to extract skills"
    });
  }
});

// Extract assessment insights
router.get("/:id/extract-assessment", async (req, res) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID"
      });
    }

    // Get document details
    const document: UserDocument = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found"
      });
    }

    // Check if document belongs to the user
    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this document"
      });
    }

    // Check if document type is assessment
    if (document.documentType !== 'assessment') {
      return res.status(400).json({
        success: false,
        message: "Document is not an assessment report"
      });
    }

    console.log("Starting assessment analysis for document:", {
      id: document!.id,
      fileKey: document.fileKey,
      mimeType: document.metadata?.mimeType
    });

    // Get file content from S3
    console.log("Fetching file content from S3...");
    let fileContent: string | Buffer;
    if (document.fileKey) {
      fileContent = await getFileContentFromS3(document.fileKey);
      console.log("Received file content type:", typeof fileContent,
        Buffer.isBuffer(fileContent) ? `Buffer of length ${fileContent.length}` : `String of length ${fileContent.toString().length}`);
    } else {
      throw new Error("Document has no file key");
    }

    if (!fileContent) {
      console.error("No file content received from S3");
      throw new Error("Failed to retrieve file content from S3");
    }

    // Extract text from PDF if needed
    let textContent: string;
    if (document.metadata?.mimeType === 'application/pdf' || 
        (typeof fileContent === 'string' && fileContent.startsWith('%PDF')) ||
        Buffer.isBuffer(fileContent)) {
      
      console.log("Extracting text from PDF...");
      try {
        // Handle buffer conversion properly
        let buffer: Buffer;
        if (typeof fileContent === 'string') {
          buffer = Buffer.from(fileContent, 'binary');
        } else if (Buffer.isBuffer(fileContent)) {
          buffer = fileContent;
        } else {
          throw new Error("Unsupported file content type");
        }
        
        // Import dynamically to avoid issues
        // @ts-ignore - No declaration file for pdf-parse
        const pdfParse = await import('pdf-parse/lib/pdf-parse.js');
        const parsed = await pdfParse.default(buffer);
        
        if (!parsed || !parsed.text) {
          throw new Error("Failed to extract text from PDF - empty result");
        }
        
        textContent = parsed.text;
        console.log(`Extracted ${textContent.length} characters from PDF`);
        
        // If extracted text is very short, it might indicate a parsing problem
        if (textContent.length < 50) {
          console.warn("Very short text extracted from PDF - possible parsing issue");
        }
      } catch (pdfError) {
        console.error("Error extracting text from PDF:", pdfError);
        // If PDF parsing fails, attempt to use a different approach or metadata
        if (document.metadata?.description) {
          console.log("Using document description as fallback");
          textContent = `Assessment title: ${document.title}\nDescription: ${document.metadata.description}`;
        } else {
          console.log("Using basic metadata as fallback");
          textContent = `Assessment document titled: ${document.title}. Unable to extract PDF content.`;
        }
      }
    } else {
      // For non-PDF content, use the content as is
      textContent = typeof fileContent === 'string' ? fileContent : (fileContent as Buffer).toString('utf-8');
    }

    // Ensure textContent is defined
    if (!textContent) {
      throw new Error("Failed to extract text content from document");
    }
    
    // Log text content sample for debugging
    console.log("Text content sample for analysis (first 500 chars):", textContent.substring(0, 500));
    console.log("Text content length:", textContent.length);
    
    // Analyze assessment report using OpenAI
    console.log("Calling OpenAI assessmentInsights analysis...");
    const assessmentInsights = await analyzeAssessmentReport(textContent);
    console.log("Successfully received OpenAI analysis");
    
    console.log("Assessment insights extracted:", JSON.stringify(assessmentInsights, null, 2));

    // Update the document metadata with insights
    const updatedMetadata = {
      ...(document.metadata || {}),
      assessmentInsights: assessmentInsights,
      analyzedAt: new Date().toISOString(),
      // Ensure required fields have proper values
      uploadedAt: document.metadata?.uploadedAt || new Date().toISOString()
    };

    // Update document with assessment insights
    await db
      .update(userDocuments)
      .set({
        metadata: updatedMetadata,
        updatedAt: new Date()
      })
      .where(eq(userDocuments.id, document!.id));
    
    console.log("Updated document with assessment insights:", document!.id);

    res.json({
      success: true,
      data: { assessmentInsights: assessmentInsights }
    });
  } catch (error) {
    console.error("Error extracting assessment insights:", error);
    
    // Even if analysis fails, we'll save some error details to the document metadata
    // so the user can see what happened and try again without losing the upload
    try {
      // Get the existing document data
      const existingDoc = await db
        .select()
        .from(userDocuments)
        .where(eq(userDocuments.id, document!.id))
        .limit(1);
      
      if (existingDoc && existingDoc[0]) {
        // Update metadata with error information
        const errorMetadata = {
          ...(existingDoc[0].metadata || {}),
          analysisError: {
            message: error instanceof Error ? error.message : "Unknown error occurred during analysis",
            timestamp: new Date().toISOString()
          },
          // Make sure we have an uploadedAt value
          uploadedAt: existingDoc[0].metadata?.uploadedAt || new Date().toISOString()
        };
        
        // Update document with error metadata
        await db
          .update(userDocuments)
          .set({
            metadata: errorMetadata,
            updatedAt: new Date()
          })
          .where(eq(userDocuments.id, document!.id));
        
        console.log("Updated document with error information:", document!.id);
      }
    } catch (metadataError) {
      console.error("Failed to update document with error information:", metadataError);
    }
    
    // Provide a helpful message to the client
    const errorMessage = error instanceof Error 
      ? `Failed to analyze assessment: ${error.message}` 
      : "Failed to extract assessment insights";
      
    res.status(500).json({
      success: false,
      message: errorMessage,
      details: {
        documentId: document!.id,
        documentSaved: true,
        errorType: error instanceof Error ? error.constructor.name : 'Unknown',
        canRetry: true
      }
    });
  }
});

// Add new endpoint to check resume existence
router.get("/check-resume", async (req, res) => {
  try {
    if (!req.user?.username) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const hasResume = await checkUserResumeExists(req.user.username);

    // If has resume, get the resume document details
    let resumeDocument = null;
    if (hasResume && req.user?.id) {
      const documents = await storage.getUserDocuments(req.user.id);
      resumeDocument = documents.find(doc => doc.documentType === 'resume');
    }

    res.json({
      success: true,
      hasResume,
      resumeDocument
    });
  } catch (error) {
    console.error("Error checking resume existence:", error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to check resume existence"
    });
  }
});

// Debug endpoint to test PDF text extraction
router.get("/:id/extract-text", async (req, res) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID"
      });
    }

    // Get document details
    const document: UserDocument | undefined = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found"
      });
    }

    // Check if document belongs to the user
    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this document"
      });
    }

    console.log("Starting text extraction for document:", {
      id: document!.id,
      fileKey: document.fileKey,
      mimeType: document.metadata?.mimeType
    });

    // Get file content from S3
    console.log("Fetching file content from S3...");
    let fileContent: string | Buffer;
    if (document.fileKey) {
      fileContent = await getFileContentFromS3(document.fileKey);
      console.log("Received file content type:", typeof fileContent,
        Buffer.isBuffer(fileContent) ? `Buffer of length ${fileContent.length}` : `String of length ${fileContent.toString().length}`);
    } else {
      throw new Error("Document has no file key");
    }

    if (!fileContent) {
      console.error("No file content received from S3");
      throw new Error("Failed to retrieve file content from S3");
    }

    // Extract text from PDF if needed
    let textContent: string = "";
    let extractionMethod = "unknown";
    
    try {
      // For PDF files, try pdf-parse first
      if (document.metadata?.mimeType === 'application/pdf' || 
          (typeof fileContent === 'string' && fileContent.substr(0, 4).includes('%PDF')) ||
          (Buffer.isBuffer(fileContent) && fileContent.slice(0, 4).toString().includes('%PDF'))) {
        
        console.log("Attempting text extraction using pdf-parse...");
        try {
          // Handle buffer conversion properly
          let buffer: Buffer;
          if (typeof fileContent === 'string') {
            buffer = Buffer.from(fileContent, 'binary');
          } else if (Buffer.isBuffer(fileContent)) {
            buffer = fileContent;
          } else {
            throw new Error("Unsupported file content type");
          }
          
          // Import dynamically to avoid issues
          // @ts-ignore - No declaration file for pdf-parse
          const pdfParse = await import('pdf-parse/lib/pdf-parse.js');
          const parsed = await pdfParse.default(buffer);
          
          if (parsed && parsed.text && parsed.text.length > 0) {
            textContent = parsed.text;
            extractionMethod = "pdf-parse";
            console.log(`Successfully extracted ${textContent.length} characters from PDF using pdf-parse`);
          } else {
            console.log("pdf-parse returned empty or invalid result");
          }
        } catch (pdfError) {
          console.error("Error extracting text with pdf-parse:", pdfError);
        }
      }
      
      // If content is not a PDF or pdf-parse failed, use the raw content as text
      if (textContent.length === 0) {
        console.log("Falling back to raw content as text...");
        if (Buffer.isBuffer(fileContent)) {
          textContent = fileContent.toString('utf-8');
        } else {
          textContent = fileContent.toString();
        }
        extractionMethod = "raw-text";
        console.log(`Using raw content as text, length: ${textContent.length}`);
      }
    } catch (extractionError) {
      console.error("Error in text extraction:", extractionError);
      textContent = "Error extracting text: " + (extractionError instanceof Error ? extractionError.message : "Unknown error");
      extractionMethod = "error";
    }

    // Return debug information including extraction statistics
    res.json({
      success: true,
      document: {
        id: document!.id,
        title: document.title,
        documentType: document.documentType,
        mimeType: document.metadata?.mimeType
      },
      textExtraction: {
        method: extractionMethod,
        contentLength: textContent.length,
        excerpt: textContent.substring(0, 500) + (textContent.length > 500 ? "..." : ""),
        characterCount: textContent.length,
        wordCount: textContent.split(/\s+/).length,
        lineCount: textContent.split(/\r\n|\r|\n/).length
      }
    });
  } catch (error) {
    console.error("Error extracting text from document:", error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to extract text from document"
    });
  }
});

export const documentsRouter = router;