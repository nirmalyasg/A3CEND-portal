import * as jsPDFModule from 'jspdf';
import 'jspdf-autotable';
import { autoTable } from 'jspdf-autotable';

// Fix the import issue with jsPDF
const jsPDF = jsPDFModule.default || jsPDFModule;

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
  
  // Safe access functions to handle potentially missing data
  const safeNumber = (value: any, defaultValue = 0): number => {
    if (value === undefined || value === null || isNaN(Number(value))) {
      return defaultValue;
    }
    return Number(value);
  };
  
  const safeFixedDecimal = (value: any, places = 1, defaultValue = '0.0'): string => {
    const num = safeNumber(value);
    try {
      return num.toFixed(places);
    } catch (error) {
      console.error("Error formatting decimal:", error);
      return defaultValue;
    }
  };
  
  const safeArray = (array: any[] | undefined | null): any[] => {
    return Array.isArray(array) ? array : [];
  };
  
  // Make sure we have valid summary data
  const summary = reportData.summary || {
    overallScore: 0,
    responseRate: 0,
    completedResponses: 0,
    pendingResponses: 0,
    topStrengths: [],
    topDevelopmentAreas: []
  };
  
  // Add "DRAFT" watermark for in-progress reports
  if (metadata.assessmentTitle.includes('In Progress')) {
    doc.setFontSize(60);
    doc.setTextColor(220, 220, 220);
    doc.text('DRAFT', 105, 160, { align: 'center', angle: 45 });
    
    // Reset text styles
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
  }
  
  // Neat summary table with safe access to values
  autoTable(doc, {
    startY: 65,
    head: [['Metric', 'Value']],
    body: [
      ['Overall Score', safeFixedDecimal(summary.overallScore)],
      ['Response Rate', `${safeFixedDecimal(summary.responseRate, 0)}%`],
      ['Completed Responses', safeNumber(summary.completedResponses).toString()],
      ['Pending Responses', safeNumber(summary.pendingResponses).toString()]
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
  
  const safeStrengths = safeArray(summary.topStrengths);
  if (safeStrengths.length > 0) {
    safeStrengths.forEach((strength, index) => {
      doc.text(`${index + 1}. ${strength}`, 25, yPos);
      yPos += 6;
    });
  } else {
    doc.text("No strength data available yet", 25, yPos);
    yPos += 6;
  }
  
  yPos += 5;
  
  // Development Areas
  doc.setFontSize(13);
  doc.setTextColor(153, 0, 0); // Dark red
  doc.text('Development Areas', 20, yPos);
  yPos += 8;
  
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0); // Black
  
  const safeAreas = safeArray(summary.topDevelopmentAreas);
  if (safeAreas.length > 0) {
    safeAreas.forEach((area, index) => {
      doc.text(`${index + 1}. ${area}`, 25, yPos);
      yPos += 6;
    });
  } else {
    doc.text("No development area data available yet", 25, yPos);
    yPos += 6;
  }
  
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
  
  // Category scores table with safe value access
  const categoryScores = safeArray(reportData.categoryScores);
  const categoryRows = categoryScores.length > 0 
    ? categoryScores.map(cat => [
        cat.category || 'Unknown Category',
        safeFixedDecimal(cat.selfScore),
        safeFixedDecimal(cat.othersScore),
        safeFixedDecimal(cat.gap)
      ])
    : [['No category data available yet', '-', '-', '-']];
  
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
  
  // Safe handling of question details
  const safeQuestionDetails = safeArray(reportData.questionDetails);
  
  // Initialize currentY here so it's defined for all code paths
  let currentY = 30;
  
  if (safeQuestionDetails.length === 0) {
    // No question details available yet
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text('No detailed question data available yet. This section will be populated as responses are collected.', 20, 40);
    
    currentY = 60;
  } else {
    // Group questions by category
    const questionsByCategory: { [key: string]: QuestionDetail[] } = {};
    safeQuestionDetails.forEach(q => {
      const category = q.category || 'Uncategorized';
      if (!questionsByCategory[category]) {
        questionsByCategory[category] = [];
      }
      questionsByCategory[category].push(q);
    });
    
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
      
      // Question rows for this category - with safe handling for all values
      const questionRows = questions.map(q => [
        q.question || 'Unknown Question',
        q.selfRating !== undefined ? safeFixedDecimal(q.selfRating) : 'N/A',
        safeFixedDecimal(q.averageRating),
        q.selfRating !== undefined ? safeFixedDecimal(q.selfRating - q.averageRating) : 'N/A'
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
  }
  
  // Relationship Breakdown if available
  const safeRelationships = safeArray(reportData.relationshipBreakdown);
  
  if (safeRelationships.length > 0) {
    // Check if we need a new page
    if (currentY > 240) {
      doc.addPage();
      currentY = 20;
    }
    
    doc.setFontSize(14);
    doc.setTextColor(0, 51, 102); // Navy blue
    doc.text('Feedback by Relationship', 20, currentY);
    currentY += 10;
    
    // Safe handling for relationship data
    const relationshipRows = safeRelationships.map(r => [
      r.relationship || 'Unknown',
      safeNumber(r.count).toString(),
      safeFixedDecimal(r.averageScore)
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
  const safeComments = safeArray(reportData.comments);
  
  if (safeComments.length > 0) {
    // Add a new page for comments
    doc.addPage();
    
    doc.setFontSize(14);
    doc.setTextColor(0, 51, 102); // Navy blue
    doc.text('Feedback Comments', 20, 20);
    
    let commentY = 30;
    
    safeComments.forEach((comment, index) => {
      if (!comment) return; // Skip null/empty comments
      
      // Check if we need a new page
      if (commentY > 250) {
        doc.addPage();
        commentY = 20;
      }
      
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0); // Black
      
      try {
        // Split comment into lines to fit the page width
        const textLines = doc.splitTextToSize(comment.toString(), 170);
        doc.text(textLines, 20, commentY);
        
        commentY += (textLines.length * 5) + 10;
      } catch (error) {
        console.error("Error formatting comment:", error);
        doc.text("Error displaying comment", 20, commentY);
        commentY += 15;
      }
      
      // Add a separator except for the last comment
      if (index < safeComments.length - 1) {
        doc.setDrawColor(200, 200, 200); // Light gray
        doc.setLineWidth(0.2);
        doc.line(20, commentY - 5, 190, commentY - 5);
      }
    });
  } else if (metadata.assessmentTitle.includes('In Progress')) {
    // Add a comment placeholder for in-progress reports
    doc.addPage();
    
    doc.setFontSize(14);
    doc.setTextColor(0, 51, 102); // Navy blue
    doc.text('Feedback Comments', 20, 20);
    
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text('No feedback comments are available yet. This section will be populated as responses are collected.', 20, 40);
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