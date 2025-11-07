import { Router } from "express";
import { storage } from "../storage";
import {
  uploadFileToS3,
  uploadFileToS3WithMeta,
  getFileContentFromS3,
  checkUserResumeExists,
} from "../utils/s3";
import { insertUserDocumentSchema, UserDocument } from "../../shared/schema";
import { ZodError } from "zod";
import fileUpload from "express-fileupload";
import fs from "fs/promises";
import fsSync from "fs";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "../utils/s3";
import {
  extractSkillsFromResume,
  preprocessPdfText,
  analyzeAssessmentReport,
} from "../utils/openai";
import { parsePdf } from "../utils/pdf-parser";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { hrmsProfiles, userDocuments } from "../../shared/schema";
import { DocumentProcessor } from "../services/document-processor";
import { sendReportSharedEmailToCoach } from "../utils/email";

const documentProcessor = new DocumentProcessor();

const router = Router();

// Add file upload middleware with proper configuration
router.use(
  fileUpload({
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max file size
    useTempFiles: true,
    tempFileDir: "/tmp/",
    debug: true,
    safeFileNames: true,
    preserveExtension: true,
    parseNested: true,
    createParentPath: true,
    abortOnLimit: true,
  }),
);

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
    body: req.body,
  });

  try {
    if (!req.user?.id) {
      console.log("Unauthorized upload attempt - no user");
      return res.status(401).json({ message: "Authentication required" });
    }

    console.log("File upload request details:", {
      hasFiles: !!req.files,
      fileKeys: req.files ? Object.keys(req.files) : [],
      contentType: req.headers["content-type"],
      contentLength: req.headers["content-length"],
    });

    if (!req.files) {
      console.error(
        "No files were uploaded - express-fileupload middleware may not be configured correctly",
      );
      return res
        .status(400)
        .json({ success: false, message: "No files were uploaded" });
    }

    if (!req.files.document) {
      console.error(
        "No document field in the upload - received fields:",
        Object.keys(req.files),
      );
      return res.status(400).json({
        success: false,
        message: "No file uploaded with field name 'document'",
      });
    }

    const file = req.files.document as fileUpload.UploadedFile | undefined;
    if (!file) {
      console.log("No file uploaded - document field exists but is empty");
      return res
        .status(400)
        .json({ success: false, message: "No file content found" });
    }

    console.log("File received:", {
      name: file.name,
      size: file.size,
      mimetype: file.mimetype,
      tempFilePath: file.tempFilePath,
    });

    const {
      title,
      documentType,
      description,
      courseId,
      metadata: metadataStr,
    } = req.body;
    const isShared = req.body?.isShared === "true";
    let assessmentAssignmentId = req.body?.assessmentAssignmentId;
    assessmentAssignmentId = assessmentAssignmentId
      ? parseInt(assessmentAssignmentId)
      : null;
    console.log("Document metadata:", {
      title,
      documentType,
      description,
      courseId,
      metadata: metadataStr,
    });

    // Parse custom metadata if provided as a string
    let customMetadata = {};
    if (metadataStr) {
      try {
        customMetadata = JSON.parse(metadataStr);
        console.log("Parsed custom metadata:", customMetadata);
      } catch (err) {
        console.error("Failed to parse custom metadata:", err);
      }
    }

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
        ...customMetadata, // Add assessment ID and other metadata if provided
      },
      isActive: true,
      isShared,
      assessmentAssignmentId,
    });

    try {
      // Read file from temp location and verify content
      const fileBuffer = await fs.readFile(file.tempFilePath);
      console.log("File buffer size:", fileBuffer.length);

      if (fileBuffer.length === 0) {
        throw new Error("File content is empty");
      }

      // Upload to S3 with user-specific folder structure and metadata
      console.log("Attempting S3 upload");
      const { fileKey, url } = await uploadFileToS3WithMeta(
        fileBuffer,
        file.name,
        file.mimetype,
        req.user.username,
        req.user.id,
        title,
        documentType,
      );
      console.log("File uploaded to S3:", { fileKey, size: fileBuffer.length });

      // Clean up temp file
      await fs
        .unlink(file.tempFilePath)
        .catch((err) => console.warn("Failed to clean up temp file:", err));

      // Save document record
      const document: UserDocument = await storage.createUserDocument({
        ...validatedData,
        fileKey,
        url,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        isShared,
        assessmentAssignmentId,
      });

      if (isShared) {
        const assignment = await storage.getAssessmentAssignment(
          assessmentAssignmentId,
        );
        if (assignment) {
          const assignedByUser = assignment?.assignedByUser;
          if (assignedByUser?.userType === "coach") {
            const reportLink = url;
            await sendReportSharedEmailToCoach(
              req.user?.displayName,
              assignedByUser?.displayName,
              assignedByUser?.email,
              reportLink,
            );
          }
        }
      }

      // Process document if it's part of a course
      if (courseId) {
        console.log("Processing course document:", {
          courseId,
          documentId: document!.id,
          fileKey,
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
            documentType,
          },
        });

        if (!processingResult.success) {
          console.warn("Document processing warning:", processingResult.error);
        }

        // Return success with processing status
        return res.status(200).json({
          success: true,
          data: {
            document,
            processing: processingResult,
          },
          message: processingResult.success
            ? "Document uploaded and processed successfully"
            : "Document uploaded but processing encountered issues",
        });
      }

      // If not a course document, just return success
      res.status(200).json({
        success: true,
        data: document,
        message: "Document uploaded successfully",
      });
    } catch (s3Error) {
      console.error("S3 upload error:", s3Error);
      res.status(500).json({
        success: false,
        message: s3Error instanceof Error ? s3Error.message : "Unknown error",
      });
    }
  } catch (error) {
    console.error("Error uploading document:", error);
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid input",
        errors: error.errors,
      });
    }
    res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to upload document",
    });
  }
});
//share a doc
router.patch("/:id/share", async (req, res) => {
  try {
    const isShared = req.body?.isShared;
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }
    const document = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }
    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to share this document",
      });
    }
    const [updated] = await db
      .update(userDocuments)
      .set({
        isShared,
        updatedAt: new Date(),
      })
      .where(eq(userDocuments.id, documentId))
      .returning();
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }
    const assignment = await storage.getAssessmentAssignment(
      updated?.assessmentAssignmentId,
    );
    if (assignment) {
      const assignedByUser = assignment?.assignedByUser;
      if (assignedByUser?.userType === "coach") {
        const reportLink = updated.url;
        const response = await sendReportSharedEmailToCoach(
          req.user?.displayName,
          assignedByUser?.displayName,
          assignedByUser?.email,
          reportLink,
        );
        console.log("Email sent to coach:", response);
      }
    }

    res.json({
      success: true,
      message: "Document shared successfully",
    });
  } catch (e) {
    console.error("Error sharing document:", e);
    res.status(500).json({
      success: false,
      message: e instanceof Error ? e.message : "Failed to share document",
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
        message: "Invalid document ID",
      });
    }

    const document: UserDocument | undefined =
      await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this document",
      });
    }

    // Generate a new signed URL for the AWS S3 SDK
    // This is a fix for the type issue
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME || "",
      Key: document.fileKey || "",
    });

    // Cast to any to avoid TypeScript errors with the AWS SDK types
    const url = await getSignedUrl(s3Client as any, command as any, {
      expiresIn: 3600,
    });

    res.json({
      success: true,
      url,
    });
  } catch (error) {
    console.error("Error generating download URL:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate download URL",
    });
  }
});

// Get user documents
router.get("/", async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }
    if (req.user?.userType === "coach") {
      const learnerId = req.query?.learnerId;
      const coach = await storage.getCoachByUserId(req.user.id);
      const documents = await storage.getCoachLearnerReportByCoachAndLearnerId(
        coach.id,
        learnerId,
      );
      console.log("documents", JSON.stringify(documents, null, 2));

      // Refresh URLs for coach documents
      const { refreshDocumentUrls } = await import(
        "../utils/document-url-refresher"
      );
      const coachDocuments = documents
        ? documents.map((doc) => doc?.document).filter(Boolean)
        : [];
      const documentsWithFreshUrls = await refreshDocumentUrls(coachDocuments);

      res.json({
        success: true,
        data: documentsWithFreshUrls,
      });
      return;
    }
    const documents = await storage.getUserDocuments(req.user.id);

    // Refresh expired S3 URLs for all user documents
    const { refreshDocumentUrls } = await import(
      "../utils/document-url-refresher"
    );
    const documentsWithFreshUrls = await refreshDocumentUrls(documents);

    res.json({
      success: true,
      data: documentsWithFreshUrls,
    });
  } catch (error) {
    console.error("Error fetching documents:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch documents",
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
        message: "Invalid document ID",
      });
    }

    const document: UserDocument | undefined =
      await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this document",
      });
    }

    // Delete the file from S3 if it exists
    let s3DeleteResult = { success: true, message: "No S3 file to delete" };
    if (document.fileKey) {
      try {
        const { deleteFileFromS3 } = await import("../utils/s3");
        const deleted = await deleteFileFromS3(document.fileKey);
        s3DeleteResult = {
          success: deleted,
          message: deleted
            ? `Successfully deleted file from S3: ${document.fileKey}`
            : `Failed to delete file from S3: ${document.fileKey}`,
        };
        console.log("S3 file deletion result:", s3DeleteResult);
      } catch (s3Error) {
        console.error("Error deleting file from S3:", s3Error);
        s3DeleteResult = {
          success: false,
          message:
            s3Error instanceof Error
              ? s3Error.message
              : "Unknown S3 deletion error",
        };
      }
    }

    // Delete the document record from the database
    await storage.deleteUserDocument(documentId);

    res.json({
      success: true,
      message: "Document deleted successfully",
      s3Result: s3DeleteResult,
    });
  } catch (error) {
    console.error("Error deleting document:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete document",
    });
  }
});

// Check if user has uploaded and analyzed an assessment document
router.get("/check-assessment-document/:assessmentId?", async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Get the assessment ID from the route parameter
    const assessmentId = req.params.assessmentId
      ? parseInt(req.params.assessmentId)
      : undefined;
    // Also check for assignment ID in query params (for context-aware document lookup)
    const assignmentId = req.query.assignmentId
      ? parseInt(req.query.assignmentId.toString())
      : undefined;

    console.log(
      `Checking assessment document status for user: ${req.user.id}, assessmentId: ${assessmentId || "not specified"}, assignmentId: ${assignmentId || "not specified"}`,
    );

    // Get user's documents of type 'assessment'
    const allUserDocuments = await storage.getUserDocuments(req.user.id);
    let assessmentDocuments = allUserDocuments.filter(
      (doc) => doc.documentType === "assessment",
    );

    // PRIORITY 1: If assignmentId is provided, find documents uploaded for that specific assignment
    if (assignmentId) {
      const assignmentSpecificDocs = assessmentDocuments.filter(
        (doc) => doc.assessmentAssignmentId === assignmentId,
      );

      if (assignmentSpecificDocs.length > 0) {
        console.log(
          `Found ${assignmentSpecificDocs.length} documents uploaded for assignment ${assignmentId}`,
        );
        assessmentDocuments = assignmentSpecificDocs;
      } else {
        console.log(
          `No documents found for assignment ${assignmentId}, checking by assessment ID`,
        );
      }
    }

    // PRIORITY 2: If assessmentId is provided and we haven't found assignment-specific docs,
    // try to find the assignment and match by assignment ID
    if (
      assessmentId &&
      assessmentDocuments.length ===
        allUserDocuments.filter((doc) => doc.documentType === "assessment")
          .length
    ) {
      // Find assignments for this assessment and this user
      try {
        const assignments =
          await storage.getAssessmentAssignmentByAssessmentIdAndUserId(
            assessmentId,
            req.user.id,
          );

        if (assignments && assignments.length > 0) {
          // Look for documents uploaded for any of these assignments
          const assignmentIds = assignments.map((a) => a.id);
          console.log(
            `Found ${assignments.length} assignments for assessment ${assessmentId}: ${assignmentIds}`,
          );

          const assignmentBasedDocs = assessmentDocuments.filter((doc) =>
            assignmentIds.includes(doc.assessmentAssignmentId || -1),
          );

          if (assignmentBasedDocs.length > 0) {
            console.log(
              `Found ${assignmentBasedDocs.length} documents for assignments of assessment ${assessmentId}`,
            );
            assessmentDocuments = assignmentBasedDocs;
          }
        }
      } catch (err) {
        console.error(
          `Error finding assignments for assessment ${assessmentId}:`,
          err,
        );
      }
    }

    console.log(
      `Found ${assessmentDocuments.length} assessment documents for user:`,
      req.user.id,
    );

    // DEBUG: Log which filtering step was taken
    console.log("=== DEBUGGING DOCUMENT MATCHING ===");
    console.log(
      `Total assessment documents: ${allUserDocuments.filter((doc) => doc.documentType === "assessment").length}`,
    );
    console.log(`Documents after filtering: ${assessmentDocuments.length}`);

    // Debug: Log all user assessment documents to see what exists
    console.log(
      "Debug - All user assessment documents:",
      allUserDocuments
        .filter((doc) => doc.documentType === "assessment")
        .map((doc) => ({
          id: doc.id,
          title: doc.title,
          assessmentAssignmentId: doc.assessmentAssignmentId,
          metadata: doc.metadata,
          createdAt: doc.createdAt,
        })),
    );

    // Debug: Log filtered documents
    console.log(
      "Debug - Filtered assessment documents:",
      assessmentDocuments.map((doc) => ({
        id: doc.id,
        title: doc.title,
        assessmentAssignmentId: doc.assessmentAssignmentId,
        metadata: doc.metadata,
        createdAt: doc.createdAt,
      })),
    );
    console.log("=== END DEBUGGING ===");

    if (assessmentDocuments.length === 0) {
      return res.json({
        success: true,
        hasAssessmentDocument: false,
        hasAnalyzedAssessment: false,
        assessmentDocument: null,
      });
    }

    // Get the most recent assessment document
    const latestAssessmentDocument = assessmentDocuments.sort((a, b) => {
      const dateA = a.updatedAt || a.createdAt || new Date(); // Provide default date to avoid null
      const dateB = b.updatedAt || b.createdAt || new Date(); // Provide default date to avoid null
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    })[0];

    console.log("Latest assessment document:", {
      id: latestAssessmentDocument.id,
      title: latestAssessmentDocument.title,
      hasMetadata: !!latestAssessmentDocument.metadata,
    });

    // Check if the document has been analyzed (has assessmentInsights or aiAnalysis in metadata)
    const hasAnalyzedAssessment = !!(
      latestAssessmentDocument.metadata &&
      (latestAssessmentDocument.metadata.assessmentInsights ||
        latestAssessmentDocument.metadata.aiAnalysis)
    );

    // Generate fresh URL using the generic utility
    const { refreshDocumentUrl } = await import(
      "../utils/document-url-refresher"
    );
    const freshDocument = await refreshDocumentUrl(latestAssessmentDocument);

    return res.json({
      success: true,
      hasAssessmentDocument: true,
      hasAnalyzedAssessment,
      assessmentDocument: freshDocument,
    });
  } catch (error) {
    console.error("Error checking assessment document:", error);
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to check assessment document status",
      hasAssessmentDocument: false,
      hasAnalyzedAssessment: false,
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
        message: "Invalid document ID",
      });
    }

    // Get document details
    const document: UserDocument | undefined =
      await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    // Check if document belongs to the user
    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this document",
      });
    }

    // Check if document type is resume or assessment
    if (
      document.documentType !== "resume" &&
      document.documentType !== "assessment"
    ) {
      return res.status(400).json({
        success: false,
        message: "Document must be a resume or assessment report",
      });
    }

    console.log("Starting skill extraction for document:", {
      id: document!.id,
      fileKey: document.fileKey,
      mimeType: document.metadata?.mimeType,
    });

    // Get file content from S3
    console.log("Fetching file content from S3...");
    let fileContent: string | Buffer;
    if (document.fileKey) {
      fileContent = await getFileContentFromS3(document.fileKey);
      console.log(
        "Received file content type:",
        typeof fileContent,
        Buffer.isBuffer(fileContent)
          ? `Buffer of length ${fileContent.length}`
          : `String of length ${fileContent.toString().length}`,
      );
    } else {
      throw new Error("Document has no file key");
    }

    if (!fileContent) {
      console.error("No file content received from S3");
      throw new Error("Failed to retrieve file content from S3");
    }

    // Convert Buffer to string if needed
    const contentString =
      typeof fileContent === "string"
        ? fileContent
        : fileContent.toString("utf-8");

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
        updatedAt: new Date(),
      })
      .where(eq(hrmsProfiles.id, profile.id));

    console.log("Updated HRMS profile with skills:", skills);

    res.json({
      success: true,
      data: { skills },
    });
  } catch (error) {
    console.error("Error extracting skills:", error);
    res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to extract skills",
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
        message: "Invalid document ID",
      });
    }

    // Get document details
    const document = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    // Now document is guaranteed to be non-null
    const userDocument: UserDocument = document;

    // Check if document belongs to the user
    if (userDocument.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this document",
      });
    }

    // Check if document type is assessment
    if (userDocument.documentType !== "assessment") {
      return res.status(400).json({
        success: false,
        message: "Document is not an assessment report",
      });
    }

    console.log("Starting assessment analysis for document:", {
      id: userDocument.id,
      fileKey: userDocument.fileKey,
      mimeType: userDocument.metadata?.mimeType,
    });

    // Get file content from S3
    console.log("Fetching file content from S3...");
    let fileContent: string | Buffer;
    if (userDocument.fileKey) {
      fileContent = await getFileContentFromS3(userDocument.fileKey);
      console.log(
        "Received file content type:",
        typeof fileContent,
        Buffer.isBuffer(fileContent)
          ? `Buffer of length ${fileContent.length}`
          : `String of length ${fileContent.toString().length}`,
      );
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
      // For PDF files, use our improved PDF parser
      if (
        document.metadata?.mimeType === "application/pdf" ||
        (typeof fileContent === "string" &&
          fileContent.substr(0, 4).includes("%PDF")) ||
        (Buffer.isBuffer(fileContent) &&
          fileContent.slice(0, 4).toString().includes("%PDF"))
      ) {
        console.log("Attempting text extraction using improved PDF parser...");
        try {
          // Handle buffer conversion properly
          let buffer: Buffer;
          if (typeof fileContent === "string") {
            buffer = Buffer.from(fileContent, "binary");
          } else if (Buffer.isBuffer(fileContent)) {
            buffer = fileContent;
          } else {
            throw new Error("Unsupported file content type");
          }

          // Log buffer details for debugging
          console.log(
            `PDF buffer validated: ${buffer.length} bytes, starts with: ${buffer.slice(0, 20).toString("hex")}`,
          );

          // Use our custom PDF parser that handles the debug mode issues and validation
          const result = await parsePdf(buffer);
          console.log(
            "PDF parsing completed successfully. Pages:",
            result.numpages,
          );

          if (!result || !result.text) {
            throw new Error("Failed to extract text from PDF - empty result");
          }

          // Use the preprocessing function to clean up the text
          textContent = preprocessPdfText(result.text);
          console.log(
            `Extracted and preprocessed ${textContent.length} characters from PDF`,
          );
          extractionMethod = "custom-pdf-parser";
          console.log(
            `Extracted ${textContent.length} characters from PDF using ${extractionMethod}`,
          );

          // Detect and warn about potential OCR issues
          if (textContent.length < buffer.length / 1000) {
            console.warn(
              "Very low text-to-file-size ratio detected. PDF might need OCR processing.",
            );
          }
        } catch (pdfError) {
          console.error("Primary PDF extraction failed:", pdfError);

          // Try an alternative extraction approach if the first one fails
          console.log("Attempting alternative PDF text extraction...");
          try {
            // Fall back to simpler extraction for corrupt/troublesome PDFs
            let buffer: Buffer =
              typeof fileContent === "string"
                ? Buffer.from(fileContent, "binary")
                : (fileContent as Buffer);

            // Use a more lenient approach - extract by page with reduced options
            const pdfParse = await import("pdf-parse/lib/pdf-parse.js");

            // Try extracting pages individually and concatenate
            let combinedText = "";
            const maxPages = 30; // Limit to first 30 pages to avoid timeouts

            for (let i = 1; i <= maxPages; i++) {
              try {
                const pageResult = await pdfParse.default(buffer, {
                  max: 1,
                  page: i,
                });

                if (pageResult && pageResult.text) {
                  combinedText += pageResult.text + "\n\n";
                  console.log(
                    `Successfully extracted page ${i} with ${pageResult.text.length} chars`,
                  );
                }
              } catch (pageError) {
                console.log(`Skipping problematic page ${i}`);
                // Continue with other pages
              }

              // Stop if we've gathered a reasonable amount of text
              if (combinedText.length > 10000) break;
            }

            if (combinedText.length > 100) {
              textContent = combinedText;
              extractionMethod = "pdf-parse-page-by-page";
              console.log(
                `Extracted ${textContent.length} characters using alternative page-by-page method`,
              );
            } else {
              throw new Error(
                "Page-by-page extraction yielded insufficient text",
              );
            }
          } catch (fallbackError) {
            console.error(
              "Alternative PDF extraction also failed:",
              fallbackError,
            );

            // Last resort - try to extract anything that looks like text
            console.log("Using raw text extraction as last resort");
            try {
              let rawText: string;
              if (Buffer.isBuffer(fileContent)) {
                // Try to extract text from raw buffer
                rawText = fileContent.toString("utf-8");
              } else {
                rawText = fileContent as string;
              }

              // Use regex to extract anything that looks like text (at least 3 words)
              const textMatches = rawText.match(
                /[A-Za-z0-9\s.,;:'"!?()[\]{}\/\\<>@#$%^&*=+_-]{20,}/g,
              );

              if (textMatches && textMatches.length > 0) {
                textContent = textMatches.join(" ");
                extractionMethod = "raw-regex";
                console.log(
                  `Extracted ${textContent.length} chars using raw regex pattern matching`,
                );
              } else {
                throw new Error(
                  "Raw text extraction failed to find meaningful content",
                );
              }
            } catch (rawError) {
              console.error("All PDF extraction methods failed:", rawError);
              // Fall back to metadata as a last resort
              if (userDocument.metadata?.description) {
                textContent = `Assessment title: ${userDocument.title}\nDescription: ${userDocument.metadata.description}`;
                extractionMethod = "metadata-fallback";
              } else {
                textContent = `Assessment document titled: ${userDocument.title}. Unable to extract PDF content.`;
                extractionMethod = "title-only-fallback";
              }
              console.log(
                `Using ${extractionMethod} because all extraction methods failed`,
              );
            }
          }
        }
      } else {
        // For non-PDF content, use the content as is
        textContent =
          typeof fileContent === "string"
            ? fileContent
            : (fileContent as Buffer).toString("utf-8");
        extractionMethod = "direct-content";
        console.log(
          `Using direct content conversion for non-PDF (${textContent.length} chars)`,
        );
      }

      // Ensure minimum viable content
      if (!textContent || textContent.length < 50) {
        if (userDocument.metadata?.description) {
          console.log(
            "Extracted text is too short, using description as fallback",
          );
          textContent = `${textContent || ""}\n\nAssessment title: ${userDocument.title}\nDescription: ${userDocument.metadata.description}`;
          extractionMethod += "+metadata-supplement";
        }
      }

      // Calculate extraction quality metrics
      const textQualityScore = Math.min(
        100,
        Math.max(0, textContent.length / 200),
      ); // 0-100 scale
      console.log(
        `Text extraction completed with method: ${extractionMethod}, quality score: ${textQualityScore.toFixed(1)}/100`,
      );
    } catch (extractionError) {
      console.error("Unhandled error during text extraction:", extractionError);
      if (userDocument.metadata?.description) {
        textContent = `Assessment title: ${userDocument.title}\nDescription: ${userDocument.metadata.description}`;
      } else {
        textContent = `Assessment document titled: ${userDocument.title}. Error extracting content: ${extractionError instanceof Error ? extractionError.message : "Unknown error"}`;
      }
    }

    // Ensure textContent is defined
    if (!textContent) {
      throw new Error("Failed to extract text content from document");
    }

    // Log text content sample for debugging
    console.log(
      "Text content sample for analysis (first 500 chars):",
      textContent.substring(0, 500),
    );
    console.log("Text content length:", textContent.length);

    // Analyze assessment report using OpenAI
    console.log("Calling OpenAI assessmentInsights analysis...");

    // Use the improved chunking mechanism for large documents
    console.log(`Assessment text size: ${textContent.length} characters`);
    if (textContent.length > 20000) {
      console.log("Document is large, using advanced chunking mechanism");
      // Log the beginning of text chunking
      console.log(
        "Initiating document chunking through analyzeAssessmentReport...",
      );
    }

    // Process time tracking
    const analysisStartTime = Date.now();

    // Call the analysis function (which has built-in chunking for large documents)
    const assessmentInsights = await analyzeAssessmentReport(textContent);

    // Log processing time
    const processingTime = Date.now() - analysisStartTime;
    console.log(
      `Successfully received OpenAI analysis in ${processingTime / 1000} seconds`,
    );
    console.log(
      `Analysis results contain: ${assessmentInsights.strengths.length} strengths, ${assessmentInsights.developmentAreas.length} development areas, ${assessmentInsights.recommendations.length} recommendations`,
    );

    console.log(
      "Assessment insights extracted:",
      JSON.stringify(assessmentInsights, null, 2),
    );

    // Update the document metadata with insights and extraction details
    const updatedMetadata = {
      ...(userDocument.metadata || {}),
      assessmentInsights: assessmentInsights,
      analyzedAt: new Date().toISOString(),
      extractionMethod: extractionMethod,
      textLength: textContent.length,
      // Ensure required fields have proper values
      uploadedAt: userDocument.metadata?.uploadedAt || new Date().toISOString(),
    };

    // Update document with assessment insights
    await db
      .update(userDocuments)
      .set({
        metadata: updatedMetadata,
        updatedAt: new Date(),
      })
      .where(eq(userDocuments.id, userDocument.id));

    console.log("Updated document with assessment insights:", userDocument.id);

    res.json({
      success: true,
      data: {
        assessmentInsights: assessmentInsights,
        extractionDetails: {
          method: extractionMethod,
          textLength: textContent.length,
          analyzedAt: new Date().toISOString(),
        },
      },
    });
  } catch (error) {
    console.error("Error extracting assessment insights:", error);

    // Get the document ID from the route params at the outer scope
    // so it's available throughout the catch block
    const documentId = parseInt(req.params.id);

    // Even if analysis fails, we'll save some error details to the document metadata
    // so the user can see what happened and try again without losing the upload
    try {
      // Get the existing document data
      const existingDoc = await db
        .select()
        .from(userDocuments)
        .where(eq(userDocuments.id, documentId))
        .limit(1);

      if (existingDoc && existingDoc[0]) {
        // Update metadata with error information
        const errorMetadata = {
          ...(existingDoc[0].metadata || {}),
          analysisError: {
            message:
              error instanceof Error
                ? error.message
                : "Unknown error occurred during analysis",
            timestamp: new Date().toISOString(),
          },
          // Make sure we have an uploadedAt value
          uploadedAt:
            existingDoc[0].metadata?.uploadedAt || new Date().toISOString(),
        };

        // Update document with error metadata
        await db
          .update(userDocuments)
          .set({
            metadata: errorMetadata,
            updatedAt: new Date(),
          })
          .where(eq(userDocuments.id, documentId));

        console.log("Updated document with error information:", documentId);
      }
    } catch (metadataError) {
      console.error(
        "Failed to update document with error information:",
        metadataError,
      );
    }

    // Provide a helpful message to the client
    const errorMessage =
      error instanceof Error
        ? `Failed to analyze assessment: ${error.message}`
        : "Failed to extract assessment insights";

    res.status(500).json({
      success: false,
      message: errorMessage,
      details: {
        documentId: documentId,
        documentSaved: true,
        errorType: error instanceof Error ? error.constructor.name : "Unknown",
        canRetry: true,
      },
    });
  }
});

// Add new endpoint to check resume existence
router.get("/check-resume", async (req, res) => {
  try {
    if (!req.user?.username) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const hasResume = await checkUserResumeExists(req.user.username);

    // If has resume, get the resume document details
    let resumeDocument = null;
    if (hasResume && req.user?.id) {
      const documents = await storage.getUserDocuments(req.user.id);
      resumeDocument = documents.find((doc) => doc.documentType === "resume");
    }

    res.json({
      success: true,
      hasResume,
      resumeDocument,
    });
  } catch (error) {
    console.error("Error checking resume existence:", error);
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to check resume existence",
    });
  }
});

// Add endpoint to check if user has an analyzed assessment document
router.get("/check-assessment-document", async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Get all documents for the user
    const documents = await storage.getUserDocuments(req.user.id);

    // Find assessment documents
    const assessmentDocs = documents.filter(
      (doc) => doc.documentType === "assessment",
    );

    // Check if any assessment document has been analyzed (has assessmentInsights in metadata)
    const hasAnalyzedAssessment = assessmentDocs.some(
      (doc) => doc.metadata && "assessmentInsights" in doc.metadata,
    );

    // Get the analyzed document if exists
    const analyzedDocument = hasAnalyzedAssessment
      ? assessmentDocs.find(
          (doc) => doc.metadata && "assessmentInsights" in doc.metadata,
        )
      : null;

    res.json({
      success: true,
      hasAssessmentDocument: assessmentDocs.length > 0,
      hasAnalyzedAssessment,
      assessmentDocument: analyzedDocument,
    });
  } catch (error) {
    console.error("Error checking assessment document:", error);
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to check assessment document",
    });
  }
});

// Endpoint to save assessment insights from advanced PDF processing
router.post("/:id/save-insights", async (req, res) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    // Get document details
    const document = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    // Now document is guaranteed to be non-null
    const userDocument: UserDocument = document;

    // Check if document belongs to the user
    if (userDocument.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this document",
      });
    }

    // Check if document type is assessment
    if (userDocument.documentType !== "assessment") {
      return res.status(400).json({
        success: false,
        message: "Document is not an assessment report",
      });
    }

    // Get the insights from the request body
    const { insights } = req.body;
    if (!insights) {
      return res.status(400).json({
        success: false,
        message: "No insights provided",
      });
    }

    console.log("Saving assessment insights for document:", {
      id: userDocument.id,
      insights: {
        summary: insights.summary?.substring(0, 100) + "...",
        strengthsCount: insights.strengths?.length,
        developmentAreasCount: insights.developmentAreas?.length,
        recommendationsCount: insights.recommendations?.length,
        processingMethod: insights.processingMethod,
        textLength: insights.textLength,
        chunkCount: insights.chunkCount,
      },
    });

    // Update the document metadata with insights
    // Ensure we have properly formatted insights data
    const cleanedInsights = {
      summary: insights.summary || "Assessment analysis complete.",
      strengths: Array.isArray(insights.strengths) ? insights.strengths : [],
      developmentAreas: Array.isArray(insights.developmentAreas)
        ? insights.developmentAreas
        : [],
      recommendations: Array.isArray(insights.recommendations)
        ? insights.recommendations
        : [],
      processingMethod: insights.processingMethod || "standard",
      textLength: insights.textLength || 0,
      chunkCount: insights.chunkCount || 0,
    };

    console.log("Cleaned insights for storage:", {
      summary: cleanedInsights.summary.substring(0, 30) + "...",
      strengthsCount: cleanedInsights.strengths.length,
      developmentAreasCount: cleanedInsights.developmentAreas.length,
      recommendationsCount: cleanedInsights.recommendations.length,
    });

    const updatedMetadata = {
      ...(userDocument.metadata || {}),
      assessmentInsights: cleanedInsights,
      analyzedAt: new Date().toISOString(),
      // Ensure required fields have proper values
      uploadedAt: userDocument.metadata?.uploadedAt || new Date().toISOString(),
    };

    // Update document with assessment insights
    await db
      .update(userDocuments)
      .set({
        metadata: updatedMetadata,
        updatedAt: new Date(),
      })
      .where(eq(userDocuments.id, userDocument.id));

    console.log("Updated document with assessment insights:", userDocument.id);

    res.json({
      success: true,
      message: "Assessment insights saved successfully",
      data: {
        documentId: userDocument.id,
        title: userDocument.title,
        processingMethod: insights.processingMethod,
        analyzedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Error saving assessment insights:", error);
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to save assessment insights",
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
        message: "Invalid document ID",
      });
    }

    // Get document details
    const document: UserDocument | undefined =
      await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    // Check if document belongs to the user
    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this document",
      });
    }

    console.log("Starting text extraction for document:", {
      id: document!.id,
      fileKey: document.fileKey,
      mimeType: document.metadata?.mimeType,
    });

    // Get file content from S3
    console.log("Fetching file content from S3...");
    let fileContent: string | Buffer;
    if (document.fileKey) {
      fileContent = await getFileContentFromS3(document.fileKey);
      console.log(
        "Received file content type:",
        typeof fileContent,
        Buffer.isBuffer(fileContent)
          ? `Buffer of length ${fileContent.length}`
          : `String of length ${fileContent.toString().length}`,
      );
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
      // For PDF files, use our improved PDF parser
      if (
        document.metadata?.mimeType === "application/pdf" ||
        (typeof fileContent === "string" &&
          fileContent.substr(0, 4).includes("%PDF")) ||
        (Buffer.isBuffer(fileContent) &&
          fileContent.slice(0, 4).toString().includes("%PDF"))
      ) {
        console.log("Attempting text extraction using improved PDF parser...");
        try {
          // Handle buffer conversion properly
          let buffer: Buffer;
          if (typeof fileContent === "string") {
            buffer = Buffer.from(fileContent, "binary");
          } else if (Buffer.isBuffer(fileContent)) {
            buffer = fileContent;
          } else {
            throw new Error("Unsupported file content type");
          }

          // Log buffer details for debugging
          console.log(
            `PDF buffer validated: ${buffer.length} bytes, starts with: ${buffer.slice(0, 20).toString("hex")}`,
          );

          // Use our custom PDF parser that handles the debug mode issues and validation
          const result = await parsePdf(buffer);
          console.log(
            "PDF parsing completed successfully. Pages:",
            result.numpages,
          );

          if (result && result.text && result.text.length > 0) {
            // Use the preprocessing function to clean up the text
            textContent = preprocessPdfText(result.text);
            extractionMethod = "custom-pdf-parser";
            console.log(
              `Successfully extracted and preprocessed ${textContent.length} characters from PDF`,
            );
          } else {
            console.log("PDF parser returned empty or invalid result");
            throw new Error("Empty result from PDF parser");
          }
        } catch (pdfError) {
          console.error(
            "Error extracting text with custom PDF parser:",
            pdfError,
          );

          // Try fallback method
          try {
            console.log("Attempting fallback PDF extraction method...");
            let buffer: Buffer =
              typeof fileContent === "string"
                ? Buffer.from(fileContent, "binary")
                : (fileContent as Buffer);

            // Try extracting pages individually and concatenate
            let combinedText = "";
            const maxPages = 30; // Limit to first 30 pages to avoid timeouts

            // Import dynamically to avoid issues
            const pdfParse = await import("pdf-parse/lib/pdf-parse.js");

            for (let i = 1; i <= maxPages; i++) {
              try {
                const pageResult = await pdfParse.default(buffer, {
                  max: 1,
                  page: i,
                });

                if (pageResult && pageResult.text) {
                  combinedText += pageResult.text + "\n\n";
                  console.log(
                    `Successfully extracted page ${i} with ${pageResult.text.length} chars`,
                  );
                }
              } catch (pageError) {
                console.log(`Skipping problematic page ${i}`);
                // Continue with other pages
              }

              // Stop if we've gathered a reasonable amount of text
              if (combinedText.length > 10000) break;
            }

            if (combinedText.length > 100) {
              textContent = combinedText;
              extractionMethod = "pdf-parse-page-by-page";
              console.log(
                `Extracted ${textContent.length} characters using alternative page-by-page method`,
              );
            }
          } catch (fallbackError) {
            console.error(
              "Fallback PDF extraction also failed:",
              fallbackError,
            );
          }
        }
      }

      // If content is not a PDF or pdf-parse failed, use the raw content as text
      if (textContent.length === 0) {
        console.log("Falling back to raw content as text...");
        if (Buffer.isBuffer(fileContent)) {
          textContent = fileContent.toString("utf-8");
        } else {
          textContent = fileContent.toString();
        }
        extractionMethod = "raw-text";
        console.log(`Using raw content as text, length: ${textContent.length}`);
      }
    } catch (extractionError) {
      console.error("Error in text extraction:", extractionError);
      textContent =
        "Error extracting text: " +
        (extractionError instanceof Error
          ? extractionError.message
          : "Unknown error");
      extractionMethod = "error";
    }

    // Return debug information including extraction statistics
    res.json({
      success: true,
      document: {
        id: document!.id,
        title: document.title,
        documentType: document.documentType,
        mimeType: document.metadata?.mimeType,
      },
      textExtraction: {
        method: extractionMethod,
        contentLength: textContent.length,
        excerpt:
          textContent.substring(0, 500) +
          (textContent.length > 500 ? "..." : ""),
        characterCount: textContent.length,
        wordCount: textContent.split(/\s+/).length,
        lineCount: textContent.split(/\r\n|\r|\n/).length,
      },
    });
  } catch (error) {
    console.error("Error extracting text from document:", error);
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to extract text from document",
    });
  }
});

// Update assessment insights
router.post("/:id/update-insights", async (req, res) => {
  try {
    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    // Get document details
    const document = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    // Check if document belongs to the user
    if (document.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this document",
      });
    }

    // Check if document type is assessment
    if (document.documentType !== "assessment") {
      return res.status(400).json({
        success: false,
        message: "Document is not an assessment report",
      });
    }

    const { assessmentInsights } = req.body;
    if (!assessmentInsights) {
      return res.status(400).json({
        success: false,
        message: "No assessment insights provided",
      });
    }

    // Update document metadata with assessment insights
    const updatedMetadata = {
      ...(document.metadata || {}),
      assessmentInsights,
      insightsUpdatedAt: new Date().toISOString(),
      // Ensure uploadedAt is always defined
      uploadedAt: document.metadata?.uploadedAt || new Date().toISOString(),
    };

    // Update the document in the database
    await db
      .update(userDocuments)
      .set({
        metadata: updatedMetadata,
        updatedAt: new Date(),
      })
      .where(eq(userDocuments.id, documentId));

    console.log("Updated document with assessment insights:", {
      documentId,
      insightsSize: JSON.stringify(assessmentInsights).length,
    });

    res.json({
      success: true,
      message: "Assessment insights updated successfully",
    });
  } catch (error) {
    console.error("Error updating assessment insights:", error);
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update assessment insights",
    });
  }
});

export const documentsRouter = router;

//share a doc
router.post("/share", async (req, res) => {
  try {
    const {
      coachId,
      learnerId,
      reportId = null,
      documentId = null,
      reportUrl = null,
    } = req.body;

    const report = await storage.createCoachLearnerReport({
      coachId,
      learnerId,
      reportId,
      documentId,
    });

    const doc = await storage.getCoachLearnerReportDetails(report.id);
    console.log("getCoachLearnerReportDetails", JSON.stringify(doc, null, 2));
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }
    const coach = doc?.coach;

    const reportLink =
      doc?.document?.url || doc?.assessmentReport?.reportUrl || reportUrl;
    if (!reportLink) {
      return res.status(404).json({
        success: false,
        message: "Report link not found",
      });
    }
    const response = await sendReportSharedEmailToCoach(
      req.user?.displayName,
      coach?.name,
      coach?.email,
      reportLink,
    );
    if (!response) {
      return res.status(500).json({
        success: false,
        message: "Failed to share report",
      });
    }
    res.json({
      success: true,
      message: "Report shared successfully",
    });
  } catch (e) {
    console.error("Error sharing Report:", e);
    res.status(500).json({
      success: false,
      message: e instanceof Error ? e.message : "Failed to share report",
    });
  }
});
