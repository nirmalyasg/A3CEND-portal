import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { autoTable } from 'jspdf-autotable';

interface ReportSummary {
  overallScore: number;
  responseRate: number;
  completedResponses: number;
  pendingResponses: number;
  topStrengths: string[];
  topDevelopmentAreas: string[];
}

interface CategoryScore {
  category: string;
  selfScore: number;
  othersScore: number;
  gap: number;
}

interface QuestionDetail {
  questionId: number;
  question: string;
  category: string;
  selfRating?: number;
  averageRating: number;
  responseCounts: { [rating: number]: number };
  relationshipRatings?: {
    respondentId: number;
    relationship: string;
    rating: number;
    comments?: string;
  }[];
}

interface RelationshipBreakdown {
  relationship: string;
  count: number;
  averageScore: number;
}

export interface AssessmentReportData {
  summary: ReportSummary;
  categoryScores: CategoryScore[];
  questionDetails: QuestionDetail[];
  relationshipBreakdown?: RelationshipBreakdown[];
  comments?: string[];
}

export interface AssessmentReportMetadata {
  title: string;
  userName: string;
  generatedAt: Date;
  assessmentTitle: string;
}

/**
 * Generates a PDF report for a 360 Assessment
 * @param reportData The assessment report data
 * @param metadata The metadata for the report
 * @returns A Uint8Array containing the PDF data
 */
export function generateAssessmentReportPDF(
  reportData: AssessmentReportData,
  metadata: AssessmentReportMetadata
): Uint8Array {
  // Create a new PDF document
  const doc = new jsPDF();
  
  // Add header
  doc.setFontSize(18);
  doc.setTextColor(0, 51, 102); // Navy blue
  doc.text(metadata.title, 105, 20, { align: 'center' });
  
  doc.setFontSize(14);
  doc.text(`360 Assessment Report: ${metadata.assessmentTitle}`, 105, 30, { align: 'center' });
  
  doc.setFontSize(12);
  doc.setTextColor(80, 80, 80); // Dark gray
  doc.text(`Prepared for: ${metadata.userName}`, 105, 40, { align: 'center' });
  doc.text(`Generated on: ${metadata.generatedAt.toLocaleDateString()}`, 105, 46, { align: 'center' });
  
  // Add a separator line
  doc.setDrawColor(0, 51, 102); // Navy blue
  doc.setLineWidth(0.5);
  doc.line(20, 50, 190, 50);
  
  // Summary Section
  doc.setFontSize(14);
  doc.setTextColor(0, 51, 102); // Navy blue
  doc.text('Executive Summary', 20, 60);
  
  // Summary values
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0); // Black
  
  // Neat summary table
  autoTable(doc, {
    startY: 65,
    head: [['Metric', 'Value']],
    body: [
      ['Overall Score', reportData.summary.overallScore.toFixed(1)],
      ['Response Rate', `${reportData.summary.responseRate.toFixed(0)}%`],
      ['Completed Responses', reportData.summary.completedResponses.toString()],
      ['Pending Responses', reportData.summary.pendingResponses.toString()]
    ],
    theme: 'grid',
    headStyles: { fillColor: [0, 51, 102], textColor: [255, 255, 255] },
    styles: { overflow: 'linebreak', cellPadding: 4 },
    columnStyles: { 0: { cellWidth: 80 } }
  });
  
  let yPos = (doc as any).lastAutoTable.finalY + 10;
  
  // Top Strengths
  doc.setFontSize(13);
  doc.setTextColor(0, 102, 51); // Dark green
  doc.text('Top Strengths', 20, yPos);
  yPos += 8;
  
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0); // Black
  reportData.summary.topStrengths.forEach((strength, index) => {
    doc.text(`${index + 1}. ${strength}`, 25, yPos);
    yPos += 6;
  });
  
  yPos += 5;
  
  // Development Areas
  doc.setFontSize(13);
  doc.setTextColor(153, 0, 0); // Dark red
  doc.text('Development Areas', 20, yPos);
  yPos += 8;
  
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0); // Black
  reportData.summary.topDevelopmentAreas.forEach((area, index) => {
    doc.text(`${index + 1}. ${area}`, 25, yPos);
    yPos += 6;
  });
  
  yPos += 5;
  
  // Add a new page if we're running out of space
  if (yPos > 250) {
    doc.addPage();
    yPos = 20;
  }
  
  // Category Scores Section
  doc.setFontSize(14);
  doc.setTextColor(0, 51, 102); // Navy blue
  doc.text('Category Analysis', 20, yPos);
  yPos += 10;
  
  // Category scores table
  const categoryRows = reportData.categoryScores.map(cat => [
    cat.category,
    cat.selfScore.toFixed(1),
    cat.othersScore.toFixed(1),
    cat.gap.toFixed(1)
  ]);
  
  autoTable(doc, {
    startY: yPos,
    head: [['Category', 'Self Score', 'Others Score', 'Gap']],
    body: categoryRows,
    theme: 'grid',
    headStyles: { fillColor: [0, 51, 102], textColor: [255, 255, 255] },
    styles: { overflow: 'linebreak', cellPadding: 4 },
  });
  
  yPos = (doc as any).lastAutoTable.finalY + 15;
  
  // Add a new page for question details
  doc.addPage();
  
  // Question Details Section
  doc.setFontSize(14);
  doc.setTextColor(0, 51, 102); // Navy blue
  doc.text('Detailed Question Analysis', 20, 20);
  
  // Group questions by category
  const questionsByCategory: { [key: string]: QuestionDetail[] } = {};
  reportData.questionDetails.forEach(q => {
    if (!questionsByCategory[q.category]) {
      questionsByCategory[q.category] = [];
    }
    questionsByCategory[q.category].push(q);
  });
  
  let currentY = 30;
  
  // For each category, create a table of questions
  Object.entries(questionsByCategory).forEach(([category, questions]) => {
    // Check if we need a new page
    if (currentY > 240) {
      doc.addPage();
      currentY = 20;
    }
    
    // Category header
    doc.setFontSize(12);
    doc.setTextColor(0, 51, 102); // Navy blue
    doc.text(category, 20, currentY);
    currentY += 8;
    
    // Question rows for this category
    const questionRows = questions.map(q => [
      q.question,
      q.selfRating?.toFixed(1) || 'N/A',
      q.averageRating.toFixed(1),
      q.selfRating ? (q.selfRating - q.averageRating).toFixed(1) : 'N/A'
    ]);
    
    autoTable(doc, {
      startY: currentY,
      head: [['Question', 'Self', 'Others', 'Gap']],
      body: questionRows,
      theme: 'grid',
      headStyles: { fillColor: [0, 51, 102], textColor: [255, 255, 255] },
      styles: { overflow: 'linebreak', cellPadding: 3, fontSize: 9 },
      columnStyles: { 0: { cellWidth: 100 } }
    });
    
    currentY = (doc as any).lastAutoTable.finalY + 15;
  });
  
  // Relationship Breakdown if available
  if (reportData.relationshipBreakdown && reportData.relationshipBreakdown.length > 0) {
    // Check if we need a new page
    if (currentY > 240) {
      doc.addPage();
      currentY = 20;
    }
    
    doc.setFontSize(14);
    doc.setTextColor(0, 51, 102); // Navy blue
    doc.text('Feedback by Relationship', 20, currentY);
    currentY += 10;
    
    const relationshipRows = reportData.relationshipBreakdown.map(r => [
      r.relationship,
      r.count.toString(),
      r.averageScore.toFixed(1)
    ]);
    
    autoTable(doc, {
      startY: currentY,
      head: [['Relationship', 'Number of Responses', 'Average Score']],
      body: relationshipRows,
      theme: 'grid',
      headStyles: { fillColor: [0, 51, 102], textColor: [255, 255, 255] },
      styles: { overflow: 'linebreak', cellPadding: 4 }
    });
    
    currentY = (doc as any).lastAutoTable.finalY + 15;
  }
  
  // Comments section if available
  if (reportData.comments && reportData.comments.length > 0) {
    // Add a new page for comments
    doc.addPage();
    
    doc.setFontSize(14);
    doc.setTextColor(0, 51, 102); // Navy blue
    doc.text('Feedback Comments', 20, 20);
    
    let commentY = 30;
    
    reportData.comments.forEach((comment, index) => {
      // Check if we need a new page
      if (commentY > 250) {
        doc.addPage();
        commentY = 20;
      }
      
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0); // Black
      
      // Split comment into lines to fit the page width
      const textLines = doc.splitTextToSize(comment, 170);
      doc.text(textLines, 20, commentY);
      
      commentY += (textLines.length * 5) + 10;
      
      // Add a separator except for the last comment
      if (index < reportData.comments!.length - 1) {
        doc.setDrawColor(200, 200, 200); // Light gray
        doc.setLineWidth(0.2);
        doc.line(20, commentY - 5, 190, commentY - 5);
      }
    });
  }
  
  // Add footer with page numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(`Page ${i} of ${pageCount}`, 105, 290, { align: 'center' });
  }
  
  // Return the PDF as a Uint8Array
  return new Uint8Array(doc.output('arraybuffer'));
}