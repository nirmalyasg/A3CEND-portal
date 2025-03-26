/**
 * Custom wrapper for the pdf-parse library to work around automatic test mode
 * and handle common PDF parsing errors
 */
import { promisify } from 'util';
import fs from 'fs';

interface PDFParseResult {
  numpages: number;
  numrender: number;
  info: Record<string, any>;
  metadata: Record<string, any>;
  text: string;
  version: string;
}

/**
 * Verifies that the Buffer is a valid PDF file
 * @param buffer The PDF file buffer
 * @returns true if valid, false otherwise
 */
function isValidPdfBuffer(buffer: Buffer): boolean {
  // Check for PDF magic number (%PDF-) at the beginning of the file
  if (!buffer || buffer.length < 5) {
    return false;
  }
  
  const header = buffer.slice(0, 5).toString();
  return header === '%PDF-';
}

/**
 * Custom wrapper for pdf-parse that adds better error handling
 * @param pdfBuffer The PDF file buffer
 * @param options PDF parsing options
 * @returns Parsed PDF data
 */
async function parsePdf(pdfBuffer: Buffer, options: any = {}): Promise<PDFParseResult> {
  // Validate the PDF buffer before processing
  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer)) {
    throw new Error('Invalid PDF buffer provided (not a Buffer)');
  }
  
  if (pdfBuffer.length === 0) {
    throw new Error('PDF buffer is empty');
  }
  
  // Check if it's a valid PDF by looking for the PDF header
  if (!isValidPdfBuffer(pdfBuffer)) {
    throw new Error('Invalid PDF format: missing PDF header');
  }
  
  console.log(`Parsing PDF buffer of size: ${pdfBuffer.length} bytes`);
  
  try {
    // Import the actual pdf-parse implementation
    // We import from 'pdf-parse/lib/pdf-parse.js' to bypass the index.js file that has debug mode
    const pdfParser = await import('pdf-parse/lib/pdf-parse.js');
    
    // Set safer default options
    const safeOptions = {
      // Only render the first 10 pages by default
      max: options.max || 10,
      // Default renderer
      pagerender: options.pagerender,
      // Simpler version with no external file dependencies
      version: 'v1.10.100'
    };
    
    // The module exports a function directly
    return await pdfParser.default(pdfBuffer, safeOptions);
  } catch (error) {
    console.error('PDF parsing error:', error);
    
    // Handle common errors and provide more meaningful messages
    if (error instanceof Error) {
      if (error.message?.includes('stream must have data')) {
        throw new Error('PDF document stream is empty or corrupted');
      }
      
      if (error.message?.includes('not a PDF file')) {
        throw new Error('The uploaded file is not a valid PDF document');
      }
    }
    
    // Re-throw with original error details
    throw error;
  }
}

export { parsePdf };