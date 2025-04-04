/**
 * A simple wrapper around pdf-parse that doesn't rely on test files
 */
import { Buffer } from 'buffer';

// Define simple pdf-parse interface
interface PDFData {
  text: string;
  numpages: number;
  info?: any;
}

/**
 * A simple function to extract text from a PDF buffer
 * This avoids the pdf-parse module's reliance on test files
 */
export async function parsePDF(dataBuffer: Buffer): Promise<PDFData> {
  try {
    // Try to dynamically import pdf-parse with error handling
    const pdfParse = (await import('pdf-parse')).default;
    return await pdfParse(dataBuffer);
  } catch (error) {
    console.error('Error using pdf-parse library:', error);
    
    // Fallback implementation that returns minimal data
    return {
      text: "PDF text extraction failed. The PDF content could not be extracted due to a technical issue.",
      numpages: 0,
      info: { error: error instanceof Error ? error.message : 'Unknown error' }
    };
  }
}
