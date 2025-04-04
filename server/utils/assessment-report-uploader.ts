import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { S3Client } from '@aws-sdk/client-s3';
import { generateSignedUrl, uploadFileToS3 } from './s3';
import { analyzeAssessmentReport } from './openai';
import axios from 'axios';

// Define simple PDF extraction function
async function pdfToText(url: string): Promise<string> {
  try {
    // For demonstration purposes, this function would typically use a PDF parsing library
    // like pdf-parse or pdfjs-dist to extract text from a PDF file
    
    // For now, we'll simulate successful text extraction
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    
    // This is a placeholder - in a real implementation, we'd extract text from the PDF
    // For now, just returning a placeholder message with the URL
    return `Extracted text from PDF at ${url}. This is placeholder text that would normally be the actual content of the PDF assessment report.`;
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    throw new Error('Failed to extract text from PDF');
  }
}

// Simple logger for development
const log = (message: string, data?: any) => {
  console.log(`[Assessment Report] ${message}`, data || '');
};

// Define bucket and folder path for assessment reports
const BUCKET_NAME = 'a3cendkb';
const ASSESSMENT_REPORTS_PATH = 'Assessment+Reports';

interface FileInfo {
  originalName: string;
  tempPath: string;
  size: number;
  mimeType: string;
  userId: number;
  title: string;
  description?: string;
}

/**
 * Generates a unique file key for storing assessment reports
 * Format: Assessment+Reports/{userId}/{uuid}-{sanitized_filename}
 */
export function generateAssessmentReportFileKey(userId: number, originalFilename: string): string {
  // Sanitize the filename
  const sanitizedFilename = originalFilename
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .toLowerCase();
  
  // Generate a UUID to ensure uniqueness
  const uuid = uuidv4().substring(0, 8);
  
  // Create the file key with the user ID folder
  return `${ASSESSMENT_REPORTS_PATH}/${userId}/${uuid}-${sanitizedFilename}`;
}

/**
 * Utility to check if an assessment report already exists for a user
 * Checks by file name pattern match
 */
export async function checkForDuplicateReport(
  userId: number, 
  originalFilename: string, 
  s3Client: S3Client
): Promise<boolean> {
  try {
    const sanitizedFilename = originalFilename
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .toLowerCase();
    
    // This would need the listObjectsV2 functionality from S3Client
    // For now, returning false to skip duplicate check
    // TODO: Implement duplicate checking with listObjectsV2
    return false;
  } catch (error) {
    log('Error checking for duplicate reports:', error);
    return false;
  }
}

/**
 * Upload an assessment report file to S3
 */
export async function uploadAssessmentReport(fileInfo: FileInfo): Promise<{
  fileKey: string;
  url: string;
  metadata: {
    fileSize: number;
    mimeType: string;
    uploadedAt: string;
    description?: string;
  };
}> {
  const { originalName, tempPath, size, mimeType, userId, title, description } = fileInfo;
  
  try {
    // Generate file key
    const fileKey = generateAssessmentReportFileKey(userId, originalName);
    
    // Upload file to S3 - read file into buffer first
    const fileBuffer = fs.readFileSync(tempPath);
    // Ensure we're working with a Buffer and not a string
    const uploadBuffer = Buffer.isBuffer(fileBuffer) ? fileBuffer : Buffer.from(fileBuffer);
    // Pass parameters in the correct order as per the function signature:
    // uploadFileToS3(fileBuffer: Buffer, fileKey: string, contentType: string, makePublic: boolean = false)
    await uploadFileToS3(uploadBuffer, fileKey, mimeType);
    
    // Generate a URL for accessing the file
    // S3 functions expect just the key, not the bucket name
    const url = await generateSignedUrl(fileKey);
    
    // Return the upload information
    return {
      fileKey,
      url,
      metadata: {
        fileSize: size,
        mimeType,
        uploadedAt: new Date().toISOString(),
        description
      }
    };
  } catch (error) {
    log('Error uploading assessment report:', error);
    throw new Error('Failed to upload assessment report');
  } finally {
    // Clean up the temporary file
    if (fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath);
    }
  }
}

/**
 * Process and analyze an assessment report
 */
export async function processAssessmentReport(
  fileKey: string,
  url: string
): Promise<{
  insights: {
    summary: string;
    strengths: string[];
    developmentAreas: string[];
    recommendations: string[];
  };
  rawText: string;
}> {
  try {
    // Download the file or access it from S3
    // For now, we'll use the presigned URL
    
    // Extract text from the PDF
    const textContent = await pdfToText(url);
    
    if (!textContent) {
      throw new Error('Failed to extract text from assessment report');
    }
    
    // Analyze the report content using OpenAI
    const analysisResults = await analyzeAssessmentReport(textContent);
    
    if (!analysisResults) {
      throw new Error('Failed to analyze assessment report');
    }
    
    return {
      insights: {
        summary: analysisResults.summary,
        strengths: analysisResults.strengths,
        developmentAreas: analysisResults.developmentAreas,
        recommendations: analysisResults.recommendations
      },
      rawText: textContent
    };
  } catch (error) {
    log('Error processing assessment report:', error);
    throw new Error('Failed to process assessment report');
  }
}