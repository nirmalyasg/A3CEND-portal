/**
 * Custom wrapper for the pdf-parse library to work around automatic test mode
 */
import { promisify } from 'util';

interface PDFParseResult {
  numpages: number;
  numrender: number;
  info: Record<string, any>;
  metadata: Record<string, any>;
  text: string;
  version: string;
}

// Need to skip importing the default library as it checks debug mode at the module level
// Instead, import the actual parsing function from the lib folder
async function parsePdf(pdfBuffer: Buffer, options: any = {}): Promise<PDFParseResult> {
  // Import the actual pdf-parse implementation
  // We import from 'pdf-parse/lib/pdf-parse.js' to bypass the index.js file that has debug mode
  const pdfParser = await import('pdf-parse/lib/pdf-parse.js');
  // The module exports a function directly
  return pdfParser.default(pdfBuffer, options);
}

export { parsePdf };