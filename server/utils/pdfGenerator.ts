import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { AssessmentReport } from '@shared/schema';

// Define font constants to avoid typos and ensure we use available fonts
const FONT = {
  NORMAL: 'Helvetica',
  BOLD: 'Helvetica-Bold',
  // PDFKit only supports these standard fonts without additional configuration
  // Avoid using Helvetica-Italic or Helvetica-BoldItalic
};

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
  try {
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
  } catch (error) {
    console.error("Error in generate360AssessmentReportPDF:", error);
    throw error;
  }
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
  // Draw a header background
  doc.rect(0, 0, doc.page.width, 140)
     .fillColor('#f8fafc')
     .fill();
     
  // Draw a subtle accent line
  doc.rect(0, 140, doc.page.width, 4)
     .fillColor('#4f46e5')
     .fill();
  
  // Add logo if available
  const logoFilePath = path.join(__dirname, '../../public/logo.png');
  try {
    if (fs.existsSync(logoFilePath)) {
      doc.image(logoFilePath, 50, 30, { width: 120 });
    }
  } catch (error) {
    console.error("Error loading logo:", error);
  }
  
  // Add title with enhanced styling
  doc.fontSize(26)
     .font(FONT.BOLD)
     .fillColor('#0f172a')  // Slate-900 for title
     .text('360° Competency Assessment Report', 180, 40, { align: 'right' });
  
  // Add report generation date
  const date = new Date(report.generatedAt || new Date()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  doc.fontSize(12)
     .font(FONT.NORMAL)
     .fillColor('#475569')  // Slate-600 for details
     .text(`Generated on ${date}`, 180, 75, { align: 'right' });
  
  // Get user name from report data
  const reportData = report.reportData as any;
  const userName = reportData?.userInfo?.name || 'User';
  
  // Add recipient information with better styling
  doc.fontSize(16)
     .font(FONT.BOLD)
     .fillColor('#334155')  // Slate-700 for subtitles
     .text(`Assessment for: ${userName}`, 50, 100);
     
  // Add a report ID for reference
  doc.fontSize(8)
     .fillColor('#94a3b8')  // Slate-400 for subtle text
     .text(`Report ID: ${report.id || 'Generated'}`, 50, 125);
  
  doc.moveDown(2);
}

/**
 * Adds the summary section to the PDF
 */
function addSummary(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add summary section title with better styling
  doc.moveDown(1)
     .fontSize(20)
     .font(FONT.BOLD)
     .fillColor('#0f172a')  // Slate-900 for title
     .text('Executive Summary', { align: 'center' });
  
  // Draw a subtle underline for the title
  const titleWidth = doc.widthOfString('Executive Summary');
  const titleX = (doc.page.width - titleWidth) / 2;
  doc.moveTo(titleX, doc.y)
     .lineTo(titleX + titleWidth, doc.y)
     .strokeColor('#e2e8f0')
     .stroke();
  
  // Check if summary data exists
  if (!reportData.summary) {
    doc.fontSize(12)
       .font(FONT.NORMAL)
       .fillColor('#64748b')  // Slate-500 for message
       .text('No summary data available for this assessment.', { align: 'center' });
    return;
  }
  
  doc.moveDown(1);
  
  // Create a visually appealing summary layout with cards
  const pageWidth = doc.page.width;
  const cardMargin = 20;
  const cardPadding = 15;
  const cardWidth = (pageWidth - 3 * cardMargin) / 2;
  const cardHeight = 120;
  const startY = doc.y;
  
  // Overall Score Card (Left)
  // Draw card background
  doc.roundedRect(cardMargin, startY, cardWidth, cardHeight, 8)
     .fillColor('#f1f5f9')  // Slate-100 for background
     .fill();
  
  // Overall Score Title
  doc.fontSize(14)
     .font(FONT.BOLD)
     .fillColor('#334155')  // Slate-700 for text
     .text('Overall Performance', cardMargin + cardPadding, startY + cardPadding, { 
       width: cardWidth - 2 * cardPadding,
       align: 'center'
     });
  
  // Calculate the overall score and determine color
  const overallScore = reportData.summary?.overallScore;
  const formattedScore = overallScore !== undefined && overallScore !== null ? 
    overallScore.toFixed(1) : 'N/A';
    
  let scoreColor = '#000000';  // Default black
  if (formattedScore !== 'N/A') {
    const score = parseFloat(formattedScore);
    if (score >= 4.5) {
      scoreColor = '#15803d';  // Green-700 for excellent scores
    } else if (score >= 4) {
      scoreColor = '#16a34a';  // Green-600 for great scores
    } else if (score >= 3) {
      scoreColor = '#facc15';  // Yellow-400 for average scores
    } else if (score >= 2) {
      scoreColor = '#f97316';  // Orange-500 for below average
    } else {
      scoreColor = '#ef4444';  // Red-500 for poor scores
    }
  }
  
  // Draw score with colored circle
  const scoreCircleX = cardMargin + cardWidth / 2;
  const scoreCircleY = startY + cardPadding + 40;
  const scoreRadius = 25;
  
  // Draw score circle
  doc.circle(scoreCircleX, scoreCircleY, scoreRadius)
     .fillColor(scoreColor)
     .fill();
     
  // Add score text
  doc.fontSize(18)
     .font(FONT.BOLD)
     .fillColor('#ffffff')  // White text
     .text(formattedScore, scoreCircleX - 15, scoreCircleY - 10, { 
       width: 30, 
       align: 'center'
     });
    
  // Add "out of 5" text
  doc.fontSize(9)
     .fillColor('#ffffff')  // White text
     .text('out of 5', scoreCircleX - 15, scoreCircleY + 10, { 
       width: 30, 
       align: 'center'
     });
  
  // Response Rate Card (Right)
  // Draw card background
  doc.roundedRect(2 * cardMargin + cardWidth, startY, cardWidth, cardHeight, 8)
     .fillColor('#f1f5f9')  // Slate-100 for background
     .fill();
  
  // Response Rate Title
  doc.fontSize(14)
     .font(FONT.BOLD)
     .fillColor('#334155')  // Slate-700 for text
     .text('Response Rate', 2 * cardMargin + cardWidth + cardPadding, startY + cardPadding, { 
       width: cardWidth - 2 * cardPadding,
       align: 'center'
     });
  
  // Calculate response rate and determine color
  const responseRate = reportData.summary.responseRate;
  const responseRateText = responseRate !== undefined && responseRate !== null ? 
    `${(responseRate * 100).toFixed(0)}%` : 'N/A';
    
  let rateColor = '#000000';  // Default black
  if (responseRateText !== 'N/A') {
    const rate = parseInt(responseRateText);
    if (rate >= 90) {
      rateColor = '#15803d';  // Green-700 for excellent response
    } else if (rate >= 70) {
      rateColor = '#16a34a';  // Green-600 for good response
    } else if (rate >= 50) {
      rateColor = '#facc15';  // Yellow-400 for average response
    } else if (rate >= 30) {
      rateColor = '#f97316';  // Orange-500 for below average
    } else {
      rateColor = '#ef4444';  // Red-500 for poor response
    }
  }
  
  // Draw response rate circle
  const rateCircleX = 2 * cardMargin + cardWidth + cardWidth / 2;
  const rateCircleY = startY + cardPadding + 40;
  
  doc.circle(rateCircleX, rateCircleY, scoreRadius)
     .fillColor(rateColor)
     .fill();
     
  // Add response rate text
  doc.fontSize(18)
     .font(FONT.BOLD)
     .fillColor('#ffffff')  // White text
     .text(responseRateText, rateCircleX - 20, rateCircleY - 10, { 
       width: 40, 
       align: 'center'
     });
  
  // Calculate completed and total responses safely
  const completedResponses = reportData.summary.completedResponses || 0;
  const pendingResponses = reportData.summary.pendingResponses || 0;
  const totalResponses = completedResponses + pendingResponses;
  
  // Add response count text
  doc.fontSize(9)
     .fillColor('#ffffff')  // White text
     .text(`${completedResponses}/${totalResponses}`, rateCircleX - 20, rateCircleY + 10, { 
       width: 40, 
       align: 'center'
     });
  
  // Add strengths and development areas below
  doc.fontSize(12)
     .font(FONT.BOLD)
     .fillColor('#334155')  // Slate-700 for text
     .text('Key Insights', cardMargin, startY + cardHeight + cardMargin);
  
  // Draw a subtle line below the section header
  doc.lineWidth(0.5)
     .moveTo(cardMargin, doc.y)
     .lineTo(pageWidth - cardMargin, doc.y)
     .strokeColor('#e2e8f0')
     .stroke();
     
  doc.moveDown(0.5);
  
  // Add strengths section
  if (reportData.summary.topStrengths && reportData.summary.topStrengths.length > 0) {
    doc.fontSize(12)
       .font(FONT.BOLD)
       .fillColor('#334155')  // Slate-700 for text
       .text('Top Strengths:', cardMargin, doc.y);
       
    doc.moveDown(0.5);
    
    // Add each strength with a colored bullet
    reportData.summary.topStrengths.slice(0, 3).forEach((strength: string, index: number) => {
      // Draw bullet point
      doc.circle(cardMargin + 5, doc.y + 5, 3)
         .fillColor('#22c55e')  // Green-500 for strengths
         .fill();
      
      // Draw strength text
      doc.fontSize(11)
         .font(FONT.NORMAL)
         .fillColor('#334155')  // Slate-700 for text
         .text(strength, cardMargin + 15, doc.y, { 
           width: pageWidth - 2 * cardMargin - 15,
           continued: false
         });
         
      doc.moveDown(0.5);
    });
    
    doc.moveDown(0.5);
  }
  
  // Add development areas section
  if (reportData.summary.topDevelopmentAreas && reportData.summary.topDevelopmentAreas.length > 0) {
    doc.fontSize(12)
       .font(FONT.BOLD)
       .fillColor('#334155')  // Slate-700 for text
       .text('Development Opportunities:', cardMargin, doc.y);
       
    doc.moveDown(0.5);
    
    // Add each development area with a colored bullet
    reportData.summary.topDevelopmentAreas.slice(0, 3).forEach((area: string, index: number) => {
      // Draw bullet point
      doc.circle(cardMargin + 5, doc.y + 5, 3)
         .fillColor('#f97316')  // Orange-500 for development areas
         .fill();
      
      // Draw development area text
      doc.fontSize(11)
         .font(FONT.NORMAL)
         .fillColor('#334155')  // Slate-700 for text
         .text(area, cardMargin + 15, doc.y, { 
           width: pageWidth - 2 * cardMargin - 15,
           continued: false
         });
         
      doc.moveDown(0.5);
    });
  }
  
  // Add action-oriented insight text if we have a score
  if (formattedScore !== 'N/A') {
    doc.moveDown(1);
    
    // Draw insight card background
    const insightCardY = doc.y;
    doc.roundedRect(cardMargin, insightCardY, pageWidth - 2 * cardMargin, 60, 8)
       .fillColor('#f0f9ff')  // Sky-50 for background
       .fill();
       
    // Draw insight icon
    doc.circle(cardMargin + cardPadding, insightCardY + 30, 8)
       .fillColor('#0ea5e9')  // Sky-500 for icon
       .fill();
       
    // Draw icon content (i)
    doc.fontSize(12)
       .font(FONT.BOLD)
       .fillColor('#ffffff')  // White for icon text
       .text('i', cardMargin + cardPadding - 2, insightCardY + 25);
    
    // Determine insight text based on score
    const scoreValue = parseFloat(formattedScore);
    let insightText = '';
    
    if (scoreValue >= 4.5) {
      insightText = 'You are performing exceptionally well across most competencies. Continue to leverage your strengths while maintaining focus on the few development areas identified.';
    } else if (scoreValue >= 4) {
      insightText = 'You demonstrate strong performance in most areas. Consider focusing on the specific development opportunities to further enhance your effectiveness.';
    } else if (scoreValue >= 3) {
      insightText = 'Your performance meets expectations in most areas. Focus on addressing the development opportunities identified to improve your overall effectiveness.';
    } else if (scoreValue >= 2) {
      insightText = 'There are several areas where improvement would be beneficial. Create a focused development plan to address the key opportunities identified.';
    } else {
      insightText = 'This assessment indicates significant development needs. We recommend working closely with your manager or coach to create a structured development plan.';
    }
    
    // Add insight text
    doc.fontSize(10)
       .font(FONT.NORMAL)
       .fillColor('#334155')  // Slate-700 for text
       .text(insightText, cardMargin + cardPadding + 20, insightCardY + cardPadding, { 
         width: pageWidth - 2 * cardMargin - 2 * cardPadding - 20,
         align: 'justify'
       });
  }
  
  // Draw a line to separate sections
  doc.moveDown(1.5)
     .strokeColor('#e2e8f0')  // Slate-200 for separator
     .lineWidth(1)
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
     .font(FONT.BOLD)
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
     .font(FONT.BOLD);
  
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
         .font(FONT.BOLD);
      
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
 * Adds the detailed responses section to the PDF with visual representations
 */
function addDetailedResponses(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add detailed responses section title
  doc.moveDown(1)
     .fontSize(18)
     .font(FONT.BOLD)
     .text('Detailed Question Responses', { underline: true });
  
  // Check if question details exist
  if (!reportData.questionDetails || reportData.questionDetails.length === 0) {
    doc.fontSize(12)
       .font('Helvetica')
       .text('No detailed question responses available.');
    return;
  }
  
  // Add explanation for rating scale
  doc.moveDown(1)
     .fontSize(11)
     .font(FONT.NORMAL)
     .text('Rating Scale: 1 = Needs Significant Development, 2 = Needs Some Development, 3 = Meets Expectations, 4 = Exceeds Expectations, 5 = Outstanding Strength');
  
  // Count total questions to ensure all are included
  let totalQuestions = reportData.questionDetails.length;
  doc.moveDown(0.5)
     .fontSize(11)
     .font('Helvetica')
     .text(`This report includes all ${totalQuestions} questions from your assessment.`);
  
  // Log information about question details
  if (!reportData.questionDetails || reportData.questionDetails.length === 0) {
    console.warn("No question details available for PDF report");
    
    doc.moveDown(1)
       .fontSize(12)
       .font('Helvetica-Bold')
       .text("No detailed question data available", { align: 'center' });
       
    return;
  }
  
  console.log(`Processing ${reportData.questionDetails.length} questions for PDF report`);
  
  // Make a copy and ensure questions are sorted properly
  // Log original question count for debugging
  console.log(`Original question count: ${reportData.questionDetails.length}`);
  
  // Ensure no null or undefined elements in questionDetails
  const cleanedQuestionDetails = reportData.questionDetails.filter((q: any) => q !== null && q !== undefined);
  console.log(`Cleaned question count: ${cleanedQuestionDetails.length}`);
  
  // Validate question details
  const validQuestions = cleanedQuestionDetails.filter((q: any) => q && (q.questionId || q.id));
  console.log(`Valid questions (with ID): ${validQuestions.length}`);
  
  // Check if all 50 questions are present, if not, log a warning
  if (validQuestions.length < 50) {
    console.warn(`WARNING: Less than 50 questions found in report data (${validQuestions.length}). This may indicate missing data.`);
  }
  
  // Make sure every question has relationshipRatings defined
  const enhancedQuestions = validQuestions.map((q: any) => {
    if (!q.relationshipRatings || !Array.isArray(q.relationshipRatings)) {
      q.relationshipRatings = [];
    }
    return q;
  });
  
  const sortedQuestions = [...enhancedQuestions].sort((a, b) => {
    // First try to sort by questionId
    const aId = a.questionId || a.id || 0;
    const bId = b.questionId || b.id || 0;
    return aId - bId;
  });
  
  // Log sorted question IDs for debugging
  console.log(`Sorted questions IDs: ${sortedQuestions.slice(0, 5).map(q => q.questionId || q.id).join(', ')}...`);
  
  
  // Group questions by category
  const questionsByCategory: Record<string, any[]> = {};
  sortedQuestions.forEach((question: any) => {
    // Use category or competency or default to "General"
    const category = question.category || question.competency || 'General';
    
    if (!questionsByCategory[category]) {
      questionsByCategory[category] = [];
    }
    questionsByCategory[category].push(question);
  });
  
  console.log(`Grouped questions into ${Object.keys(questionsByCategory).length} categories`);
  
  // Create a section for each category
  let categoryCount = 0;
  Object.entries(questionsByCategory).forEach(([category, questions]) => {
    // Add a new page for each category (except the first one if we're at the beginning of the document)
    if (categoryCount > 0 || doc.y > doc.page.height - 400) {
      doc.addPage();
    }
    categoryCount++;
    
    // Add category title
    doc.fontSize(16)
       .font(FONT.BOLD)
       .text(category, { underline: true });
    
    console.log(`Adding ${questions.length} questions for category "${category}"`);
    
    // Add each question and its responses
    questions.forEach((question, index) => {
      // Check if we need a new page - leave more space for visualizations
      if (doc.y > doc.page.height - 300) {
        doc.addPage();
        
        // Add category title on new page
        doc.fontSize(16)
           .font(FONT.BOLD)
           .text(`${category} (continued)`, { underline: true });
      }
      
      // Get question text with fallback options
      const questionText = question.question || 
                          question.questionText || 
                          `Question ${question.questionId || index + 1}`;
      
      // Question number and text
      doc.moveDown(1)
         .fontSize(12)
         .font('Helvetica-Bold')
         .text(`Question ${index + 1}: ${questionText}`);
      
      // Self vs Others rating
      doc.moveDown(0.5)
         .fontSize(11)
         .font(FONT.NORMAL);
      
      // Process relationship ratings to ensure we have accurate data
      let managerRating = 0;
      let managerCount = 0;
      let peerRating = 0;
      let peerCount = 0;
      let directReportRating = 0;
      let directReportCount = 0;
      let otherRating = 0;
      let otherCount = 0;
      let othersTotal = 0;
      let othersCount = 0;
      
      // Extract accurate data from relationshipRatings if available
      if (question.relationshipRatings && Array.isArray(question.relationshipRatings) && question.relationshipRatings.length > 0) {
        console.log(`Found ${question.relationshipRatings.length} relationship ratings for question ${question.questionId || index + 1}`);
        console.log(`Debug ratings for question ${question.questionId}: ${JSON.stringify(question.relationshipRatings.map(r => ({ 
          rel: r.relationship, 
          rating: r.rating,
          resp: r.respondentId 
        })))}`);
        
        // Define the structure for relationship rating
        interface RelationshipRating {
          relationship: string;
          rating: number | null;
          comments?: string;
          respondentId?: number;
        }
        
        question.relationshipRatings.forEach((r: RelationshipRating) => {
          // Skip self ratings as we already have that data
          if (r.relationship === 'self') {
            return;
          }
          
          // Skip ratings that are null/undefined or NaN
          if (r.rating === null || r.rating === undefined || isNaN(r.rating)) {
            console.log(`Skipping invalid rating in question ${question.questionId} for ${r.relationship}: ${r.rating}`);
            return;
          }
          
          // Accumulate in others total regardless of relationship type
          othersTotal += r.rating;
          othersCount++;
          
          // Sort response by relationship type
          if (r.relationship === 'manager') {
            managerRating += r.rating;
            managerCount++;
          } else if (r.relationship === 'peer') {
            peerRating += r.rating;
            peerCount++;
          } else if (r.relationship === 'direct_report') {
            directReportRating += r.rating;
            directReportCount++;
          } else {
            // This captures any other relationship types
            otherRating += r.rating;
            otherCount++;
          }
        });
      }
      
      // Calculate averages for each relationship type
      const managerAvg = managerCount > 0 ? (managerRating / managerCount) : null;
      const peerAvg = peerCount > 0 ? (peerRating / peerCount) : null;
      const directReportAvg = directReportCount > 0 ? (directReportRating / directReportCount) : null;
      const otherAvg = otherCount > 0 ? (otherRating / otherCount) : null;
      
      // Calculate others average from relationship data first, then fall back to pre-calculated averageRating
      let calculatedOthersAvg = null;
      if (othersCount > 0) {
        calculatedOthersAvg = othersTotal / othersCount;
      }
      
      // Use the self rating from the data, with better fallback options
      let selfRating: number | string = 'N/A';
      if (typeof question.selfRating === 'number' && !isNaN(question.selfRating)) {
        selfRating = question.selfRating;
        console.log(`Found self rating ${selfRating} directly in question data for question ${question.questionId || index + 1}`);
      } else if (question.relationshipRatings && Array.isArray(question.relationshipRatings)) {
        // Look for 'self' in relationship ratings
        const selfRelations = question.relationshipRatings.filter(r => 
          r.relationship === 'self' && 
          typeof r.rating === 'number' && 
          !isNaN(r.rating)
        );
        
        if (selfRelations.length > 0) {
          // If multiple self ratings, use the first valid one
          selfRating = selfRelations[0].rating;
          console.log(`Found self rating ${selfRating} in relationship ratings for question ${question.questionId || index + 1}`);
        }
      }
      
      // Debug what was found or not found
      if (selfRating === 'N/A') {
        console.log(`WARNING: No self rating found for question ${question.questionId || index + 1}`);
      }
      
      // Prioritize our calculated average for others, with better fallback handling
      let othersRating: number | string = 'N/A';
      if (calculatedOthersAvg !== null && !isNaN(calculatedOthersAvg)) {
        othersRating = calculatedOthersAvg.toFixed(1);
        console.log(`Using calculated others avg ${othersRating} for question ${question.questionId || index + 1} (from ${othersCount} responses)`);
      } else if (typeof question.averageRating === 'number' && !isNaN(question.averageRating)) {
        othersRating = question.averageRating.toFixed(1);
        console.log(`Using averageRating ${othersRating} for question ${question.questionId || index + 1}`);
      } else if (typeof question.averageOthersRating === 'number' && !isNaN(question.averageOthersRating)) {
        // Try averageOthersRating if it exists
        othersRating = question.averageOthersRating.toFixed(1);
        console.log(`Using averageOthersRating ${othersRating} for question ${question.questionId || index + 1}`);
      } else {
        // See if we can find other ratings directly in the relationship ratings
        const otherRelations = question.relationshipRatings?.filter(r => 
          r.relationship !== 'self' && 
          typeof r.rating === 'number' && 
          !isNaN(r.rating)
        ) || [];
        
        if (otherRelations.length > 0) {
          // Calculate avg manually
          const sum = otherRelations.reduce((total, r) => total + r.rating, 0);
          const avg = sum / otherRelations.length;
          othersRating = avg.toFixed(1);
          console.log(`Manually calculated others rating ${othersRating} from ${otherRelations.length} relations for question ${question.questionId || index + 1}`);
        } else {
          console.log(`WARNING: No others rating found for question ${question.questionId || index + 1}`);
        }
      }
      
      // Calculate difference if both values are available
      let difference = '';
      if (typeof selfRating === 'number' && !isNaN(Number(othersRating))) {
        const diff = selfRating - parseFloat(othersRating as string);
        difference = diff.toFixed(1);
        
        // Add + sign for positive differences
        if (diff > 0) {
          difference = '+' + difference;
        }
      }
      
      // Create a table for the scores - expanded to include all relationship types
      const tableY = doc.y;
      
      // Headers
      doc.font(FONT.BOLD)
         .text('Self Rating', 50, tableY, { width: 100, continued: true })
         .text('Others Avg', 150, tableY, { width: 75, continued: true });
         
      // Only add relationship type columns if we have data for them
      let col = 225;
      if (managerCount > 0) {
        doc.text('Manager', col, tableY, { width: 75, continued: true });
        col += 75;
      }
      if (peerCount > 0) {
        doc.text('Peers', col, tableY, { width: 75, continued: true });
        col += 75;
      }
      if (directReportCount > 0) {
        doc.text('Direct Reports', col, tableY, { width: 90, continued: false });
      }
      
      // Values
      doc.moveDown(0.5)
         .font(FONT.NORMAL);
      
      // Add all the rating data with better styling
      doc.fillColor('#000')
         .font(FONT.BOLD)
         .text(selfRating.toString(), 50, doc.y, { width: 100, continued: true })
         .text(othersRating.toString(), 150, doc.y, { width: 75, continued: true });
      
      // Add relationship-specific values if available with improved styling
      col = 225;
      let continueTxt = true;
      
      if (managerCount > 0) {
        const value = managerAvg !== null ? managerAvg.toFixed(1) : 'N/A';
        // Use color coding for manager ratings
        doc.fillColor(managerAvg !== null ? '#0284c7' : '#666')
           .text(value, col, doc.y, { width: 75, continued: true });
        col += 75;
      }
      
      if (peerCount > 0) {
        const value = peerAvg !== null ? peerAvg.toFixed(1) : 'N/A';
        // Use color coding for peer ratings
        doc.fillColor(peerAvg !== null ? '#059669' : '#666')
           .text(value, col, doc.y, { width: 75, continued: true });
        col += 75;
      }
      
      if (directReportCount > 0) {
        const value = directReportAvg !== null ? directReportAvg.toFixed(1) : 'N/A';
        // Use color coding for direct report ratings
        doc.fillColor(directReportAvg !== null ? '#9333ea' : '#666')
           .text(value, col, doc.y, { width: 90, continued: false });
        continueTxt = false;
      }
      
      // End line if still continued
      if (continueTxt) {
        doc.text('', { continued: false });
      }
      
      // Add difference in a new line with color coding
      if (difference && difference !== '') {
        // Determine color based on difference value
        const diffValue = parseFloat(difference);
        let diffColor = '#000'; // Default black
        
        if (diffValue > 0.5) {
          diffColor = '#4f46e5'; // Blue for significantly higher self-rating
        } else if (diffValue < -0.5) {
          diffColor = '#ef4444'; // Red for significantly lower self-rating
        } else {
          diffColor = '#047857'; // Green for aligned ratings
        }
        
        doc.moveDown(0.5)
           .fontSize(10)
           .font(FONT.BOLD)
           .fillColor(diffColor)
           .text(`Difference (Self - Others): ${difference}`, { align: 'left' });
      }
      
      // Add a respondent type visualization - horizontal bar comparison
      if ((managerCount > 0 || peerCount > 0 || directReportCount > 0) && 
          (managerAvg !== null || peerAvg !== null || directReportAvg !== null)) {
        doc.moveDown(1.5)
           .fontSize(11)
           .font(FONT.BOLD)
           .fillColor('#000')
           .text('Respondent Types Comparison', { align: 'center' });
        
        // Bar chart starting position
        const compareY = doc.y + 10;
        const barStartX = 200;
        const barMaxWidth = 250;
        const barHeight = 18;
        const barGap = 6;
        let currentY = compareY;
        
        // Draw the scale background - from 1 to 5
        doc.rect(barStartX, currentY - 5, barMaxWidth, 15 + (barHeight + barGap) * 4)
           .fillColor('#f8f9fa')
           .fill()
           .stroke('#e5e7eb');
           
        // Draw scale ticks
        for (let i = 0; i <= 5; i++) {
          const x = barStartX + (i * barMaxWidth / 5);
          
          // Draw vertical lines
          doc.strokeColor('#d1d5db')
             .lineWidth(0.5)
             .moveTo(x, currentY - 5)
             .lineTo(x, currentY + 15 + (barHeight + barGap) * 4)
             .stroke();
          
          // Draw tick labels
          doc.fillColor('#333')
             .fontSize(8)
             .font('Helvetica')
             .text(i.toString(), x - 3, currentY + 15 + (barHeight + barGap) * 4, { width: 6, align: 'center' });
        }
        
        // Draw self rating bar if available
        if (selfRating !== 'N/A' && selfRating !== null) {
          currentY += 5;
          const selfValue = Number(selfRating);
          const selfBarWidth = Math.max(5, (selfValue / 5) * barMaxWidth);
          
          // Draw label
          doc.fillColor('#000')
             .fontSize(9)
             .font(FONT.BOLD)
             .text('Self:', 150, currentY + barHeight/2 - 5, { width: 40, align: 'right' });
          
          // Draw bar
          doc.roundedRect(barStartX, currentY, selfBarWidth, barHeight, 3)
             .fillColor('#4f46e5') // Blue for self
             .fill();
             
          // Draw value
          doc.fillColor('#000')
             .fontSize(9)
             .font(FONT.BOLD)
             .text(selfValue.toFixed(1), barStartX + selfBarWidth + 5, currentY + barHeight/2 - 5);
          
          currentY += barHeight + barGap;
        }
        
        // Draw manager rating bar if available
        if (managerCount > 0 && managerAvg !== null) {
          const managerBarWidth = Math.max(5, (managerAvg / 5) * barMaxWidth);
          
          // Draw label
          doc.fillColor('#000')
             .fontSize(9)
             .font(FONT.BOLD)
             .text('Manager:', 150, currentY + barHeight/2 - 5, { width: 40, align: 'right' });
          
          // Draw bar
          doc.roundedRect(barStartX, currentY, managerBarWidth, barHeight, 3)
             .fillColor('#0284c7') // Sky blue for manager
             .fill();
             
          // Draw value and count
          doc.fillColor('#000')
             .fontSize(9)
             .font(FONT.BOLD)
             .text(`${managerAvg.toFixed(1)} (${managerCount})`, barStartX + managerBarWidth + 5, currentY + barHeight/2 - 5);
          
          currentY += barHeight + barGap;
        }
        
        // Draw peer rating bar if available
        if (peerCount > 0 && peerAvg !== null) {
          const peerBarWidth = Math.max(5, (peerAvg / 5) * barMaxWidth);
          
          // Draw label
          doc.fillColor('#000')
             .fontSize(9)
             .font(FONT.BOLD)
             .text('Peers:', 150, currentY + barHeight/2 - 5, { width: 40, align: 'right' });
          
          // Draw bar
          doc.roundedRect(barStartX, currentY, peerBarWidth, barHeight, 3)
             .fillColor('#059669') // Emerald for peers
             .fill();
             
          // Draw value and count
          doc.fillColor('#000')
             .fontSize(9)
             .font(FONT.BOLD)
             .text(`${peerAvg.toFixed(1)} (${peerCount})`, barStartX + peerBarWidth + 5, currentY + barHeight/2 - 5);
          
          currentY += barHeight + barGap;
        }
        
        // Draw direct report rating bar if available
        if (directReportCount > 0 && directReportAvg !== null) {
          const drBarWidth = Math.max(5, (directReportAvg / 5) * barMaxWidth);
          
          // Draw label
          doc.fillColor('#000')
             .fontSize(9)
             .font(FONT.BOLD)
             .text('Direct Reports:', 150, currentY + barHeight/2 - 5, { width: 40, align: 'right' });
          
          // Draw bar
          doc.roundedRect(barStartX, currentY, drBarWidth, barHeight, 3)
             .fillColor('#9333ea') // Purple for direct reports
             .fill();
             
          // Draw value and count
          doc.fillColor('#000')
             .fontSize(9)
             .font(FONT.BOLD)
             .text(`${directReportAvg.toFixed(1)} (${directReportCount})`, barStartX + drBarWidth + 5, currentY + barHeight/2 - 5);
          
          currentY += barHeight + barGap;
        }
        
        // Add legend for respondent counts
        doc.moveDown(3)
           .fillColor('#666')
           .fontSize(8)
           .font('Helvetica')
           .text('(Number in parentheses indicates the count of respondents in each category)', { align: 'center' });
      }
      
      // Add visual representation of scores (bar chart)
      drawRatingVisual(doc, selfRating, othersRating);
      
      // Add frequency distribution if available
      // First check frequencyDistribution, then try responseCounts as fallback
      if (question.frequencyDistribution && Object.keys(question.frequencyDistribution).length > 0) {
        console.log(`Drawing frequency distribution for question ${question.questionId || index + 1} from frequencyDistribution`);
        drawFrequencyDistribution(doc, question.frequencyDistribution);
      } else if (question.responseCounts && Object.keys(question.responseCounts).length > 0) {
        console.log(`Drawing frequency distribution for question ${question.questionId || index + 1} from responseCounts`);
        drawFrequencyDistribution(doc, question.responseCounts);
      } else {
        console.log(`No distribution data for question ${question.questionId || index + 1}`);
        doc.moveDown(0.5)
           .fontSize(10)
           .font(FONT.NORMAL)
           .text('No response distribution data available for this question.', { align: 'center' });
        doc.moveDown(0.5);
      }
      
      // Add comments if any
      if (question.comments && question.comments.length > 0) {
        doc.moveDown(1)
           .fontSize(11)
           .font('Helvetica-Bold')
           .text('Comments:');
           
        question.comments.forEach((comment: string) => {
          doc.moveDown(0.5)
             .fontSize(10)
             .font(FONT.NORMAL)
             .text(`"${comment}"`, { width: 400 });
        });
      }
      
      // Add a divider
      doc.moveDown(1)
         .moveTo(50, doc.y)
         .lineTo(500, doc.y)
         .stroke()
         .moveDown(0.5);
    });
  });
}

/**
 * Draws a visual representation of self vs. others ratings
 * Enhanced to include a more visually appealing bar chart with cleaner style
 */
function drawRatingVisual(doc: PDFKit.PDFDocument, selfRating: number | string, othersRating: number | string): void {
  if ((selfRating === 'N/A' || selfRating === null) && (othersRating === 'N/A' || othersRating === null)) {
    doc.moveDown(1)
       .fontSize(10)
       .font(FONT.NORMAL)
       .text('No rating data available for this question.', { align: 'center' });
    return; // Skip visual if no ratings available
  }
  
  doc.moveDown(1);
  const startY = doc.y;
  
  // Draw title with more context
  doc.fontSize(12)
     .font(FONT.BOLD)
     .text('Rating Comparison: Self vs Others', { align: 'center' });
  
  // Calculate available width for better scaling
  const pageWidth = doc.page.width;
  const margin = 50;
  const availableWidth = pageWidth - 2 * margin;
  
  // Draw scale with improved styling
  const scaleStartX = margin + 50; // Add space for labels
  const scaleWidth = availableWidth - 100; // Leave space for labels
  const scaleY = startY + 30;
  const barHeight = 30; // Taller bars for better visibility
  const barGap = 15;    // Gap between bars
  
  // Draw light background for the chart
  doc.rect(scaleStartX, scaleY - 5, scaleWidth, barHeight * 2 + barGap + 15)
     .fillColor('#f8f9fa')
     .fill()
     .strokeColor('#e5e7eb')
     .lineWidth(1)
     .stroke();
  
  // Draw scale divisions with better styling
  for (let i = 0; i <= 5; i++) {
    const x = scaleStartX + (i * scaleWidth / 5);
    
    // Draw vertical grid lines
    doc.strokeColor('#d1d5db')
       .lineWidth(0.5)
       .moveTo(x, scaleY - 5)
       .lineTo(x, scaleY + barHeight * 2 + barGap + 10)
       .stroke();
       
    // Draw scale numbers with better positioning
    doc.fillColor('#333')
       .fontSize(9)
       .font('Helvetica')
       .text(i.toString(), x - 4, scaleY + barHeight * 2 + barGap + 12, { width: 8, align: 'center' });
  }
  
  // Add a "X-axis" label
  doc.fillColor('#333')
     .fontSize(9)
     .font('Helvetica-Bold')
     .text('Rating Scale', scaleStartX + scaleWidth/2 - 25, scaleY + barHeight * 2 + barGap + 30);
  
  // Handle and draw self-rating bar
  let selfValue: number | null = null;
  if (selfRating !== 'N/A' && selfRating !== null && !isNaN(Number(selfRating))) {
    selfValue = Number(selfRating);
    const selfBarWidth = (selfValue / 5) * scaleWidth;
    
    // Draw "Self" label
    doc.fillColor('#000')
       .fontSize(10)
       .font('Helvetica-Bold')
       .text('Self:', margin, scaleY + barHeight/2 - 5, { width: 45, align: 'right' });
    
    // Draw self rating bar with rounded corners
    doc.roundedRect(scaleStartX, scaleY, selfBarWidth, barHeight, 3)
       .fillColor('#4f46e5') // Blue for self
       .fill();
    
    // Draw rating value at the end of the bar
    doc.fillColor('#000')
       .fontSize(11)
       .font('Helvetica-Bold')
       .text(selfValue.toFixed(1), scaleStartX + selfBarWidth + 5, scaleY + barHeight/2 - 5);
  } else {
    // Show N/A for self
    doc.fillColor('#000')
       .fontSize(10)
       .font('Helvetica-Bold')
       .text('Self:', margin, scaleY + barHeight/2 - 5, { width: 45, align: 'right' });
    
    doc.fillColor('#666')
       .fontSize(11)
       .text('N/A', scaleStartX + 5, scaleY + barHeight/2 - 5);
  }
  
  // Handle and draw others-rating bar
  let othersValue: number | null = null;
  if (othersRating !== 'N/A' && othersRating !== null && !isNaN(Number(othersRating))) {
    othersValue = Number(othersRating);
    const othersBarWidth = (othersValue / 5) * scaleWidth;
    
    // Draw "Others" label
    doc.fillColor('#000')
       .fontSize(10)
       .font('Helvetica-Bold')
       .text('Others:', margin, scaleY + barHeight + barGap + barHeight/2 - 5, { width: 45, align: 'right' });
    
    // Draw others rating bar with rounded corners
    doc.roundedRect(scaleStartX, scaleY + barHeight + barGap, othersBarWidth, barHeight, 3)
       .fillColor('#10b981') // Green for others
       .fill();
    
    // Draw rating value at the end of the bar
    doc.fillColor('#000')
       .fontSize(11)
       .font('Helvetica-Bold')
       .text(othersValue.toFixed(1), scaleStartX + othersBarWidth + 5, scaleY + barHeight + barGap + barHeight/2 - 5);
  } else {
    // Show N/A for others
    doc.fillColor('#000')
       .fontSize(10)
       .font('Helvetica-Bold')
       .text('Others:', margin, scaleY + barHeight + barGap + barHeight/2 - 5, { width: 45, align: 'right' });
    
    doc.fillColor('#666')
       .fontSize(11)
       .text('N/A', scaleStartX + 5, scaleY + barHeight + barGap + barHeight/2 - 5);
  }
  
  // Calculate and display the difference if both values are available
  if (selfValue !== null && othersValue !== null) {
    const difference = selfValue - othersValue;
    const differenceText = difference > 0 ? `+${difference.toFixed(1)}` : difference.toFixed(1);
    const differenceColor = difference > 0 ? '#4f46e5' : (difference < 0 ? '#ef4444' : '#333');
    
    doc.moveDown(2.5)
       .fillColor(differenceColor)
       .fontSize(10)
       .font('Helvetica-Bold')
       .text(`Difference (Self - Others): ${differenceText}`, { align: 'center' });
  }
  
  // Add rating scale description below the chart
  doc.moveDown(0.5)
     .fillColor('#000')
     .fontSize(9)
     .font('Helvetica')
     .text('Scale: 1 = Needs Development, 2 = Developing, 3 = Meets Expectations, 4 = Exceeds Expectations, 5 = Outstanding', 
           { align: 'center' });
  
  doc.moveDown(1);
}

/**
 * Draws a frequency distribution chart for responses
 * Enhanced with better styling and layout - VERTICAL BAR CHART
 */
function drawFrequencyDistribution(doc: PDFKit.PDFDocument, distribution: Record<string, number>): void {
  // Bail out if the distribution is empty
  if (!distribution || Object.keys(distribution).length === 0) {
    doc.moveDown(1)
       .fontSize(10)
       .font('Helvetica')
       .text('No response distribution data available.', { align: 'center' });
    doc.moveDown(1);
    return;
  }
  
  doc.moveDown(1);
  const startY = doc.y;
  
  // Draw title with better styling
  doc.fontSize(12)
     .font('Helvetica-Bold')
     .text('Response Distribution', { align: 'center' });
  
  // Calculate available space
  const availableWidth = doc.page.width - 100; // 50px margin on each side
  
  // Find the maximum frequency to scale the chart properly
  const maxFrequency = Math.max(1, ...Object.values(distribution));
  
  // Sort entries by rating for better visualization (1 to 5)
  const sortedEntries = Object.entries(distribution)
    .sort(([ratingA], [ratingB]) => {
      return parseInt(ratingA) - parseInt(ratingB);
    });
  
  // Chart dimensions with improved sizing for VERTICAL bars
  const barWidth = 40;                // Width of each vertical bar
  const barGap = 20;                  // Gap between bars
  const maxBarHeight = 120;           // Maximum height for bars
  const labelHeight = 20;             // Height for labels below bars
  const valueHeight = 20;             // Height for values above bars
  const totalBarWidth = sortedEntries.length * (barWidth + barGap); // Total width needed for all bars
  
  // Calculate starting position to center the chart
  const chartStartX = (doc.page.width - totalBarWidth) / 2;
  const chartStartY = startY + 30; // Space for title and axis labels
  const chartBottomY = chartStartY + maxBarHeight; // Y position of x-axis
  
  // Draw X and Y axes for the chart
  doc.moveTo(chartStartX - 10, chartStartY)
     .lineTo(chartStartX - 10, chartBottomY + 5)
     .stroke(); // Y axis
  
  doc.moveTo(chartStartX - 10, chartBottomY)
     .lineTo(chartStartX + totalBarWidth, chartBottomY)
     .stroke(); // X axis
  
  // Draw Y-axis labels (number of responses)
  for (let i = 0; i <= 4; i++) {
    const value = Math.ceil(maxFrequency * i / 4);
    const yPos = chartBottomY - (i * maxBarHeight / 4);
    
    // Draw tick mark
    doc.moveTo(chartStartX - 15, yPos)
       .lineTo(chartStartX - 10, yPos)
       .stroke();
    
    // Draw value
    doc.fontSize(8)
       .font('Helvetica')
       .text(value.toString(), chartStartX - 30, yPos - 4, { width: 20, align: 'right' });
  }
  
  // Y-axis label
  doc.fontSize(9)
     .font('Helvetica-Bold')
     .text('Number of Responses', chartStartX - 60, chartStartY + maxBarHeight/2 - 20, { width: 50, align: 'center' });
  
  // Color palette for bars based on rating values
  const getBarColor = (rating: number | string): string => {
    const ratingNum = typeof rating === 'string' ? parseInt(rating) : rating;
    switch(ratingNum) {
      case 1: return '#ef4444'; // Red for low ratings
      case 2: return '#f97316'; // Orange for below average
      case 3: return '#facc15'; // Yellow for average
      case 4: return '#84cc16'; // Light green for good
      case 5: return '#22c55e'; // Green for excellent
      default: return '#8884d8'; // Purple default
    }
  };
  
  // Calculate total responses for percentage
  const totalResponses = Object.values(distribution).reduce((sum, val) => sum + val, 0);
  
  // Draw each vertical bar
  sortedEntries.forEach(([rating, frequency], index) => {
    const barX = chartStartX + (index * (barWidth + barGap));
    const barHeight = Math.max(5, (frequency / maxFrequency) * maxBarHeight); // Minimum height of 5px
    const barY = chartBottomY - barHeight;
    const barColor = getBarColor(rating);
    
    // Draw vertical bar with rounded top corners
    doc.roundedRect(barX, barY, barWidth, barHeight, 3)
       .fillColor(barColor)
       .fill();
    
    // Draw rating number below the bar
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000')
       .text(rating, barX, chartBottomY + 5, { width: barWidth, align: 'center' });
    
    // Draw frequency count above the bar
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000')
       .text(frequency.toString(), barX, barY - 15, { width: barWidth, align: 'center' });
    
    // Add percentage calculation as a small label
    const percentage = totalResponses > 0 ? Math.round((frequency / totalResponses) * 100) : 0;
    doc.fontSize(8)
       .font('Helvetica')
       .fillColor('#555')
       .text(`(${percentage}%)`, barX, barY - 25, { width: barWidth, align: 'center' });
  });
  
  // Add a note about the rating scale
  doc.moveDown(Object.keys(distribution).length * 0.8 + 1.5)
     .fillColor('#000')
     .fontSize(9)
     .font('Helvetica')
     .text('Rating Scale: 1 = Needs Development, 5 = Outstanding', { align: 'center' });
  
  doc.moveDown(1);
}

/**
 * Adds the recommendations section to the PDF
 */
function addRecommendations(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add a new page for recommendations
  doc.addPage();
  
  // Add recommendations section title
  doc.fontSize(18)
     .font(FONT.BOLD)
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