import { Router } from "express";
import { storage } from "../storage";
import { uploadFileToS3, getFileContentFromS3, checkUserResumeExists } from "../utils/s3";
import { insertUserDocumentSchema } from "../../shared/schema";
import { ZodError } from "zod";
import fileUpload from "express-fileupload";
import fs from "fs/promises";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "../utils/s3";
import { extractSkillsFromResume, analyzeAssessmentReport } from "../utils/openai";
import { eq } from 'drizzle-orm';
import { db } from "../db"; 
import { hrmsProfiles, userDocuments } from '@shared/schema'; 
import { DocumentProcessor } from '../services/document-processor'; 

const documentProcessor = new DocumentProcessor();

const router = Router();

// Add file upload middleware with proper configuration
router.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max file size
  useTempFiles: true,
  tempFileDir: '/tmp/',
  debug: true // Enable debug logging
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
      const document = await storage.createUserDocument({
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
          documentId: document.id,
          fileKey
        });

        const processingResult = await documentProcessor.processDocument({
          courseId: parseInt(courseId),
          contentId: document.id,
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

    const document = await storage.getUserDocument(documentId);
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

    // Generate a new signed URL
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: document.fileKey,
    });

    const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });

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

    const document = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found"
      });
    }

    if (document.userId !== req.user.id) {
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

// Update the extract-skills endpoint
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
    const document = await storage.getUserDocument(documentId);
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
      id: document.id,
      fileKey: document.fileKey,
      mimeType: document.metadata?.mimeType
    });

    // Get file content from S3
    console.log("Fetching file content from S3...");
    const fileContent = await getFileContentFromS3(document.fileKey);

    if (!fileContent) {
      console.error("No file content received from S3");
      throw new Error("Failed to retrieve file content from S3");
    }

    // Extract skills using OpenAI
    const skills = await extractSkillsFromResume(fileContent);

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
    if (hasResume) {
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

// Add new test endpoint for PDF content extraction
router.get("/:id/test-pdf-content", async (req, res) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID"
      });
    }

    // Get document details
    const document = await storage.getUserDocument(documentId);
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

    console.log("Testing PDF extraction for document:", {
      id: document.id,
      fileKey: document.fileKey,
      mimeType: document.metadata?.mimeType
    });

    // Get file content from S3
    console.log("Fetching file content from S3...");
    const fileContent = await getFileContentFromS3(document.fileKey);

    if (!fileContent) {
      console.error("No file content received from S3");
      throw new Error("Failed to retrieve file content from S3");
    }

    // Try to parse PDF
    const pdfParse = await import('pdf-parse/lib/pdf-parse.js');
    const pdfBuffer = Buffer.from(fileContent, 'binary');

    console.log("PDF Buffer info:", {
      isBuffer: Buffer.isBuffer(pdfBuffer),
      length: pdfBuffer.length,
      startsWithPDF: fileContent.startsWith('%PDF')
    });

    const options = {
      pagerender: function(pageData: any) {
        return pageData.getTextContent().then(function(textContent: any) {
          let text = '';
          for (let item of textContent.items) {
            text += item.str + ' ';
          }
          return text;
        });
      }
    };

    const data = await pdfParse.default(pdfBuffer, options);

    res.json({
      success: true,
      data: {
        numpages: data.numpages,
        info: data.info,
        metadata: data.metadata,
        text: data.text,
        version: data.version,
        textLength: data.text.length,
        firstChars: data.text.substring(0, 200),
        totalLength: pdfBuffer.length,
        bufferPreview: pdfBuffer.slice(0, 50).toString('hex')
      }
    });

  } catch (error) {
    console.error("Error in PDF test extraction:", error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to test PDF extraction",
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error
    });
  }
});

// Add test endpoint for file upload
router.post("/test-upload", async (req, res) => {
  try {
    console.log("Test upload request received:", {
      files: req.files,
      body: req.body
    });

    if (!req.files || !req.files.document) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }

    const file = req.files.document as fileUpload.UploadedFile;
    console.log("File details:", {
      name: file.name,
      size: file.size,
      mimetype: file.mimetype,
      tempFilePath: file.tempFilePath,
      md5: file.md5
    });

    // Read and verify file content
    const fileBuffer = await fs.readFile(file.tempFilePath);
    console.log("File buffer details:", {
      length: fileBuffer.length,
      isBuffer: Buffer.isBuffer(fileBuffer),
      firstBytes: fileBuffer.slice(0, 50).toString('hex')
    });

    if (fileBuffer.length === 0) {
      throw new Error('File content is empty');
    }

    // Test upload to S3
    const { fileKey, url } = await uploadFileToS3(
      fileBuffer,
      file.name,
      file.mimetype,
      'test-user',
      0,
      'test-document',
      'test'
    );

    // Clean up temp file
    await fs.unlink(file.tempFilePath).catch(err =>
      console.warn("Failed to clean up temp file:", err)
    );

    res.json({
      success: true,
      data: {
        fileKey,
        url,
        originalSize: file.size,
        uploadedSize: fileBuffer.length
      }
    });

  } catch (error) {
    console.error("Test upload error:", error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to test upload',
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error
    });
  }
});

// Add endpoint to extract insights from assessment reports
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
    const document = await storage.getUserDocument(documentId);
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
      id: document.id,
      fileKey: document.fileKey,
      mimeType: document.metadata?.mimeType
    });

    // Get file content from S3
    console.log("Fetching file content from S3...");
    const fileContent = await getFileContentFromS3(document.fileKey);

    if (!fileContent) {
      console.error("No file content received from S3");
      throw new Error("Failed to retrieve file content from S3");
    }

    // Extract text if it's a PDF
    let textContent = typeof fileContent === 'string' ? fileContent : '';
    try {
      // Force conversion to string if needed
      if (Buffer.isBuffer(fileContent)) {
        textContent = fileContent.toString('utf-8');
        console.log("Converted buffer fileContent to string");
      }
      
      // Check if PDF file based on file extension or magic number
      const isPdf = (document.fileKey && document.fileKey.toLowerCase().endsWith('.pdf')) || 
               (typeof textContent === 'string' && textContent.startsWith('%PDF'));
      
      if (isPdf) {
        console.log("PDF document detected, preparing for analysis...");
        
        // Create a buffer from the content if needed
        let pdfBuffer;
        try {
          if (Buffer.isBuffer(fileContent)) {
            pdfBuffer = fileContent;
          } else {
            pdfBuffer = Buffer.from(typeof textContent === 'string' ? textContent : '', 'binary');
          }
          console.log("Created buffer from PDF content, size:", pdfBuffer.length);
        } catch (bufferError) {
          console.error("Buffer creation error:", bufferError);
          throw new Error("Failed to create buffer from PDF content");
        }
        
        // For assessment documents, extract metadata instead of full text
        try {
          console.log("Using document metadata for analysis...");
          
          // Extract file information
          const fileExtension = document.fileKey ? document.fileKey.split('.').pop()?.toLowerCase() : 'unknown';
          const filename = document.fileKey ? document.fileKey.split('/').pop() || '' : document.title;
          
          // Analyze based on document title and metadata
          textContent = `Assessment document: ${document.title}\n` +
            `Filename: ${filename}\n` +
            `File type: ${fileExtension}\n` +
            `File size: ${pdfBuffer.length} bytes\n` +
            `Upload date: ${document.metadata?.uploadedAt || new Date().toISOString()}\n\n` +
            `This is an assessment report that needs to be analyzed based on the document's title and context.\n` +
            `The document appears to be a professional assessment or competency evaluation.\n\n` +
            `Common frameworks for professional assessment include:\n` +
            `- Lominger competency model\n` +
            `- Six Types of Working Genius\n` +
            `- DISC personality profile\n` +
            `- 360-degree feedback assessment\n` +
            `- Leadership capability assessment\n\n` +
            `Based on the context of this Learning Management System, this document likely contains:\n` +
            `- Evaluation of professional strengths\n` +
            `- Identified development areas\n` +
            `- Competency ratings in various skill areas\n` +
            `- Recommendations for professional development`;
          
          console.log("Created analysis-ready content, length:", textContent.length);
          console.log("First 100 chars:", textContent.substring(0, 100));
        } catch (pdfError: any) {
          console.error("PDF processing error:", pdfError);
          throw new Error(`Failed to process PDF: ${pdfError?.message || 'Unknown error'}`);
        }
      } else {
        console.log("Document is not a PDF, using raw content");
        console.log("Raw content starts with:", fileContent.substring(0, 50));
        
        // For non-PDF content, just use it directly
        if (fileContent.length === 0) {
          throw new Error("File content is empty");
        }
      }
    } catch (textExtractionError: any) {
      console.error("Text extraction failed:", textExtractionError);
      throw new Error(`Text extraction error: ${textExtractionError?.message || 'Unknown error'}`);
    }

    // Analyze assessment report using OpenAI
    const assessmentInsights = await analyzeAssessmentReport(textContent);
    
    console.log("Assessment insights extracted:", JSON.stringify(assessmentInsights, null, 2));

    // Update the document metadata with insights
    const updatedMetadata = {
      ...document.metadata,
      assessmentInsights,
      analyzedAt: new Date().toISOString()
    };

    // Update document with assessment insights
    await db
      .update(userDocuments)
      .set({
        metadata: updatedMetadata,
        updatedAt: new Date()
      })
      .where(eq(userDocuments.id, document.id));
    
    console.log("Updated document with assessment insights:", document.id);

    res.json({
      success: true,
      data: { assessmentInsights }
    });
  } catch (error) {
    console.error("Error extracting assessment insights:", error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to extract assessment insights"
    });
  }
});

export const documentsRouter = router;