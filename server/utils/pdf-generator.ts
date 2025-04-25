import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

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

export function generateAssessmentReportPDF(
  reportData: AssessmentReportData,
  metadata: AssessmentReportMetadata
): Uint8Array {
  // Initialize PDF
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Set up some colors
  const primaryColor = '#1e3a8a'; // Dark blue
  
  // Add header
  doc.setFillColor(primaryColor);
  doc.rect(0, 0, 210, 25, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('360° Assessment Report', 105, 15, { align: 'center' });
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  
  // Add metadata
  doc.setFontSize(12);
  doc.text(`Assessment: ${metadata.assessmentTitle}`, 20, 35);
  doc.text(`Participant: ${metadata.userName}`, 20, 42);
  doc.text(`Generated: ${metadata.generatedAt.toLocaleString()}`, 20, 49);
  
  // Add report summary
  doc.setFontSize(16);
  doc.text('Report Summary', 20, 60);
  doc.setFontSize(12);
  
  // Summary boxes
  const drawSummaryBox = (title: string, value: string, x: number, y: number, width: number, height: number) => {
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.5);
    doc.rect(x, y, width, height);
    doc.setFontSize(10);
    doc.text(title, x + 5, y + 7);
    doc.setFontSize(14);
    doc.text(value, x + 5, y + 15);
  };
  
  // Draw summary boxes
  drawSummaryBox('Overall Score', reportData.summary.overallScore.toFixed(1) + ' / 5.0', 20, 65, 50, 20);
  drawSummaryBox('Response Rate', reportData.summary.responseRate.toFixed(0) + '%', 80, 65, 50, 20);
  drawSummaryBox('Responses', `${reportData.summary.completedResponses} completed`, 140, 65, 50, 20);
  
  // Top strengths and development areas
  doc.setFontSize(14);
  doc.text('Top Strengths', 20, 95);
  let yPos = 100;
  reportData.summary.topStrengths.forEach((strength, index) => {
    doc.setFontSize(10);
    doc.text(`${index + 1}. ${strength}`, 25, yPos);
    yPos += 7;
  });
  
  doc.setFontSize(14);
  doc.text('Development Areas', 105, 95);
  yPos = 100;
  reportData.summary.topDevelopmentAreas.forEach((area, index) => {
    doc.setFontSize(10);
    doc.text(`${index + 1}. ${area}`, 110, yPos);
    yPos += 7;
  });
  
  // Category scores
  doc.setFontSize(16);
  doc.text('Category Scores', 20, 135);
  
  const categoryScoreData = reportData.categoryScores.map(score => [
    score.category,
    score.selfScore.toFixed(1),
    score.othersScore.toFixed(1),
    score.gap.toFixed(1)
  ]);
  
  autoTable(doc, {
    startY: 140,
    head: [['Category', 'Self Score', 'Others Score', 'Gap']],
    body: categoryScoreData,
    theme: 'striped',
    headStyles: {
      fillColor: primaryColor,
      textColor: 255
    }
  });
  
  // Question details
  doc.addPage();
  doc.setFontSize(16);
  doc.text('Question Details', 20, 20);
  
  // Group questions by category
  const questionsByCategory: { [category: string]: QuestionDetail[] } = {};
  reportData.questionDetails.forEach(question => {
    if (!questionsByCategory[question.category]) {
      questionsByCategory[question.category] = [];
    }
    questionsByCategory[question.category].push(question);
  });
  
  let currentY = 30;
  
  // For each category
  Object.entries(questionsByCategory).forEach(([category, questions]) => {
    // Check if we need a new page
    if (currentY > 250) {
      doc.addPage();
      currentY = 20;
    }
    
    // Category header
    doc.setFontSize(14);
    doc.setTextColor(primaryColor);
    doc.text(category, 20, currentY);
    currentY += 10;
    doc.setTextColor(0, 0, 0);
    
    // Questions in this category
    questions.forEach(question => {
      // Check if we need a new page
      if (currentY > 260) {
        doc.addPage();
        currentY = 20;
      }
      
      doc.setFontSize(10);
      doc.text(`Q: ${question.question}`, 25, currentY);
      currentY += 7;
      
      doc.setFontSize(9);
      const selfRating = question.selfRating !== undefined ? question.selfRating.toFixed(1) : 'N/A';
      doc.text(`Self: ${selfRating} | Others Avg: ${question.averageRating.toFixed(1)}`, 30, currentY);
      currentY += 10;
    });
    
    currentY += 5; // Add some space between categories
  });
  
  // Relationship breakdown if available
  if (reportData.relationshipBreakdown && reportData.relationshipBreakdown.length > 0) {
    // Check if we need a new page
    if (currentY > 200) {
      doc.addPage();
      currentY = 20;
    }
    
    doc.setFontSize(16);
    doc.text('Relationship Breakdown', 20, currentY);
    currentY += 10;
    
    const relationshipData = reportData.relationshipBreakdown.map(rel => [
      rel.relationship,
      rel.count.toString(),
      rel.averageScore.toFixed(1)
    ]);
    
    autoTable(doc, {
      startY: currentY,
      head: [['Relationship', 'Count', 'Average Score']],
      body: relationshipData,
      theme: 'striped',
      headStyles: {
        fillColor: primaryColor,
        textColor: 255
      }
    });
    
    currentY = (doc as any).lastAutoTable.finalY + 10;
  }
  
  // Comments if available
  if (reportData.comments && reportData.comments.length > 0) {
    doc.addPage();
    doc.setFontSize(16);
    doc.text('Feedback Comments', 20, 20);
    
    let commentY = 30;
    reportData.comments.forEach((comment, index) => {
      // Check if we need a new page
      if (commentY > 270) {
        doc.addPage();
        commentY = 20;
      }
      
      doc.setFontSize(10);
      doc.text(`Comment ${index + 1}:`, 20, commentY);
      commentY += 7;
      
      const lines = doc.splitTextToSize(comment, 170);
      doc.setFontSize(9);
      doc.text(lines, 25, commentY);
      commentY += lines.length * 5 + 7; // Add space based on number of lines
    });
  }
  
  // Footer on all pages
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Generated by ${metadata.title} | Page ${i} of ${pageCount}`,
      105,
      285,
      { align: 'center' }
    );
  }
  
  // Return the PDF as a Uint8Array
  return doc.output('arraybuffer');
}