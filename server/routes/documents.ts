import { Router } from "express";
import { storage } from "../storage";
import { uploadFileToS3 } from "../utils/s3";
import { insertUserDocumentSchema } from "../../shared/schema";
import { ZodError } from "zod";
import express from "express";
import fileUpload from "express-fileupload";
import passport from "passport";
import session from "express-session";

const router = Router();

// Add session middleware before passport
router.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
}));

// Initialize passport middleware
router.use(passport.initialize());
router.use(passport.session());

// Middleware to check authentication
router.use((req, res, next) => {
  console.log("Auth check in documents router:", { 
    isAuthenticated: req.isAuthenticated?.(),
    user: req.user,
    session: !!req.session
  });

  if (!req.isAuthenticated()) {
    console.log("Authentication failed - user not authenticated");
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
});

// Add file upload middleware with proper configuration
router.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max file size
  useTempFiles: true,
  tempFileDir: '/tmp/',
}));

// Upload a document
router.post("/upload", async (req, res) => {
  console.log("Upload request received:", { 
    user: req.user, 
    files: req.files,
    body: req.body,
    headers: req.headers,
    session: !!req.session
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

    const { title, documentType, description } = req.body;
    console.log("Document metadata:", { title, documentType, description });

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
      // Upload to S3
      console.log("Attempting S3 upload");
      const fileKey = await uploadFileToS3(
        file.data,
        file.name,
        file.mimetype
      );
      console.log("File uploaded to S3:", fileKey);

      // Save document record
      const document = await storage.createUserDocument({
        ...validatedData,
        fileKey,
        url: null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      console.log("Document record created:", document);
      res.json(document);
    } catch (s3Error) {
      console.error("S3 upload error:", s3Error);
      throw new Error(`S3 upload failed: ${s3Error instanceof Error ? s3Error.message : 'Unknown error'}`);
    }
  } catch (error) {
    console.error("Error uploading document:", error);
    if (error instanceof ZodError) {
      return res.status(400).json({ message: "Invalid input", errors: error.errors });
    }
    res.status(500).json({ 
      message: "Failed to upload document",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get user documents
router.get("/", async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const documents = await storage.getUserDocuments(req.user.id);
    res.json(documents);
  } catch (error) {
    console.error("Error fetching documents:", error);
    res.status(500).json({ message: "Failed to fetch documents" });
  }
});

// Delete a document
router.delete("/:id", async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const documentId = parseInt(req.params.id);
    if (isNaN(documentId)) {
      return res.status(400).json({ message: "Invalid document ID" });
    }

    const document = await storage.getUserDocument(documentId);
    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    if (document.userId !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to delete this document" });
    }

    await storage.deleteUserDocument(documentId);
    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    console.error("Error deleting document:", error);
    res.status(500).json({ message: "Failed to delete document" });
  }
});

export const documentsRouter = router;