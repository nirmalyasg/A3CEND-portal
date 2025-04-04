import { storage } from '../storage';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { summarizeCourseContent } from '../utils/openai';

// Import pdf-parse with lazy loading to prevent errors during startup
let pdfParse: any = null;
try {
  // We'll only load pdf-parse when it's actually used, not during import
  console.log('Deferring pdf-parse loading until needed');
} catch (err) {
  console.error('Error setting up pdf-parse library (will attempt to load when needed):', err);
}

// S3 configuration for document access
const s3 = new S3Client({
  region: process.env.AWS_REGION || 'eu-north-1'
});

// Types for document processing
export interface DocumentProcessingRequest {
  courseId: number;
  contentId: number;
  fileKey: string;
  title: string;
  contentType?: string;
  metadata?: {
    mimeType?: string;
    fileSize?: number;
    uploadDate?: string;
    [key: string]: any;
  };
}

export interface ProcessingResult {
  success: boolean;
  error?: string;
  documentId?: string;
  metadata?: {
    processingTime: number;
    hasSummary?: boolean;
    contentLength?: number;
    [key: string]: any;
  };
}

export class DocumentProcessor {
  async processDocument(request: DocumentProcessingRequest): Promise<ProcessingResult> {
    const startTime = Date.now();
    try {
      console.log(`📄 Starting document processing for ${request.fileKey}`);

      // Validate request parameters
      if (!request.fileKey) {
        console.error('❌ Missing required parameter: fileKey');
        return {
          success: false,
          error: 'Missing required parameter: fileKey'
        };
      }

      if (!request.courseId || !request.contentId) {
        console.error(`❌ Missing required parameters: courseId=${request.courseId}, contentId=${request.contentId}`);
        return {
          success: false,
          error: 'Missing required parameters: courseId or contentId'
        };
      }

      // Validate the course exists
      console.log(`🔍 Verifying course ${request.courseId} exists`);
      const course = await storage.getCourse(request.courseId);
      if (!course) {
        console.error(`❌ Course ${request.courseId} not found`);
        throw new Error(`Course ${request.courseId} not found`);
      }
      
      console.log(`✅ Course ${request.courseId} found: "${course.title}"`);
      
      // Get the content item to determine its type
      const content = await storage.getCourseContentById(request.contentId);
      if (!content) {
        throw new Error(`Content with ID ${request.contentId} not found`);
      }
      
      // Check if this is a text/PDF document we can summarize
      const fileKey = request.fileKey;
      const mimeType = content.metadata?.mimeType || '';
      const canSummarize = (
        mimeType.includes('pdf') || 
        mimeType.includes('text') || 
        mimeType.includes('document')
      );
      
      let summary = null;
      
      if (canSummarize) {
        try {
          console.log(`📑 Attempting to generate summary for document: ${fileKey} (${mimeType})`);
          
          // Extract document content for summarization
          let documentText = '';
          try {
            documentText = await this.extractTextFromS3(fileKey);
            console.log(`📄 Successfully extracted ${documentText.length} characters of text from document`);
          } catch (extractError) {
            console.error(`❌ Error extracting text from document:`, extractError);
            // Throw to handle in the main catch block
            throw new Error(`Failed to extract text from document: ${extractError instanceof Error ? extractError.message : 'Unknown error'}`);
          }
          
          if (documentText && documentText.length > 0) {
            try {
              // Generate summary using OpenAI with chunking for better results
              console.log(`🔍 Analyzing document content: ${documentText.length} characters`);
              
              // Log document statistics for debugging
              const textStats = {
                length: documentText.length,
                firstChars: documentText.substring(0, 80).replace(/\n/g, ' '),
                wordCount: documentText.split(/\s+/).length,
                percentNonAlphanumeric: (documentText.replace(/[a-zA-Z0-9\s]/g, '').length / documentText.length) * 100,
                lineCount: documentText.split('\n').length
              };
              console.log(`📊 Document statistics:`, textStats);
              
              // Check for common PDF scanning issues
              if (textStats.percentNonAlphanumeric > 60) {
                console.warn(`⚠️ Document has a high percentage of non-alphanumeric characters (${textStats.percentNonAlphanumeric.toFixed(1)}%), may be an image-based PDF`);
              }
              
              // Generate summary using OpenAI
              summary = await summarizeCourseContent(documentText);
              console.log(`📝 Successfully generated summary of length: ${summary.length}`);
              
              // Log a preview of the summary
              console.log(`Summary preview: ${summary.substring(0, 150)}...`);
            } catch (aiError) {
              console.error(`❌ Error from OpenAI summarization:`, aiError);
              throw new Error(`OpenAI summarization failed: ${aiError instanceof Error ? aiError.message : 'Unknown AI error'}`);
            }
            
            // Update content with summary
            await storage.updateCourseContent(request.contentId, {
              summary,
              status: 'completed',
              error: null // Clear any previous errors
            });
            
            console.log(`✅ Successfully updated content ${request.contentId} with summary`);
          } else {
            console.warn(`⚠️ Could not extract usable text from document for summarization`);
            // Still mark as completed even if we couldn't summarize
            await storage.updateCourseContent(request.contentId, {
              status: 'completed',
              error: 'Could not extract text content from document'
            });
          }
        } catch (error) {
          const summaryError = error as Error;
          console.error(`❌ Error generating summary:`, summaryError);
          
          // Prepare a user-friendly error message
          let userMessage = `Summary generation failed: ${summaryError.message || 'Unknown error'}`;
          
          // Customize error message for common issues
          if (summaryError.message?.includes('image-based') || summaryError.message?.includes('no extractable text')) {
            userMessage = "This document appears to contain image-based content (like scanned pages) without extractable text. Please upload a document with machine-readable text for summarization.";
          } else if (summaryError.message?.includes('password protected')) {
            userMessage = "This PDF is password protected. Please remove the password protection and upload again.";
          } else if (summaryError.message?.includes('File not found in S3')) {
            userMessage = "The document could not be found in storage. Please try uploading it again.";
          }
          
          // If we fail to summarize, still mark as completed with detailed error
          await storage.updateCourseContent(request.contentId, {
            status: 'error',  // Change to error status for clarity
            error: userMessage
          });
        }
      } else {
        console.log(`ℹ️ Document type ${mimeType} is not eligible for automatic summarization`);
        
        // Mark non-summarizable content as completed
        await storage.updateCourseContent(request.contentId, {
          status: 'completed',
          error: null
        });
      }
      
      // Calculate processing duration
      const processingDuration = Date.now() - startTime;
      console.log(`✅ Document processing completed in ${processingDuration}ms - Summary: ${summary ? 'Generated' : 'Not generated'}`);
      
      // Prepare result
      return {
        success: true,
        documentId: request.contentId.toString(),
        metadata: {
          processingTime: processingDuration,
          hasSummary: !!summary,
          contentLength: summary?.length
        }
      };
    } catch (error) {
      console.error('❌ Document processing error:', error);
      
      // Attempt to mark content as error status if possible
      try {
        await storage.updateCourseContent(request.contentId, {
          status: 'error',
          error: error instanceof Error ? error.message : 'Unknown processing error'
        });
        console.log(`Updated content status to 'error' after processing failure`);
      } catch (statusUpdateError) {
        console.error(`Failed to update content status after error:`, statusUpdateError);
      }
      
      // Return error result
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown document processing error',
        metadata: {
          processingTime: Date.now() - startTime
        }
      };
    }
  }
  
  /**
   * Extracts text content from a document stored in S3
   * @param fileKey The S3 key for the document
   * @returns The extracted text content
   */
  private async extractTextFromS3(fileKey: string): Promise<string> {
    try {
      console.log(`📥 Extracting text from S3 document: ${fileKey}`);
      
      // Clean up file key to handle potential issues with bucket name prefixing
      let cleanKey = fileKey;
      
      // Get bucket name from environment variables
      const bucketName = process.env.S3_BUCKET_NAME || 'a3cendkb';
      
      // Remove bucket name from key if it's accidentally included
      if (bucketName && cleanKey.startsWith(bucketName + '/')) {
        cleanKey = cleanKey.substring(bucketName.length + 1);
        console.log(`🔄 Corrected file key by removing bucket prefix: ${cleanKey}`);
      }
      
      // Ensure the key doesn't have double slashes
      cleanKey = cleanKey.replace(/\/+/g, '/');
      
      // Make sure we don't have a leading slash
      cleanKey = cleanKey.replace(/^\//, '');
      
      console.log('📄 Accessing S3 document with cleaned key:', {
        bucket: bucketName,
        originalKey: fileKey,
        cleanedKey: cleanKey
      });
      
      // First check if file exists
      try {
        const headCommand = new GetObjectCommand({
          Bucket: bucketName,
          Key: cleanKey
        });
        await s3.send(headCommand);
        console.log(`✅ Confirmed file exists in S3: ${cleanKey}`);
      } catch (checkError) {
        console.error(`❌ File not found in S3. Key: ${cleanKey}`, checkError);
        throw new Error(`File not found in S3: ${cleanKey}`);
      }
      
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: cleanKey
      });
      
      console.log('Retrieving document with GetObjectCommand:', {
        bucket: bucketName,
        key: cleanKey
      });
      
      const response = await s3.send(command);
      
      if (!response.Body) {
        throw new Error('Empty document body received from S3');
      }
      
      // Determine if this is a PDF based on file extension or mime type from response
      const fileExtensionIsPdf = cleanKey.toLowerCase().endsWith('.pdf');
      const mimeType = response.ContentType || '';
      const contentTypeIsPdf = mimeType.toLowerCase().includes('pdf');
      const isPdf = fileExtensionIsPdf || contentTypeIsPdf;
      
      if (isPdf) {
        console.log(`🔍 Detected PDF document, using enhanced pdf-parse extraction`);
        
        // For PDF, we need to convert to buffer and use pdf-parse
        const arrayBuffer = await response.Body.transformToByteArray();
        const buffer = Buffer.from(arrayBuffer);
        
        try {
          // Lazy load pdf-parse only when needed
          if (!pdfParse) {
            console.log('Loading pdf-parse library dynamically');
            try {
              // Dynamic import to avoid startup errors
              pdfParse = (await import('pdf-parse')).default;
            } catch (importError) {
              console.error('Failed to import pdf-parse:', importError);
              throw new Error('PDF parsing library unavailable');
            }
          }
          
          // Enhanced PDF extraction with more reliable text extraction options and scanning detection
          const options = {
            // We'll extract page by page for more reliable text extraction
            pagerender: function(pageData: any) {
              // Check if the page has content
              if (pageData && pageData.getTextContent) {
                return pageData.getTextContent({
                  // Use normalized whitespace for better readability
                  normalizeWhitespace: true,
                  // Don't combine text items to preserve layout
                  disableCombineTextItems: false
                }).then(function(textContent: any) {
                  let lastY, lastX, text = '';
                  const items = textContent.items || [];
                  
                  // Check for empty pages which may indicate scanned content
                  if (items.length === 0) {
                    console.warn('Page had no text items - may be a scanned/image page');
                    return '';
                  }
                  
                  // Detect scanned PDF by examining text content patterns
                  let totalTextLength = 0;
                  let hasNormalTextDistribution = false;
                  
                  // Calculate total text length and look for sentences (typical in real text documents)
                  for (const item of items) {
                    totalTextLength += item.str.length;
                    // Look for sentence endings which would indicate normal text
                    if (item.str.match(/[.!?]\s*$/)) {
                      hasNormalTextDistribution = true;
                    }
                  }
                  
                  // Log detailed page text stats
                  console.log(`Page text statistics: ${items.length} items, ${totalTextLength} chars, hasNormalText: ${hasNormalTextDistribution}`);
                  
                  // More intelligent text positioning logic with improved layout handling
                  for (let i = 0; i < items.length; i++) {
                    const item = items[i];
                    
                    // Check if this item is on same line as previous with better tolerance
                    const isSameLine = lastY !== undefined && 
                                      Math.abs(lastY - item.transform[5]) < 5; // Increased tolerance for y-position
                    
                    // Check if this item is far to the right of previous or might be a new column
                    const isNewXPosition = lastX !== undefined && 
                                          (item.transform[4] - lastX) > 10; // More sensitive column detection
                    
                    // Check if this might be a header/footer by vertical position
                    const isExtremePosition = item.transform[5] < 50 || item.transform[5] > 750;
                    
                    // Skip suspected page numbers, headers, footers
                    if (isExtremePosition && item.str.length < 15) {
                      continue;
                    }
                    
                    // Add appropriate spacing based on position with improved layout detection
                    if (!lastY) {
                      // First item
                      text += item.str;
                    } else if (isSameLine) {
                      if (isNewXPosition) {
                        // Same line but separated horizontally (might be columns or tabs)
                        text += ' ' + item.str;
                      } else {
                        // Same line, adjacent text
                        text += item.str;
                      }
                    } else {
                      // New line - add paragraph break if vertical gap is large
                      const verticalGap = lastY ? Math.abs(lastY - item.transform[5]) : 0;
                      text += (verticalGap > 25 ? '\n\n' : '\n') + item.str;
                    }
                    
                    // Update positions for next iteration
                    lastY = item.transform[5];
                    lastX = item.transform[4] + (item.width || 0);
                  }
                  
                  return text;
                });
              }
              return null;
            },
            // Add additional parse options for better handling of problematic PDFs
            max: null, // Process all pages
            version: 'default'
          };
          
          console.log('Starting PDF parsing with enhanced options');
          
          // First attempt with enhanced options
          let pdfData;
          try {
            pdfData = await pdfParse(buffer, options);
          } catch (initialError) {
            console.warn('Enhanced PDF parsing failed, falling back to basic parsing:', initialError);
            // Fall back to basic parsing if enhanced fails
            pdfData = await pdfParse(buffer);
          }
          
          if (!pdfData) {
            console.error('PDF parse returned null result');
            throw new Error('PDF parser returned null data - the document may be corrupt');
          }
          
          if (!pdfData.text) {
            console.error('PDF text content is null or undefined');
            
            // Log detailed diagnostic info
            console.log('PDF diagnostic info:', {
              hasPdfData: !!pdfData,
              pageCount: pdfData.numpages || 0,
              info: pdfData.info || {},
              metadata: pdfData.metadata || {},
              version: pdfData.version || 'unknown',
              bufferLength: buffer.length
            });
            
            // This is likely an image-based PDF with no extractable text
            throw new Error('PDF contains no extractable text - it may be an image scan or password protected');
          }
          
          console.log(`Raw PDF extraction complete. Pages: ${pdfData.numpages}, Text length: ${pdfData.text.length}`);
          
          // Check if we extracted a meaningful amount of text
          if (pdfData.text.length < 50 && pdfData.numpages > 0) {
            console.warn('PDF extraction yielded very little text despite having pages:', {
              pages: pdfData.numpages,
              textLength: pdfData.text.length,
              textSample: pdfData.text.substring(0, 100)
            });
            
            // This is likely a scanned document with minimal text content
            if (pdfData.text.length < 20) {
              throw new Error('PDF appears to be a scanned document with no extractable text content');
            }
          }
          
          // Apply multiple cleaning passes to handle different PDF formatting issues
          let cleanedText = pdfData.text;
          
          // First pass: handle basic formatting cleanup
          cleanedText = cleanedText
            .replace(/(\r\n){3,}/gm, "\n\n") // Replace multiple line breaks with double line break
            .replace(/\t/g, " ")            // Replace tabs with spaces
            .replace(/\f/g, "\n\n")         // Replace form feeds with paragraph breaks
            .replace(/\u0000/g, "")         // Remove null bytes
            .replace(/[^\x20-\x7E\s]/g, "") // Remove non-printable ASCII characters
            .trim();
          
          // Second pass: fix common PDF formatting issues
          cleanedText = cleanedText
            .replace(/(\w)-\s*\n\s*(\w)/g, "$1$2") // Fix hyphenated words broken across lines
            .replace(/(\w)\s*\n\s*(\w)/g, "$1 $2")  // Fix words broken across lines without hyphen
            .replace(/\n([.,:;)])/g, "$1")         // Fix punctuation on new lines
            .replace(/\s{2,}/g, " ")               // Replace multiple spaces with single space
            .trim();
            
          console.log(`📄 Enhanced PDF text extraction complete, final length: ${cleanedText.length}`);
          
          // Verify we have meaningful content
          if (cleanedText.length > 50) {
            return cleanedText;
          } else {
            // Last resort - try raw text without any options or cleaning
            console.warn("Extracted text too short, attempting alternate extraction method");
            try {
              const rawPdfData = await pdfParse(buffer);
              if (rawPdfData && rawPdfData.text && rawPdfData.text.length > 50) {
                console.log(`📄 Alternate extraction successful, length: ${rawPdfData.text.length}`);
                return rawPdfData.text;
              }
            } catch (fallbackError) {
              console.error("All PDF extraction methods failed:", fallbackError);
            }
            
            // If we get here, we've tried multiple approaches and failed to extract meaningful text
            if (pdfData.numpages > 0) {
              throw new Error("PDF appears to contain image-based content with no extractable text");
            } else {
              throw new Error("PDF extraction produced insufficient text content");
            }
          }
        } catch (pdfError) {
          console.error(`❌ Error parsing PDF:`, pdfError);
          throw new Error("PDF text extraction failed: " + (pdfError instanceof Error ? pdfError.message : "Unknown error"));
        }
      } else {
        // For non-PDF documents, just convert to text directly
        const bodyContents = await response.Body.transformToString();
        console.log(`📄 Successfully retrieved text document from S3, content length: ${bodyContents.length}`);
        return bodyContents;
      }
    } catch (err) {
      const error = err as Error;
      console.error(`❌ Error extracting text from S3 document:`, error.message || 'Unknown error');
      
      // Throw error to properly handle the failure
      throw new Error('Could not extract text content from document');
    }
  }
}