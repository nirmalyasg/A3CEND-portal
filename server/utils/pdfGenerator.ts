import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { AssessmentReport } from '@shared/schema';

/**
 * Generates a PDF for a 360-degree assessment report
 * @param report The assessment report data
 * @param outputPath The file path to save the PDF (optional)
 * @returns A promise that resolves to the path of the generated PDF file
 */
export async function generate360AssessmentReportPDF(
  report: AssessmentReport,
  outputPath?: string
): Promise<{ filePath: string; pdfBuffer: Buffer }> {
  // Get user name from report data
  const reportData = report.reportData as any;
  const userName = reportData?.userInfo?.name || 'User';
  
  // Create a PDF document with our desired configuration
  const doc = new PDFDocument({
    size: 'A4',
    margin: 50,
    info: {
      Title: `360 Assessment Report - ${userName}`,
      Author: 'Ascend LMS',
      Subject: '360 Degree Assessment Report',
      Keywords: 'assessment, 360, feedback, leadership, competencies',
    },
  });

  // If no outputPath provided, create one in temp directory with timestamp
  if (!outputPath) {
    const tempDir = path.join(process.cwd(), 'tmp');
    
    // Ensure temp directory exists
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    outputPath = path.join(tempDir, `assessment-report-${report.id}-${timestamp}.pdf`);
  }

  // Create a write stream to the output file
  const writeStream = fs.createWriteStream(outputPath);
  
  // Create a Buffer to store the PDF data in memory
  const chunks: Buffer[] = [];
  doc.on('data', (chunk) => {
    chunks.push(chunk);
  });
  
  // Prepare a promise that resolves when the PDF is fully written
  const pdfWritten = new Promise<void>((resolve, reject) => {
    writeStream.on('finish', () => resolve());
    writeStream.on('error', reject);
  });

  // Prepare a promise that resolves when the PDF is fully built in memory
  const pdfBufferCreated = new Promise<Buffer>((resolve) => {
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(chunks);
      resolve(pdfBuffer);
    });
  });

  // Pipe the PDF output to the file
  doc.pipe(writeStream);

  try {
    // Start building the PDF content
    await buildAssessmentReportPDF(doc, report);

    // Finalize the PDF document here (only once)
    doc.end();
  } catch (error) {
    console.error("Error building PDF:", error);
    // Make sure to always end the document even if there's an error
    try {
      doc.end();
    } catch (endError) {
      console.error("Error ending PDF document:", endError);
    }
    throw error;
  }

  // Wait for both the file to be written and the buffer to be created
  await pdfWritten;
  const pdfBuffer = await pdfBufferCreated;

  return { filePath: outputPath, pdfBuffer };
}

/**
 * Builds the content of the assessment report PDF
 * @param doc The PDFKit document to build
 * @param report The assessment report data
 */
async function buildAssessmentReportPDF(doc: PDFKit.PDFDocument, report: AssessmentReport): Promise<void> {
  try {
    // Parse the report data and generate the PDF
    const reportData = report.reportData as any;
    
    // Make sure we start with page 0
    if (doc.bufferedPageRange().count === 0) {
      // If no pages exist yet, add the first page
      doc.addPage();
    }
    
    // Go to the first page
    doc.switchToPage(0);
    
    // Add logo and header
    addHeader(doc, report);
    
    // Add report summary
    addSummary(doc, reportData);
    
    // Add competency breakdown section
    addCompetencyBreakdown(doc, reportData);
    
    // Add detailed questions and responses
    addDetailedResponses(doc, reportData);
    
    // Add recommendations section if any
    if (reportData.recommendations && reportData.recommendations.length > 0) {
      addRecommendations(doc, reportData);
    }
    
    // Add footer with page numbers before finalizing the document
    addFooter(doc);
  } catch (error) {
    console.error("Error building assessment report PDF:", error);
    // Re-throw the error to be handled by the caller
    throw error;
  }
}

/**
 * Adds the header section to the PDF
 */
function addHeader(doc: PDFKit.PDFDocument, report: AssessmentReport): void {
  // Add title
  doc.fontSize(24)
     .font('Helvetica-Bold')
     .text('360° Competency Assessment Report', { align: 'center' });
  
  // Add report generation date
  const date = new Date(report.generatedAt || new Date()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  doc.fontSize(12)
     .font('Helvetica')
     .text(`Generated on ${date}`, { align: 'center' });
  
  // Add recipient information
  doc.moveDown(2)
     .fontSize(14)
     .font('Helvetica-Bold')
     .text('Assessment for:');
  
  // Get user name from report data
  const reportData = report.reportData as any;
  const userName = reportData?.userInfo?.name || 'User';
  
  doc.fontSize(16)
     .text(userName, { underline: true });
  
  doc.moveDown(0.5);
}

/**
 * Adds the summary section to the PDF
 */
function addSummary(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add summary section title
  doc.moveDown(1)
     .fontSize(18)
     .font('Helvetica-Bold')
     .text('Report Summary', { underline: true });
  
  // Check if summary data exists
  if (!reportData.summary) {
    doc.fontSize(12)
       .font('Helvetica')
       .text('No summary data available.');
    return;
  }
  
  // Create a data table for summary information
  doc.moveDown(1);
  const startY = doc.y;
  
  // Column 1: Overall Score
  doc.fontSize(14)
     .font('Helvetica-Bold')
     .text('Overall Score', { continued: false });
  
  doc.fontSize(24)
     .font('Helvetica-Bold')
     .text(reportData.summary?.overallScore?.toFixed(1) || 'N/A', { continued: false });
  
  doc.fontSize(12)
     .font('Helvetica')
     .text('out of 5.0', { continued: false });
  
  // Column 2: Response Rate
  doc.moveUp(3)
     .fontSize(14)
     .font('Helvetica-Bold')
     .text('Response Rate', { continued: false, align: 'center' });
  
  // Handle response rate display with proper null/undefined checking
  const responseRateText = reportData.summary.responseRate !== undefined && reportData.summary.responseRate !== null ? 
    `${reportData.summary.responseRate.toFixed(0)}%` : 'N/A';
  
  doc.fontSize(24)
     .font('Helvetica-Bold')
     .text(responseRateText, { continued: false, align: 'center' });
  
  // Calculate completed and total responses safely
  const completedResponses = reportData.summary.completedResponses || 0;
  const pendingResponses = reportData.summary.pendingResponses || 0;
  const totalResponses = completedResponses + pendingResponses;
  
  doc.fontSize(12)
     .font('Helvetica')
     .text(`${completedResponses} of ${totalResponses} responded`, 
          { continued: false, align: 'center' });
  
  // Draw a line to separate sections
  doc.moveDown(1.5)
     .moveTo(50, doc.y)
     .lineTo(doc.page.width - 50, doc.y)
     .stroke();
}

/**
 * Adds the competency breakdown section to the PDF
 */
function addCompetencyBreakdown(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add competency breakdown section title
  doc.moveDown(1)
     .fontSize(18)
     .font('Helvetica-Bold')
     .text('Competency Scores', { underline: true });
  
  // Check if category scores exist
  if (!reportData.categoryScores || reportData.categoryScores.length === 0) {
    doc.fontSize(12)
       .font('Helvetica')
       .text('No competency score data available.');
    return;
  }
  
  // Check for any valid category scores first
  const validScores = reportData.categoryScores.filter((category: any) => 
    category && category.category && (category.score !== undefined || category.selfScore !== undefined)
  );
  
  if (validScores.length === 0) {
    doc.fontSize(12)
       .font('Helvetica')
       .text('Not enough data to generate competency scores.');
    return;
  }
  
  // Create table header
  doc.moveDown(1)
     .fontSize(12)
     .font('Helvetica-Bold');
  
  // Calculate column widths
  const competencyWidth = 300;
  const scoreWidth = 80;
  const selfWidth = 80;
  
  // Draw table header
  doc.text('Competency', 50, doc.y, { width: competencyWidth, continued: true });
  doc.text('Self Score', 50 + competencyWidth, doc.y, { width: selfWidth, align: 'center', continued: true });
  doc.text('Others Score', 50 + competencyWidth + selfWidth, doc.y, { width: scoreWidth, align: 'center' });
  
  // Draw a line under the header
  doc.moveDown(0.5)
     .moveTo(50, doc.y)
     .lineTo(doc.page.width - 50, doc.y)
     .stroke();
  
  // Sort categories by score (highest to lowest)
  const sortedCategories = [...reportData.categoryScores].filter(cat => cat && cat.category).sort((a, b) => {
    // Handle undefined values by treating them as 0 for sorting purposes
    const scoreA = a.score ?? 0;
    const scoreB = b.score ?? 0;
    return scoreB - scoreA;
  });
  
  // Draw table rows
  doc.fontSize(11)
     .font('Helvetica');
  
  sortedCategories.forEach((category, index) => {
    // Check if we need a new page (leaving 100 pts margin at bottom)
    if (doc.y > doc.page.height - 150) {
      doc.addPage();
      
      // Redraw the header on the new page
      doc.fontSize(12)
         .font('Helvetica-Bold');
      
      doc.text('Competency', 50, 50, { width: competencyWidth, continued: true });
      doc.text('Self Score', 50 + competencyWidth, 50, { width: selfWidth, align: 'center', continued: true });
      doc.text('Others Score', 50 + competencyWidth + selfWidth, 50, { width: scoreWidth, align: 'center' });
      
      // Draw a line under the header
      doc.moveDown(0.5)
         .moveTo(50, doc.y)
         .lineTo(doc.page.width - 50, doc.y)
         .stroke()
         .moveDown(0.5);
      
      doc.fontSize(11)
         .font('Helvetica');
    }
    
    // Alternate row background for better readability
    if (index % 2 === 0) {
      doc.rect(50, doc.y, doc.page.width - 100, 20).fill('#f5f5f5');
      doc.fillColor('black');
    }
    
    // Draw the row
    const rowY = doc.y;
    doc.text(category.category, 50, rowY, { width: competencyWidth, continued: false });
    doc.text(category.selfScore?.toFixed(1) || 'N/A', 50 + competencyWidth, rowY, { width: selfWidth, align: 'center', continued: false });
    doc.text(category.score?.toFixed(1) || 'N/A', 50 + competencyWidth + selfWidth, rowY, { width: scoreWidth, align: 'center' });
    
    doc.moveDown(1);
  });
  
  // Draw a line to separate sections
  doc.moveDown(1)
     .moveTo(50, doc.y)
     .lineTo(doc.page.width - 50, doc.y)
     .stroke();
}

/**
 * Adds the detailed responses section to the PDF
 */
function addDetailedResponses(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add detailed responses section title
  doc.moveDown(1)
     .fontSize(18)
     .font('Helvetica-Bold')
     .text('Detailed Question Responses', { underline: true });
  
  // Check if question details exist
  if (!reportData.questionDetails || reportData.questionDetails.length === 0) {
    doc.fontSize(12)
       .font('Helvetica')
       .text('No detailed question responses available.');
    return;
  }
  
  // Group questions by category
  const questionsByCategory: Record<string, any[]> = {};
  reportData.questionDetails.forEach((question: any) => {
    if (!questionsByCategory[question.category]) {
      questionsByCategory[question.category] = [];
    }
    questionsByCategory[question.category].push(question);
  });
  
  // Create a section for each category
  Object.entries(questionsByCategory).forEach(([category, questions]) => {
    // Add a new page for each category
    doc.addPage();
    
    // Add category title
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .text(category, { underline: true });
    
    // Add each question and its responses
    questions.forEach((question, index) => {
      // Check if we need a new page
      if (doc.y > doc.page.height - 200) {
        doc.addPage();
        
        // Add category title on new page
        doc.fontSize(16)
           .font('Helvetica-Bold')
           .text(`${category} (continued)`, { underline: true });
      }
      
      // Question number and text
      doc.moveDown(1)
         .fontSize(12)
         .font('Helvetica-Bold')
         .text(`Question ${index + 1}: ${question.question}`);
      
      // Self vs Others rating
      doc.moveDown(0.5)
         .fontSize(11)
         .font('Helvetica');
      
      // Create a table for the scores
      const tableY = doc.y;
      
      // Headers
      doc.font('Helvetica-Bold')
         .text('Self Rating', 50, tableY, { width: 100, continued: true })
         .text('Others Average', 150, tableY, { width: 100, continued: true })
         .text('Difference', 250, tableY, { width: 100 });
      
      // Values
      doc.moveDown(0.5)
         .font('Helvetica');
      
      const selfRating = question.selfRating || 'N/A';
      const othersRating = question.averageRating?.toFixed(1) || 'N/A';
      let difference = '';
      
      if (question.selfRating && question.averageRating) {
        const diff = question.selfRating - question.averageRating;
        difference = diff.toFixed(1);
        
        // Add + sign for positive differences
        if (diff > 0) {
          difference = '+' + difference;
        }
      }
      
      doc.text(selfRating.toString(), 50, doc.y, { width: 100, continued: true })
         .text(othersRating.toString(), 150, doc.y, { width: 100, continued: true })
         .text(difference, 250, doc.y, { width: 100 });
      
      // Add a divider
      doc.moveDown(1)
         .moveTo(50, doc.y)
         .lineTo(350, doc.y)
         .stroke()
         .moveDown(0.5);
    });
  });
}

/**
 * Adds the recommendations section to the PDF
 */
function addRecommendations(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add a new page for recommendations
  doc.addPage();
  
  // Add recommendations section title
  doc.fontSize(18)
     .font('Helvetica-Bold')
     .text('Recommendations', { underline: true });
  
  // Check if recommendations exist
  if (!reportData.recommendations || reportData.recommendations.length === 0) {
    doc.fontSize(12)
       .font('Helvetica')
       .text('No recommendations available.');
    return;
  }
  
  // Add each recommendation
  doc.moveDown(1)
     .fontSize(12)
     .font('Helvetica');
  
  reportData.recommendations.forEach((recommendation: string, index: number) => {
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .text(`Recommendation ${index + 1}:`, { continued: false });
    
    doc.moveDown(0.5)
       .fontSize(11)
       .font('Helvetica')
       .text(recommendation, { align: 'justify' });
    
    doc.moveDown(1);
  });
}

/**
 * Adds the footer with page numbers to each page
 */
function addFooter(doc: PDFKit.PDFDocument): void {
  // Get the correct page range from the buffer
  const pageRange = doc.bufferedPageRange();
  const startPage = pageRange.start;
  const totalPages = pageRange.count;
  
  // Iterate through actual available pages
  for (let i = 0; i < totalPages; i++) {
    const pageIndex = startPage + i;
    try {
      doc.switchToPage(pageIndex);
      
      // Add page number at the bottom
      doc.fontSize(10)
         .font('Helvetica')
         .text(
          `Page ${i + 1} of ${totalPages}`,
          50,
          doc.page.height - 50,
          { align: 'center', width: doc.page.width - 100 }
        );
      
      // Add a footer line
      doc.moveTo(50, doc.page.height - 70)
         .lineTo(doc.page.width - 50, doc.page.height - 70)
         .stroke();
      
      // Add copyright text
      doc.fontSize(8)
         .text(
          `© ${new Date().getFullYear()} Ascend LMS - 360° Assessment Report`,
          50,
          doc.page.height - 30,
          { align: 'center', width: doc.page.width - 100 }
        );
    } catch (error) {
      console.error(`Error adding footer to page ${pageIndex}:`, error);
      // Continue with the next page if there's an error
      continue;
    }
  }
}