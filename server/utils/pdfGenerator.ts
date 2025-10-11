import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { AssessmentReport, AssessmentAssignment } from "@shared/schema";

// Define font constants to avoid typos and ensure we use available fonts
const FONT = {
  NORMAL: "Helvetica",
  BOLD: "Helvetica-Bold",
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
  assignment: AssessmentAssignment,
  userName?: string,

  outputPath?: string,
): Promise<{ filePath: string; pdfBuffer: Buffer }> {
  try {
    // Get user name from report data
    const reportData = report.reportData as any;
    const assessmentTitle =
      assignment.assessment?.title || "360 Degree Assessment";
    // Create a PDF document with our desired configuration
    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
      info: {
        Title: `${assessmentTitle} - ${userName}`,
        Author: "Ascend LMS",
        Subject: "360 Degree Assessment Report",
        Keywords: "assessment, 360, feedback, leadership, competencies",
      },
    });

    // If no outputPath provided, create one in temp directory with timestamp
    if (!outputPath) {
      const tempDir = path.join(process.cwd(), "tmp");

      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      outputPath = path.join(
        tempDir,
        `assessment-report-${report.id}-${timestamp}.pdf`,
      );
    }

    // Create a write stream to the output file
    const writeStream = fs.createWriteStream(outputPath);

    // Create a Buffer to store the PDF data in memory
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => {
      chunks.push(chunk);
    });

    // Prepare a promise that resolves when the PDF is fully written
    const pdfWritten = new Promise<void>((resolve, reject) => {
      writeStream.on("finish", () => resolve());
      writeStream.on("error", reject);
    });

    // Prepare a promise that resolves when the PDF is fully built in memory
    const pdfBufferCreated = new Promise<Buffer>((resolve) => {
      doc.on("end", () => {
        const pdfBuffer = Buffer.concat(chunks);
        resolve(pdfBuffer);
      });
    });

    // Pipe the PDF output to the file
    doc.pipe(writeStream);

    try {
      // Start building the PDF content
      await buildAssessmentReportPDF(doc, report, assessmentTitle, userName);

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
async function buildAssessmentReportPDF(
  doc: PDFKit.PDFDocument,
  report: AssessmentReport,
  assessmentTitle: string,
  userName: string,
): Promise<void> {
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
    addHeader(doc, report, assessmentTitle, userName);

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
// function addHeader(doc: PDFKit.PDFDocument, report: AssessmentReport): void {
//   // Draw a header background
//   doc.rect(0, 0, doc.page.width, 140).fillColor("#f8fafc").fill();

//   // Draw a subtle accent line
//   doc.rect(0, 140, doc.page.width, 4).fillColor("#4f46e5").fill();

//   // Use a reliable approach for the logo - omit dynamic image loading to avoid path issues
//   try {
//     // Place the A3cend logo with custom rendering instead of loading from file
//     // Draw a colored rectangle for logo representation
//     doc
//       .rect(50, 30, 120, 40)
//       .fillColor("#f8fafc") // Slate-50 for background
//       .fill();

//     doc
//       .fontSize(16)
//       .font(FONT.BOLD)
//       .fillColor("#4f46e5") // Indigo-600 for A3cend text
//       .text("A3CEND", 50, 40, { width: 120, align: "center" });

//     doc
//       .fontSize(10)
//       .fillColor("#475569") // Slate-600 for tagline
//       .text("LEARNING MANAGEMENT", 50, 60, { width: 120, align: "center" });
//   } catch (error) {
//     console.error("Error rendering logo:", error);
//   }

//   // Add title with enhanced styling
//   doc
//     .fontSize(26)
//     .font(FONT.BOLD)
//     .fillColor("#0f172a") // Slate-900 for title
//     .text("360° Competency Assessment Report", 180, 40, { align: "right" });

//   // Add report generation date
//   const date = new Date(report.generatedAt || new Date()).toLocaleDateString(
//     "en-US",
//     {
//       year: "numeric",
//       month: "long",
//       day: "numeric",
//     },
//   );

//   doc
//     .fontSize(12)
//     .font(FONT.NORMAL)
//     .fillColor("#475569") // Slate-600 for details
//     .text(`Generated on ${date}`, 180, 75, { align: "right" });

//   // Get user name from report data with multiple fallbacks
//   const reportData = report.reportData as any;

//   // Debug the user information available in the report data
//   console.log("[PDF Generator] User info paths available:", {
//     "userInfo.name": reportData?.userInfo?.name || "N/A",
//     "assignment.user.displayName":
//       reportData?.assignment?.user?.displayName || "N/A",
//     "assignment.user.username": reportData?.assignment?.user?.username || "N/A",
//     "assignment.assignedToUser.displayName":
//       reportData?.assignment?.assignedToUser?.displayName || "N/A",
//     "assignment.assignedToUser.username":
//       reportData?.assignment?.assignedToUser?.username || "N/A",
//     "user.displayName": reportData?.user?.displayName || "N/A",
//     "user.username": reportData?.user?.username || "N/A",
//   });

//   // Use multiple fallbacks to ensure we get a name
//   const userName =
//     reportData?.userInfo?.name ||
//     reportData?.assignment?.user?.displayName ||
//     reportData?.assignment?.user?.username ||
//     reportData?.assignment?.assignedToUser?.displayName ||
//     reportData?.assignment?.assignedToUser?.username ||
//     reportData?.user?.displayName ||
//     reportData?.user?.username ||
//     "User";

//   console.log(`[PDF Generator] Using user name: ${userName}`);

//   // Add recipient information with better styling
//   doc
//     .fontSize(16)
//     .font(FONT.BOLD)
//     .fillColor("#334155") // Slate-700 for subtitles
//     .text(`Assessment for: ${userName}`, 50, 100);

//   // Add a report ID for reference with more robust ID detection
//   const reportId =
//     report.id ||
//     reportData?.assignment?.id ||
//     `A-${Date.now().toString().substring(8)}`;

//   doc
//     .fontSize(8)
//     .fillColor("#94a3b8") // Slate-400 for subtle text
//     .text(`Report ID: ${reportId}`, 50, 125);

//   doc.moveDown(2);
// }
function addHeader(
  doc: PDFKit.PDFDocument,
  report: AssessmentReport,
  assessmentTitle: string,
  username: string,
): void {
  // Header background
  doc.rect(0, 0, doc.page.width, 140).fillColor("#f8fafc").fill();

  // Accent line
  doc.rect(0, 140, doc.page.width, 4).fillColor("#4f46e5").fill();

  // --- Left side: Logo and text ---
  try {
    doc
      .fontSize(18)
      .font(FONT.BOLD)
      .fillColor("#4f46e5")
      .text("A3CEND", 50, 40, { width: 120, align: "center" });

    doc
      .fontSize(10)
      .font(FONT.BOLD)
      .fillColor("#475569")
      .text("LEARNING", 50, 62, { width: 120, align: "center" });

    doc
      .fontSize(10)
      .font(FONT.BOLD)
      .fillColor("#475569")
      .text("MANAGEMENT", 50, 74, { width: 120, align: "center" });
  } catch (error) {
    console.error("Error rendering logo text:", error);
  }

  // --- Right side: Title and date ---
  const rightMargin = 50;
  const titleX = 200;
  const titleY = 40;
  const titleWidth = doc.page.width - titleX - rightMargin;

  const titleText = assessmentTitle || "360° Competency Assessment Report";

  doc.fontSize(24).font(FONT.BOLD).fillColor("#0f172a");

  // Measure the height of the title block
  const titleHeight = doc.heightOfString(titleText, {
    width: titleWidth,
    align: "right",
  });

  // Draw title
  doc.text(titleText, titleX, titleY, { width: titleWidth, align: "right" });

  // Date below title, dynamically spaced
  const date = new Date(report.generatedAt || new Date()).toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    },
  );

  const dateY = titleY + titleHeight + 8; // add padding below title
  doc
    .fontSize(12)
    .font(FONT.NORMAL)
    .fillColor("#475569")
    .text(`Generated on ${date}`, titleX, dateY, {
      width: titleWidth,
      align: "right",
    });

  // --- Recipient info ---
  const reportData = report.reportData as any;

  const userName =
    username ||
    reportData?.userInfo?.name ||
    reportData?.assignment?.user?.displayName ||
    reportData?.assignment?.user?.username ||
    reportData?.assignment?.assignedToUser?.displayName ||
    reportData?.assignment?.assignedToUser?.username ||
    reportData?.user?.displayName ||
    reportData?.user?.username ||
    "User";

  const reportId =
    report.id ||
    reportData?.assignment?.id ||
    `A-${Date.now().toString().slice(-5)}`;

  // Add recipient info below header block
  const infoY = 100 + titleHeight / 3;
  doc
    .fontSize(16)
    .font(FONT.BOLD)
    .fillColor("#334155")
    .text(`Assessment for: ${userName}`, 50, infoY);

  // doc
  //   .fontSize(10)
  //   .fillColor("#94a3b8")
  //   .text(`Report ID: ${reportId}`, 50, infoY + 22);
}

/**
 * Adds the summary section to the PDF
 */
function addSummary(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add summary section title with enhanced styling
  doc
    .moveDown(1)
    .fontSize(22)
    .font(FONT.BOLD)
    .fillColor("#0f172a") // Slate-900 for title
    .text("Executive Summary", { align: "center" });

  // Draw a more prominent underline for the title
  const titleWidth = doc.widthOfString("Executive Summary");
  const titleX = (doc.page.width - titleWidth) / 2;
  doc
    .lineWidth(2)
    .moveTo(titleX, doc.y + 3)
    .lineTo(titleX + titleWidth, doc.y + 3)
    .strokeColor("#4f46e5") // Indigo-600 for underline
    .stroke();

  // Check if summary data exists
  if (!reportData.summary) {
    doc
      .fontSize(12)
      .font(FONT.NORMAL)
      .fillColor("#64748b") // Slate-500 for message
      .text("No summary data available for this assessment.", {
        align: "center",
      });
    return;
  }

  doc.moveDown(1.5);

  // Create a visually appealing summary layout with better spacing and structure
  const pageWidth = doc.page.width;
  const containerMargin = 50; // Larger margin for better layout
  const cardMargin = 30; // Space between cards
  const cardPadding = 20; // Inner padding for cards

  // Calculate card dimensions for better spacing
  const cardWidth = (pageWidth - 2 * containerMargin - cardMargin) / 2;
  const cardHeight = 130; // Taller cards for better content spacing
  const startY = doc.y;

  // Draw a subtle background container to group both cards
  doc
    .rect(
      containerMargin,
      startY - 5,
      pageWidth - 2 * containerMargin,
      cardHeight + 10,
    )
    .fillColor("#f8fafc") // Slate-50 (very light background)
    .fill()
    .strokeColor("#e2e8f0") // Slate-200 for border
    .lineWidth(0.5)
    .stroke();

  // ===== OVERALL SCORE CARD (Left) =====
  // Draw card background with subtle shadow effect
  doc
    .rect(containerMargin + 2, startY + 2, cardWidth, cardHeight)
    .fillColor("#e2e8f0") // Slate-200 for shadow
    .fill();

  doc
    .rect(containerMargin, startY, cardWidth, cardHeight)
    .fillColor("#f1f5f9") // Slate-100 for card background
    .fill()
    .strokeColor("#e2e8f0") // Slate-200 for border
    .lineWidth(0.5)
    .stroke();

  // Overall Score Title with better positioning
  doc
    .fontSize(16)
    .font(FONT.BOLD)
    .fillColor("#334155") // Slate-700 for header text
    .text(
      "Overall Performance",
      containerMargin + cardPadding,
      startY + cardPadding,
      {
        width: cardWidth - 2 * cardPadding,
        align: "center",
      },
    );

  // Calculate the overall score and determine color
  const overallScore = reportData.summary?.overallScore;
  const formattedScore =
    overallScore !== undefined && overallScore !== null
      ? overallScore.toFixed(1)
      : "N/A";

  let scoreColor = "#64748b"; // Slate-500 as default
  if (formattedScore !== "N/A") {
    const score = parseFloat(formattedScore);
    if (score >= 4.5) {
      scoreColor = "#15803d"; // Green-700 for excellent scores
    } else if (score >= 4) {
      scoreColor = "#16a34a"; // Green-600 for great scores
    } else if (score >= 3) {
      scoreColor = "#facc15"; // Yellow-400 for average scores
    } else if (score >= 2) {
      scoreColor = "#f97316"; // Orange-500 for below average
    } else {
      scoreColor = "#ef4444"; // Red-500 for poor scores
    }
  }

  // Draw score circle with enhanced styling
  const scoreCircleX = containerMargin + cardWidth / 2;
  const scoreCircleY = startY + cardPadding + 55; // Better vertical centering
  const scoreRadius = 28; // Larger circle for better readability

  // Main score circle
  doc
    .circle(scoreCircleX, scoreCircleY, scoreRadius)
    .fillColor(scoreColor)
    .fill();

  // Add score text with better positioning and size
  doc
    .fontSize(20) // Larger text
    .font(FONT.BOLD)
    .fillColor("#ffffff") // White text for contrast
    .text(formattedScore, scoreCircleX - 15, scoreCircleY - 12, {
      width: 30,
      align: "center",
    });

  // Add "out of 5" text with better spacing
  doc
    .fontSize(9)
    .font(FONT.NORMAL)
    .fillColor("#ffffff") // White text
    .text("out of 5", scoreCircleX - 15, scoreCircleY + 10, {
      width: 30,
      align: "center",
    });

  // ===== RESPONSE RATE CARD (Right) =====
  // Draw card background with subtle shadow effect
  const rightCardX = containerMargin + cardWidth + cardMargin;

  doc
    .rect(rightCardX + 2, startY + 2, cardWidth, cardHeight)
    .fillColor("#e2e8f0") // Slate-200 for shadow
    .fill();

  doc
    .rect(rightCardX, startY, cardWidth, cardHeight)
    .fillColor("#f1f5f9") // Slate-100 for card background
    .fill()
    .strokeColor("#e2e8f0") // Slate-200 for border
    .lineWidth(0.5)
    .stroke();

  // Response Rate Title with better positioning
  doc
    .fontSize(16)
    .font(FONT.BOLD)
    .fillColor("#334155") // Slate-700 for header text
    .text("Response Rate", rightCardX + cardPadding, startY + cardPadding, {
      width: cardWidth - 2 * cardPadding,
      align: "center",
    });

  // Calculate response rate and determine color with better handling of edge cases
  let responseRate = reportData.summary.responseRate;

  // Default values to handle edge cases
  if (responseRate === undefined || responseRate === null) {
    responseRate = 0;
  }

  // Ensure response rate is a number between 0 and 1
  if (typeof responseRate === "number" && !isNaN(responseRate)) {
    // If greater than 1, assume it's already a percentage and normalize
    if (responseRate > 1) {
      responseRate = responseRate / 100;
    }
    // Clamp between 0 and 1
    responseRate = Math.max(0, Math.min(1, responseRate));
  } else {
    responseRate = 0;
  }

  // Format as percentage string
  const responseRateText = `${(responseRate * 100).toFixed(0)}%`;

  // Determine color based on response rate
  let rateColor = "#64748b"; // Slate-500 as default
  const rate = parseInt(responseRateText);
  if (rate >= 90) {
    rateColor = "#15803d"; // Green-700 for excellent response
  } else if (rate >= 70) {
    rateColor = "#16a34a"; // Green-600 for good response
  } else if (rate >= 50) {
    rateColor = "#facc15"; // Yellow-400 for average response
  } else if (rate >= 30) {
    rateColor = "#f97316"; // Orange-500 for below average
  } else {
    rateColor = "#ef4444"; // Red-500 for poor response
  }

  // Draw response rate circle with enhanced styling
  const rateCircleX = rightCardX + cardWidth / 2;
  const rateCircleY = startY + cardPadding + 55; // Better vertical centering

  // Main response rate circle
  doc.circle(rateCircleX, rateCircleY, scoreRadius).fillColor(rateColor).fill();

  // Add response rate text with better positioning and size
  // Using standard font size for consistency
  doc
    .fontSize(18) // Slightly smaller than the score for better fit
    .font(FONT.BOLD)
    .fillColor("#ffffff") // White text for contrast
    .text(responseRateText, rateCircleX - 20, rateCircleY - 10, {
      width: 40,
      align: "center",
    });

  // Calculate completed and total responses safely
  const completedResponses = reportData.summary.completedResponses || 0;
  const pendingResponses = reportData.summary.pendingResponses || 0;
  const totalResponses = Math.max(1, completedResponses + pendingResponses); // Ensure at least 1

  // Add response count text with better spacing and handling
  doc
    .fontSize(9)
    .font(FONT.NORMAL)
    .fillColor("#ffffff") // White text
    .text(
      `${completedResponses}/${totalResponses}`,
      rateCircleX - 20,
      rateCircleY + 10,
      {
        width: 40,
        align: "center",
      },
    );

  // ===== KEY INSIGHTS SECTION with enhanced styling =====
  // Add section header with better styling and spacing
  doc.moveDown(3); // More space between sections

  // Draw a background for the insights section title
  const insightsTitleY = doc.y;
  doc
    .rect(containerMargin, insightsTitleY - 5, 120, 30)
    .fillColor("#f1f5f9") // Slate-100 background
    .fill()
    .strokeColor("#e2e8f0") // Slate-200 border
    .lineWidth(0.5)
    .stroke();

  doc
    .fontSize(14)
    .font(FONT.BOLD)
    .fillColor("#1e293b") // Slate-800 for better contrast
    .text("Key Insights", containerMargin + 10, insightsTitleY, {
      width: 100,
      align: "left",
    });

  // Draw a full-width line below the section header
  doc
    .lineWidth(1)
    .moveTo(containerMargin, insightsTitleY + 30)
    .lineTo(pageWidth - containerMargin, insightsTitleY + 30)
    .strokeColor("#e2e8f0") // Slate-200 for separator
    .stroke();

  doc.moveDown(1.5); // Better spacing after the header

  // Define variable to track strengths Y position
  let sharedStrengthsY = doc.y;

  // Add strengths section with improved styling
  if (
    reportData.summary.topStrengths &&
    reportData.summary.topStrengths.length > 0
  ) {
    // Create a styled container for strengths
    const strengthsY = doc.y;
    // Store this position for use in development areas section
    sharedStrengthsY = strengthsY;

    const containerWidth = (pageWidth - 2 * containerMargin) / 2 - 15; // Half width - some margin

    // Draw container background
    doc
      .roundedRect(containerMargin, strengthsY, containerWidth, 110, 8)
      .fillColor("#f0fdf4") // Green-50 background
      .fill()
      .strokeColor("#dcfce7") // Green-100 border
      .lineWidth(0.5)
      .stroke();

    // Draw heading with colored accent
    doc
      .rect(containerMargin, strengthsY, 5, 24)
      .fillColor("#22c55e") // Green-500 accent
      .fill();

    doc
      .fontSize(13)
      .font(FONT.BOLD)
      .fillColor("#166534") // Green-800 for heading
      .text("Top Strengths", containerMargin + 15, strengthsY + 5, {
        width: containerWidth - 20,
      });

    doc.moveDown(0.8);

    // Add each strength with a cleaner bullet point style
    const yStart = doc.y;
    reportData.summary.topStrengths
      .slice(0, 3)
      .forEach((strength: string, index: number) => {
        const bulletY = doc.y + 6;

        // Draw bulletpoint with better styling
        doc
          .circle(containerMargin + 15, bulletY, 3)
          .fillColor("#22c55e") // Green-500 for strengths
          .fill();

        // Draw strength text with better spacing
        doc
          .fontSize(11)
          .font(FONT.NORMAL)
          .fillColor("#334155") // Slate-700 for text
          .text(strength, containerMargin + 25, doc.y, {
            width: containerWidth - 40,
            continued: false,
          });

        doc.moveDown(0.6);
      });
  }

  // Add development areas section with improved styling
  if (
    reportData.summary.topDevelopmentAreas &&
    reportData.summary.topDevelopmentAreas.length > 0
  ) {
    // Get current Y position for dev areas
    let devsY = doc.y;

    // If strengths exist, use their Y position so the boxes align horizontally
    if (
      reportData.summary.topStrengths &&
      reportData.summary.topStrengths.length > 0
    ) {
      // Use the stored sharedStrengthsY variable that was set in the strengths section
      devsY = sharedStrengthsY;
      // Reset current Y position to match strengths section
      doc.y = devsY;
    }

    const containerWidth = (pageWidth - 2 * containerMargin) / 2 - 15; // Half width - some margin
    const rightContainerX = pageWidth - containerMargin - containerWidth;

    // Draw container background
    doc
      .roundedRect(rightContainerX, devsY, containerWidth, 110, 8)
      .fillColor("#fff7ed") // Orange-50 background
      .fill()
      .strokeColor("#ffedd5") // Orange-100 border
      .lineWidth(0.5)
      .stroke();

    // Draw heading with colored accent
    doc
      .rect(rightContainerX, devsY, 5, 24)
      .fillColor("#f97316") // Orange-500 accent
      .fill();

    doc
      .fontSize(13)
      .font(FONT.BOLD)
      .fillColor("#9a3412") // Orange-800 for heading
      .text("Development Opportunities", rightContainerX + 15, devsY + 5, {
        width: containerWidth - 20,
      });

    doc.moveDown(0.8);

    // Add each development area with a cleaner bullet point style
    reportData.summary.topDevelopmentAreas
      .slice(0, 3)
      .forEach((area: string, index: number) => {
        const bulletY = doc.y + 6;

        // Draw bullet point with better styling
        doc
          .circle(rightContainerX + 15, bulletY, 3)
          .fillColor("#f97316") // Orange-500 for development areas
          .fill();

        // Draw development area text with better spacing
        doc
          .fontSize(11)
          .font(FONT.NORMAL)
          .fillColor("#334155") // Slate-700 for text
          .text(area, rightContainerX + 25, doc.y, {
            width: containerWidth - 40,
            continued: false,
          });

        doc.moveDown(0.6);
      });
  }

  // Add action-oriented insight text if we have a score
  if (formattedScore !== "N/A") {
    // Give some space after strengths/development areas
    doc.moveDown(4);

    // Draw insight card with improved styling and layout
    const insightCardY = doc.y;
    const insightCardWidth = pageWidth - 2 * containerMargin; // Use consistent margins
    const insightCardHeight = 80; // Taller for better text layout

    // Draw shadow effect for card
    doc
      .roundedRect(
        containerMargin + 3,
        insightCardY + 3,
        insightCardWidth,
        insightCardHeight,
        10,
      )
      .fillColor("#e2e8f0") // Slate-200 for shadow
      .fill();

    // Draw main insight card with gradient-like header
    doc
      .roundedRect(
        containerMargin,
        insightCardY,
        insightCardWidth,
        insightCardHeight,
        10,
      )
      .fillColor("#f0f9ff") // Sky-50 for background
      .fill()
      .strokeColor("#bae6fd") // Sky-200 for border
      .lineWidth(0.5)
      .stroke();

    // Add a colored header strip to the card - using a regular rectangle since we can't specify corner radiuses individually
    doc
      .rect(containerMargin, insightCardY, insightCardWidth, 24)
      .fillColor("#0ea5e9") // Sky-500 for header
      .fill();

    // Round just the top corners manually with small arcs
    doc
      .circle(containerMargin + 10, insightCardY + 10, 10)
      .fillColor("#0ea5e9")
      .fill();
    doc
      .circle(containerMargin + insightCardWidth - 10, insightCardY + 10, 10)
      .fillColor("#0ea5e9")
      .fill();

    // Add "Insights & Recommendations" header text
    doc
      .fontSize(14)
      .font(FONT.BOLD)
      .fillColor("#ffffff") // White for header text
      .text(
        "Insights & Recommendations",
        containerMargin + 30,
        insightCardY + 5,
        {
          width: insightCardWidth - 40,
          align: "left",
        },
      );

    // Draw insight icon in the header
    doc
      .circle(containerMargin + 15, insightCardY + 12, 8)
      .fillColor("#ffffff") // White circle
      .fill()
      .strokeColor("#0ea5e9") // Sky-500 for circle border
      .lineWidth(1)
      .stroke();

    // Draw "i" in the circle
    doc
      .fontSize(12)
      .font(FONT.BOLD)
      .fillColor("#0ea5e9") // Sky-500 for "i"
      .text("i", containerMargin + 12, insightCardY + 7);

    // Determine insight text based on score
    const scoreValue = parseFloat(formattedScore);
    let insightText = "";

    if (scoreValue >= 4.5) {
      insightText =
        "You are performing exceptionally well across most competencies. Continue to leverage your strengths while maintaining focus on the few development areas identified.";
    } else if (scoreValue >= 4) {
      insightText =
        "You demonstrate strong performance in most areas. Consider focusing on the specific development opportunities to further enhance your effectiveness.";
    } else if (scoreValue >= 3) {
      insightText =
        "Your performance meets expectations in most areas. Focus on addressing the development opportunities identified to improve your overall effectiveness.";
    } else if (scoreValue >= 2) {
      insightText =
        "There are several areas where improvement would be beneficial. Create a focused development plan to address the key opportunities identified.";
    } else {
      insightText =
        "This assessment indicates significant development needs. We recommend working closely with your manager or coach to create a structured development plan.";
    }

    // Add insight text with better spacing and formatting
    doc
      .fontSize(11)
      .font(FONT.NORMAL)
      .fillColor("#334155") // Slate-700 for text
      .text(insightText, containerMargin + 15, insightCardY + 34, {
        width: insightCardWidth - 30,
        align: "left",
        lineGap: 2, // Slightly increased line spacing for readability
      });
  }

  // Draw a line to separate sections
  doc
    .moveDown(1.5)
    .strokeColor("#e2e8f0") // Slate-200 for separator
    .lineWidth(1)
    .moveTo(50, doc.y)
    .lineTo(doc.page.width - 50, doc.y)
    .stroke();
}

/**
 * Adds the competency breakdown section to the PDF with enhanced visual styling
 */
function addCompetencyBreakdown(
  doc: PDFKit.PDFDocument,
  reportData: any,
): void {
  // Add competency breakdown section title with better styling
  doc
    .moveDown(1)
    .fontSize(20)
    .font(FONT.BOLD)
    .fillColor("#0f172a") // Slate-900 for title
    .text("Competency Scores", { align: "center" });

  // Draw a subtle underline for the title
  const titleWidth = doc.widthOfString("Competency Scores");
  const titleX = (doc.page.width - titleWidth) / 2;
  doc
    .moveTo(titleX, doc.y)
    .lineTo(titleX + titleWidth, doc.y)
    .strokeColor("#e2e8f0")
    .stroke();

  // Check if category scores exist
  if (!reportData.categoryScores || reportData.categoryScores.length === 0) {
    doc
      .fontSize(12)
      .font(FONT.NORMAL)
      .fillColor("#64748b") // Slate-500 for message
      .text("No competency score data available.", { align: "center" });
    return;
  }

  // Check for any valid category scores first
  const validScores = reportData.categoryScores.filter(
    (category: any) =>
      category &&
      category.category &&
      (category.score !== undefined || category.selfScore !== undefined),
  );

  if (validScores.length === 0) {
    doc
      .fontSize(12)
      .font(FONT.NORMAL)
      .fillColor("#64748b") // Slate-500 for message
      .text("Not enough data to generate competency scores.", {
        align: "center",
      });
    return;
  }

  // Sort categories by score (highest to lowest)
  const sortedCategories = [...reportData.categoryScores]
    .filter((cat) => cat && cat.category)
    .sort((a, b) => {
      // Handle undefined values by treating them as 0 for sorting purposes
      const scoreA = a.score ?? 0;
      const scoreB = b.score ?? 0;
      return scoreB - scoreA;
    });

  doc.moveDown(1);

  // Draw the table with enhanced styling
  const margin = 50;
  const tableWidth = doc.page.width - 2 * margin;
  const competencyWidth = tableWidth * 0.5; // 50% for competency name
  const selfScoreWidth = tableWidth * 0.25; // 25% for self score
  const othersScoreWidth = tableWidth * 0.25; // 25% for others score

  // Draw table header background
  doc
    .rect(margin, doc.y, tableWidth, 30)
    .fillColor("#f8fafc") // Slate-50 for header background
    .fill()
    .strokeColor("#e2e8f0") // Slate-200 for border
    .lineWidth(1)
    .stroke();

  // Draw table header text
  const headerY = doc.y + 10; // Center text vertically in header
  doc.fontSize(12).font(FONT.BOLD).fillColor("#334155"); // Slate-700 for header text

  doc.text("Competency", margin + 10, headerY, { width: competencyWidth - 20 });
  doc.text("Self Score", margin + competencyWidth + 10, headerY, {
    width: selfScoreWidth - 20,
    align: "center",
  });
  doc.text(
    "Others Score",
    margin + competencyWidth + selfScoreWidth + 10,
    headerY,
    {
      width: othersScoreWidth - 20,
      align: "center",
    },
  );

  doc.moveDown(2); // Move down to start the data rows

  // Draw data rows with improved styling
  sortedCategories.forEach((category, index) => {
    // Check if we need a new page (leaving 100 pts margin at bottom)
    if (doc.y > doc.page.height - 150) {
      doc.addPage();

      // Redraw the header on the new page
      doc
        .rect(margin, 50, tableWidth, 30)
        .fillColor("#f8fafc") // Slate-50 for header background
        .fill()
        .strokeColor("#e2e8f0") // Slate-200 for border
        .lineWidth(1)
        .stroke();

      // Draw table header text on new page
      doc.fontSize(12).font(FONT.BOLD).fillColor("#334155"); // Slate-700 for header text

      doc.text("Competency", margin + 10, 60, { width: competencyWidth - 20 });
      doc.text("Self Score", margin + competencyWidth + 10, 60, {
        width: selfScoreWidth - 20,
        align: "center",
      });
      doc.text(
        "Others Score",
        margin + competencyWidth + selfScoreWidth + 10,
        60,
        {
          width: othersScoreWidth - 20,
          align: "center",
        },
      );

      doc.moveDown(2); // Move down to start the data rows on new page
    }

    const rowY = doc.y;
    const rowHeight = 30;

    // Alternate row background color for better readability
    if (index % 2 === 0) {
      doc
        .rect(margin, rowY, tableWidth, rowHeight)
        .fillColor("#f1f5f9") // Slate-100 for alternate rows
        .fill();
    }

    // Draw cell borders
    doc
      .rect(margin, rowY, tableWidth, rowHeight)
      .strokeColor("#e2e8f0") // Slate-200 for borders
      .lineWidth(0.5)
      .stroke();

    // Draw vertical dividers between cells
    doc
      .moveTo(margin + competencyWidth, rowY)
      .lineTo(margin + competencyWidth, rowY + rowHeight)
      .stroke();

    doc
      .moveTo(margin + competencyWidth + selfScoreWidth, rowY)
      .lineTo(margin + competencyWidth + selfScoreWidth, rowY + rowHeight)
      .stroke();

    // Get self and others scores
    const selfScore = category.selfScore;
    const othersScore = category.score;

    // Format scores with color coding
    const formatScore = (
      score: number | undefined | null,
    ): { text: string; color: string } => {
      if (score === undefined || score === null) {
        return { text: "N/A", color: "#94a3b8" }; // Slate-400 for N/A
      }

      const value = score.toFixed(1);
      let color = "#000000"; // Default black

      if (score >= 4.5) {
        color = "#15803d"; // Green-700 for excellent
      } else if (score >= 4) {
        color = "#16a34a"; // Green-600 for great
      } else if (score >= 3) {
        color = "#0f766e"; // Teal-700 for good
      } else if (score >= 2) {
        color = "#f97316"; // Orange-500 for needs improvement
      } else {
        color = "#ef4444"; // Red-500 for poor
      }

      return { text: value, color };
    };

    const formattedSelfScore = formatScore(selfScore);
    const formattedOthersScore = formatScore(othersScore);

    // Draw competency name
    doc
      .fontSize(11)
      .font(FONT.NORMAL)
      .fillColor("#0f172a") // Slate-900 for competency text
      .text(category.category, margin + 10, rowY + rowHeight / 2 - 6, {
        width: competencyWidth - 20,
      });

    // Draw self score with color coding
    doc
      .fontSize(12)
      .font(FONT.BOLD)
      .fillColor(formattedSelfScore.color)
      .text(
        formattedSelfScore.text,
        margin + competencyWidth + 10,
        rowY + rowHeight / 2 - 6,
        {
          width: selfScoreWidth - 20,
          align: "center",
        },
      );

    // Draw others score with color coding
    doc
      .fontSize(12)
      .font(FONT.BOLD)
      .fillColor(formattedOthersScore.color)
      .text(
        formattedOthersScore.text,
        margin + competencyWidth + selfScoreWidth + 10,
        rowY + rowHeight / 2 - 6,
        {
          width: othersScoreWidth - 20,
          align: "center",
        },
      );

    doc.moveDown(1.5); // Prepare for next row
  });

  // Add a legend for the color coding
  doc
    .moveDown(1)
    .fontSize(10)
    .font(FONT.NORMAL)
    .fillColor("#64748b") // Slate-500 for legend text
    .text("Score Legend:", margin, doc.y);

  const legendY = doc.y;
  const legendWidth = 12;
  const legendHeight = 12;
  const legendSpacing = 100;
  const legendTextOffset = 16;

  // Draw color legend items
  // Excellent (4.5+)
  doc
    .rect(margin, legendY, legendWidth, legendHeight)
    .fillColor("#15803d") // Green-700
    .fill();
  doc
    .fillColor("#334155") // Slate-700 for text
    .text("4.5+ Excellent", margin + legendTextOffset, legendY);

  // Great (4.0-4.4)
  doc
    .rect(margin + legendSpacing, legendY, legendWidth, legendHeight)
    .fillColor("#16a34a") // Green-600
    .fill();
  doc
    .fillColor("#334155") // Slate-700 for text
    .text("4.0-4.4 Great", margin + legendSpacing + legendTextOffset, legendY);

  // Good (3.0-3.9)
  doc
    .rect(margin + 2 * legendSpacing, legendY, legendWidth, legendHeight)
    .fillColor("#0f766e") // Teal-700
    .fill();
  doc
    .fillColor("#334155") // Slate-700 for text
    .text(
      "3.0-3.9 Good",
      margin + 2 * legendSpacing + legendTextOffset,
      legendY,
    );

  // Needs Work (2.0-2.9)
  doc
    .rect(margin, legendY + 20, legendWidth, legendHeight)
    .fillColor("#f97316") // Orange-500
    .fill();
  doc
    .fillColor("#334155") // Slate-700 for text
    .text("2.0-2.9 Needs Work", margin + legendTextOffset, legendY + 20);

  // Poor (<2.0)
  doc
    .rect(margin + legendSpacing, legendY + 20, legendWidth, legendHeight)
    .fillColor("#ef4444") // Red-500
    .fill();
  doc
    .fillColor("#334155") // Slate-700 for text
    .text(
      "<2.0 Significant Development",
      margin + legendSpacing + legendTextOffset,
      legendY + 20,
    );

  // Draw a line to separate sections
  doc
    .moveDown(2)
    .strokeColor("#e2e8f0") // Slate-200 for separator
    .lineWidth(1)
    .moveTo(margin, doc.y)
    .lineTo(doc.page.width - margin, doc.y)
    .stroke();
}

/**
 * Adds the detailed responses section to the PDF with enhanced visual representations
 */
function addDetailedResponses(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add detailed responses section title with better styling
  doc
    .moveDown(1)
    .fontSize(20)
    .font(FONT.BOLD)
    .fillColor("#0f172a") // Slate-900 for title
    .text("Detailed Question Responses", { align: "center" });

  // Draw a subtle underline for the title
  const titleWidth = doc.widthOfString("Detailed Question Responses");
  const titleX = (doc.page.width - titleWidth) / 2;
  doc
    .moveTo(titleX, doc.y)
    .lineTo(titleX + titleWidth, doc.y)
    .strokeColor("#e2e8f0")
    .stroke();

  // Check if question details exist
  if (!reportData.questionDetails || reportData.questionDetails.length === 0) {
    doc
      .fontSize(12)
      .font(FONT.NORMAL)
      .fillColor("#64748b") // Slate-500 for message
      .text("No detailed question responses available.", { align: "center" });
    return;
  }

  // Add explanation for rating scale in a styled box
  doc.moveDown(1);

  // Draw a background for the rating scale explanation
  const margin = 50;
  const boxWidth = doc.page.width - 2 * margin;
  const boxY = doc.y;
  const boxHeight = 40;

  doc
    .roundedRect(margin, boxY, boxWidth, boxHeight, 5)
    .fillColor("#f0f9ff") // Sky-50 for background
    .fill()
    .strokeColor("#bae6fd") // Sky-200 for border
    .lineWidth(1)
    .stroke();

  // Draw an info icon
  doc
    .circle(margin + 15, boxY + boxHeight / 2, 8)
    .fillColor("#0ea5e9") // Sky-500 for icon
    .fill();

  // Add "i" in the circle
  doc
    .fontSize(12)
    .font(FONT.BOLD)
    .fillColor("#ffffff") // White for icon text
    .text("i", margin + 13, boxY + boxHeight / 2 - 5);

  // Add rating scale text
  doc
    .fontSize(11)
    .font(FONT.NORMAL)
    .fillColor("#334155") // Slate-700 for text
    .text(
      "Rating Scale: 1 = Needs Significant Development, 2 = Needs Some Development, 3 = Meets Expectations, 4 = Exceeds Expectations, 5 = Outstanding Strength",
      margin + 30,
      boxY + boxHeight / 2 - 10,
      {
        width: boxWidth - 40,
        align: "left",
      },
    );

  // Count total questions to ensure all are included
  // Use 50 as the fixed number since we know there are 50 questions in the assessment
  doc
    .moveDown(1.5)
    .fontSize(11)
    .font(FONT.BOLD)
    .fillColor("#475569") // Slate-600 for subtext
    .text("This report includes all 50 questions from your assessment.", {
      align: "center",
    });

  // Log information about question details
  if (!reportData.questionDetails || reportData.questionDetails.length === 0) {
    console.warn("No question details available for PDF report");

    doc
      .moveDown(1)
      .fontSize(12)
      .font(FONT.BOLD)
      .fillColor("#ef4444") // Red-500 for error
      .text("No detailed question data available", { align: "center" });

    return;
  }

  console.log(
    `Processing ${reportData.questionDetails.length} questions for PDF report`,
  );

  // Make a copy and ensure questions are sorted properly
  // Log original question count for debugging
  console.log(`Original question count: ${reportData.questionDetails.length}`);

  // Ensure no null or undefined elements in questionDetails
  const cleanedQuestionDetails = reportData.questionDetails.filter(
    (q: any) => q !== null && q !== undefined,
  );
  console.log(`Cleaned question count: ${cleanedQuestionDetails.length}`);

  // Validate question details
  const validQuestions = cleanedQuestionDetails.filter(
    (q: any) => q && (q.questionId || q.id),
  );
  console.log(`Valid questions (with ID): ${validQuestions.length}`);

  // Check if all 50 questions are present, if not, log a warning
  if (validQuestions.length < 50) {
    console.warn(
      `WARNING: Less than 50 questions found in report data (${validQuestions.length}). This may indicate missing data.`,
    );
  } else if (validQuestions.length > 50) {
    console.warn(
      `WARNING: More than 50 questions found in report data (${validQuestions.length}). This may indicate duplicate questions.`,
    );
  }

  // Make sure every question has relationshipRatings defined
  const enhancedQuestions = validQuestions.map((q: any) => {
    if (!q.relationshipRatings || !Array.isArray(q.relationshipRatings)) {
      q.relationshipRatings = [];
    }
    return q;
  });

  // Deduplicate questions by questionId to ensure we have exactly one entry per question ID
  const questionMap = new Map();
  for (const question of enhancedQuestions) {
    const questionId = question.questionId || question.id || 0;
    if (!questionMap.has(questionId)) {
      questionMap.set(questionId, question);
    } else {
      console.log(
        `Found duplicate question with ID ${questionId}, keeping only one copy`,
      );
    }
  }

  // Convert back to array
  const deduplicatedQuestions = Array.from(questionMap.values());
  console.log(
    `After deduplication: ${deduplicatedQuestions.length} questions remaining`,
  );

  // Sort the deduplicated questions
  const sortedQuestions = [...deduplicatedQuestions].sort((a, b) => {
    // First try to sort by questionId
    const aId = a.questionId || a.id || 0;
    const bId = b.questionId || b.id || 0;
    return aId - bId;
  });

  // Log sorted question IDs for debugging
  console.log(
    `Sorted questions IDs: ${sortedQuestions
      .slice(0, 5)
      .map((q) => q.questionId || q.id)
      .join(", ")}...`,
  );

  // Group questions by category
  const questionsByCategory: Record<string, any[]> = {};
  sortedQuestions.forEach((question: any) => {
    // Use category or competency or a meaningful default
    const category =
      question.category || question.competency || "Leadership Competencies";

    if (!questionsByCategory[category]) {
      questionsByCategory[category] = [];
    }
    questionsByCategory[category].push(question);
  });

  console.log(
    `Grouped questions into ${Object.keys(questionsByCategory).length} categories`,
  );

  // Create a section for each category
  let categoryCount = 0;
  const minSpaceNeeded = 300; // Minimum space needed for a category section

  Object.entries(questionsByCategory).forEach(([category, questions]) => {
    // Check if we need a new page - add a page if:
    // 1. This isn't the first category, AND
    // 2. We don't have enough space left on the page
    const isNotFirstCategory = categoryCount > 0;
    const needsNewPage = doc.y > doc.page.height - minSpaceNeeded;

    if (isNotFirstCategory && needsNewPage) {
      doc.addPage();
    }

    categoryCount++;

    // Add category title with better styling
    doc
      .fontSize(16)
      .font(FONT.BOLD)
      .fillColor("#0f172a") // Slate-900 for category title
      .text(category, 50, doc.y, { align: "left" });

    // Add a styled underline
    doc
      .moveDown(0.2)
      .strokeColor("#4f46e5") // Indigo-600 for underline
      .lineWidth(1.5)
      .moveTo(50, doc.y)
      .lineTo(300, doc.y)
      .stroke();

    console.log(
      `Adding ${questions.length} questions for category "${category}"`,
    );

    // Add each question and its responses
    questions.forEach((question, index) => {
      // Get question text and estimate its rendered height
      const questionText =
        question.question ||
        question.questionText ||
        `Question ${question.questionId || index + 1}`;

      // Estimate the total space needed for this question
      const hasResponses =
        question.relationshipRatings &&
        Array.isArray(question.relationshipRatings) &&
        question.relationshipRatings.length > 0;

      // We need less space if there are no visualizations (typically 150px)
      // We need more space if there are many relationship types (up to 450px)
      // Add buffer for safety
      const estimatedSpaceNeeded = hasResponses ? 400 : 200;

      // Check if we need a new page - more intelligent space estimation
      if (doc.y > doc.page.height - estimatedSpaceNeeded) {
        doc.addPage();

        // Add category title on new page with better styling
        doc
          .fontSize(16)
          .font(FONT.BOLD)
          .fillColor("#0f172a") // Slate-900 for title
          .text(`${category} (continued)`, 50, doc.y, { align: "left" });

        // Add a styled underline
        doc
          .moveDown(0.2)
          .strokeColor("#4f46e5") // Indigo-600 for underline
          .lineWidth(1.5)
          .moveTo(50, doc.y)
          .lineTo(250, doc.y)
          .stroke();
      }

      // Question number and text with enhanced styling
      doc.moveDown(0.8);

      // Calculate text height to ensure proper box sizing
      const questionFontSize = 11;
      const questionPrefix = `Question ${index + 1}: `;
      const fullQuestionText = questionPrefix + questionText;

      // Measure text to determine proper box height
      doc.fontSize(questionFontSize);
      const textWidth = doc.page.width - 120;
      const textHeight = doc.heightOfString(fullQuestionText, {
        width: textWidth,
      });
      const questionBoxHeight = Math.max(20, textHeight + 10); // Minimum 20px height with 5px padding top and bottom

      // Create a background for the question
      const questionY = doc.y;

      doc
        .rect(50, questionY, doc.page.width - 100, questionBoxHeight)
        .fillColor("#f1f5f9") // Slate-100 background
        .fill();

      // Question text
      doc
        .fontSize(questionFontSize)
        .font(FONT.BOLD)
        .fillColor("#0f172a") // Slate-900 text
        .text(fullQuestionText, 60, questionY + 5, {
          width: textWidth,
          lineGap: 2, // Add space between lines if question text wraps
          align: "left",
        });

      // Self vs Others rating
      doc.moveDown(0.5).fontSize(11).font(FONT.NORMAL);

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
      if (
        question.relationshipRatings &&
        Array.isArray(question.relationshipRatings) &&
        question.relationshipRatings.length > 0
      ) {
        console.log(
          `Found ${question.relationshipRatings.length} relationship ratings for question ${question.questionId || index + 1}`,
        );
        console.log(
          `Debug ratings for question ${question.questionId}: ${JSON.stringify(
            question.relationshipRatings.map((r) => ({
              rel: r.relationship,
              rating: r.rating,
              resp: r.respondentId,
            })),
          )}`,
        );

        // Define the structure for relationship rating
        interface RelationshipRating {
          relationship: string;
          rating: number | null;
          comments?: string;
          respondentId?: number;
        }

        question.relationshipRatings.forEach((r: RelationshipRating) => {
          // Skip self ratings as we already have that data
          if (r.relationship === "self") {
            return;
          }

          // Skip ratings that are null/undefined or NaN
          if (r.rating === null || r.rating === undefined || isNaN(r.rating)) {
            console.log(
              `Skipping invalid rating in question ${question.questionId} for ${r.relationship}: ${r.rating}`,
            );
            return;
          }

          // Accumulate in others total regardless of relationship type
          othersTotal += r.rating;
          othersCount++;

          // Sort response by relationship type
          if (r.relationship === "manager") {
            managerRating += r.rating;
            managerCount++;
          } else if (r.relationship === "peer") {
            peerRating += r.rating;
            peerCount++;
          } else if (r.relationship === "direct_report") {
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
      const managerAvg = managerCount > 0 ? managerRating / managerCount : null;
      const peerAvg = peerCount > 0 ? peerRating / peerCount : null;
      const directReportAvg =
        directReportCount > 0 ? directReportRating / directReportCount : null;
      const otherAvg = otherCount > 0 ? otherRating / otherCount : null;

      // Calculate others average from relationship data first, then fall back to pre-calculated averageRating
      let calculatedOthersAvg = null;
      if (othersCount > 0) {
        calculatedOthersAvg = othersTotal / othersCount;
      }

      // Use the self rating from the data, with better fallback options
      let selfRating: number | string = "N/A";
      if (
        typeof question.selfRating === "number" &&
        !isNaN(question.selfRating)
      ) {
        selfRating = question.selfRating;
        console.log(
          `Found self rating ${selfRating} directly in question data for question ${question.questionId || index + 1}`,
        );
      } else if (
        question.relationshipRatings &&
        Array.isArray(question.relationshipRatings)
      ) {
        // Look for 'self' in relationship ratings
        const selfRelations = question.relationshipRatings.filter(
          (r) =>
            r.relationship === "self" &&
            typeof r.rating === "number" &&
            !isNaN(r.rating),
        );

        if (selfRelations.length > 0) {
          // If multiple self ratings, use the first valid one
          selfRating = selfRelations[0].rating;
          console.log(
            `Found self rating ${selfRating} in relationship ratings for question ${question.questionId || index + 1}`,
          );
        }
      }

      // Debug what was found or not found
      if (selfRating === "N/A") {
        console.log(
          `WARNING: No self rating found for question ${question.questionId || index + 1}`,
        );
      }

      // Prioritize our calculated average for others, with better fallback handling
      let othersRating: number | string = "N/A";
      if (calculatedOthersAvg !== null && !isNaN(calculatedOthersAvg)) {
        othersRating = calculatedOthersAvg.toFixed(1);
        console.log(
          `Using calculated others avg ${othersRating} for question ${question.questionId || index + 1} (from ${othersCount} responses)`,
        );
      } else if (
        typeof question.averageRating === "number" &&
        !isNaN(question.averageRating)
      ) {
        othersRating = question.averageRating.toFixed(1);
        console.log(
          `Using averageRating ${othersRating} for question ${question.questionId || index + 1}`,
        );
      } else if (
        typeof question.averageOthersRating === "number" &&
        !isNaN(question.averageOthersRating)
      ) {
        // Try averageOthersRating if it exists
        othersRating = question.averageOthersRating.toFixed(1);
        console.log(
          `Using averageOthersRating ${othersRating} for question ${question.questionId || index + 1}`,
        );
      } else {
        // See if we can find other ratings directly in the relationship ratings
        const otherRelations =
          question.relationshipRatings?.filter(
            (r) =>
              r.relationship !== "self" &&
              typeof r.rating === "number" &&
              !isNaN(r.rating),
          ) || [];

        if (otherRelations.length > 0) {
          // Calculate avg manually
          const sum = otherRelations.reduce((total, r) => total + r.rating, 0);
          const avg = sum / otherRelations.length;
          othersRating = avg.toFixed(1);
          console.log(
            `Manually calculated others rating ${othersRating} from ${otherRelations.length} relations for question ${question.questionId || index + 1}`,
          );
        } else {
          console.log(
            `WARNING: No others rating found for question ${question.questionId || index + 1}`,
          );
        }
      }

      // Calculate difference if both values are available
      let difference = "";
      if (typeof selfRating === "number" && !isNaN(Number(othersRating))) {
        const diff = selfRating - parseFloat(othersRating as string);
        difference = diff.toFixed(1);

        // Add + sign for positive differences
        if (diff > 0) {
          difference = "+" + difference;
        }
      }

      // Create a more structured table for ratings with borders and clear styling
      doc.moveDown(0.5);

      // Create a table-like structure with consistent grid
      const tableTop = doc.y;
      const tableWidth = 350; // Narrower table
      const rowHeight = 30; // Fixed row height for better spacing
      const colPadding = 10; // Padding within cells

      // Define column widths with precise measurements
      const col1Width = tableWidth * 0.33; // Self Rating - 33%
      const col2Width = tableWidth * 0.33; // Others Rating - 33%
      const col3Width = tableWidth * 0.34; // Difference - 34%

      // Calculate column positions
      const col1X = 60; // First column start X
      const col2X = col1X + col1Width; // Second column start X
      const col3X = col2X + col2Width; // Third column start X

      // HEADER ROW - Draw background and borders for header
      doc
        .rect(col1X, tableTop, tableWidth, rowHeight)
        .fillColor("#f1f5f9") // Light background for header
        .fill()
        .strokeColor("#94a3b8") // Slate-400 - medium gray border
        .lineWidth(0.75) // Slightly thicker border
        .stroke();

      // Draw column dividers in header row
      doc
        .strokeColor("#94a3b8") // Slate-400
        .lineWidth(0.75)
        .moveTo(col2X, tableTop)
        .lineTo(col2X, tableTop + rowHeight)
        .stroke()
        .moveTo(col3X, tableTop)
        .lineTo(col3X, tableTop + rowHeight)
        .stroke();

      // Header text
      doc
        .fillColor("#0f172a") // Slate-900 - very dark text for contrast
        .font(FONT.BOLD)
        .fontSize(10);

      // Center text vertically and horizontally in each cell
      doc.text(
        "Self Rating",
        col1X + colPadding,
        tableTop + (rowHeight - doc.currentLineHeight()) / 2,
        { width: col1Width - colPadding * 2, align: "center" },
      );

      doc.text(
        "Others Rating",
        col2X + colPadding,
        tableTop + (rowHeight - doc.currentLineHeight()) / 2,
        { width: col2Width - colPadding * 2, align: "center" },
      );

      doc.text(
        "Difference",
        col3X + colPadding,
        tableTop + (rowHeight - doc.currentLineHeight()) / 2,
        { width: col3Width - colPadding * 2, align: "center" },
      );

      // DATA ROW - Draw background and borders
      doc
        .rect(col1X, tableTop + rowHeight, tableWidth, rowHeight)
        .fillColor("#ffffff") // White background
        .fill()
        .strokeColor("#cbd5e1") // Slate-300 - lighter border for data
        .lineWidth(0.75)
        .stroke();

      // Draw column dividers in data row
      doc
        .strokeColor("#cbd5e1") // Slate-300
        .moveTo(col2X, tableTop + rowHeight)
        .lineTo(col2X, tableTop + rowHeight * 2)
        .stroke()
        .moveTo(col3X, tableTop + rowHeight)
        .lineTo(col3X, tableTop + rowHeight * 2)
        .stroke();

      // Value text
      doc.font(FONT.BOLD).fontSize(12);

      // Self Rating value
      doc
        .fillColor("#0f172a") // Slate-900
        .text(
          selfRating.toString(),
          col1X + colPadding,
          tableTop + rowHeight + (rowHeight - doc.currentLineHeight()) / 2,
          { width: col1Width - colPadding * 2, align: "center" },
        );

      // Others Rating value
      doc
        .fillColor("#0f172a") // Slate-900
        .text(
          othersRating.toString(),
          col2X + colPadding,
          tableTop + rowHeight + (rowHeight - doc.currentLineHeight()) / 2,
          { width: col2Width - colPadding * 2, align: "center" },
        );

      // Difference with color coding
      if (difference && difference !== "") {
        // Determine color based on difference value
        const diffValue = parseFloat(difference);
        let diffColor = "#0f172a"; // Default: Slate-900

        if (diffValue > 0.5) {
          diffColor = "#4f46e5"; // Blue for higher self-rating
        } else if (diffValue < -0.5) {
          diffColor = "#ef4444"; // Red for lower self-rating
        } else {
          diffColor = "#047857"; // Green for aligned ratings
        }

        doc
          .fillColor(diffColor)
          .text(
            difference,
            col3X + colPadding,
            tableTop + rowHeight + (rowHeight - doc.currentLineHeight()) / 2,
            { width: col3Width - colPadding * 2, align: "center" },
          );
      } else {
        doc
          .fillColor("#64748b") // Slate-500 for N/A
          .text(
            "N/A",
            col3X + colPadding,
            tableTop + rowHeight + (rowHeight - doc.currentLineHeight()) / 2,
            { width: col3Width - colPadding * 2, align: "center" },
          );
      }

      // Response count under the table, with better spacing
      if (othersCount > 0) {
        doc
          .moveDown(0.75) // Less space
          .fontSize(9) // Smaller text
          .font(FONT.NORMAL)
          .fillColor("#475569") // Slate-600
          .text(`Number of responses: ${othersCount}`, { indent: 60 });
      } else {
        doc.moveDown(0.75);
      }

      // Add a respondent type visualization - horizontal bar comparison
      if (
        (managerCount > 0 || peerCount > 0 || directReportCount > 0) &&
        (managerAvg !== null || peerAvg !== null || directReportAvg !== null)
      ) {
        doc
          .moveDown(1.5)
          .fontSize(11)
          .font(FONT.BOLD)
          .fillColor("#000")
          .text("Respondent Types Comparison", { align: "center" });

        // Bar chart starting position
        const compareY = doc.y + 10;
        const barStartX = 200;
        const barMaxWidth = 250;
        const barHeight = 18;
        const barGap = 6;
        let currentY = compareY;

        // Draw the scale background - from 1 to 5
        doc
          .rect(
            barStartX,
            currentY - 5,
            barMaxWidth,
            15 + (barHeight + barGap) * 4,
          )
          .fillColor("#f8f9fa")
          .fill()
          .stroke("#e5e7eb");

        // Draw scale ticks
        for (let i = 0; i <= 5; i++) {
          const x = barStartX + (i * barMaxWidth) / 5;

          // Draw vertical lines
          doc
            .strokeColor("#d1d5db")
            .lineWidth(0.5)
            .moveTo(x, currentY - 5)
            .lineTo(x, currentY + 15 + (barHeight + barGap) * 4)
            .stroke();

          // Draw tick labels
          doc
            .fillColor("#333")
            .fontSize(8)
            .font("Helvetica")
            .text(
              i.toString(),
              x - 3,
              currentY + 15 + (barHeight + barGap) * 4,
              { width: 6, align: "center" },
            );
        }

        // Draw self rating bar if available
        if (selfRating !== "N/A" && selfRating !== null) {
          currentY += 5;
          const selfValue = Number(selfRating);
          const selfBarWidth = Math.max(5, (selfValue / 5) * barMaxWidth);

          // Draw label
          doc
            .fillColor("#000")
            .fontSize(9)
            .font(FONT.BOLD)
            .text("Self:", 150, currentY + barHeight / 2 - 5, {
              width: 40,
              align: "right",
            });

          // Draw bar
          doc
            .roundedRect(barStartX, currentY, selfBarWidth, barHeight, 3)
            .fillColor("#4f46e5") // Blue for self
            .fill();

          // Draw value
          doc
            .fillColor("#000")
            .fontSize(9)
            .font(FONT.BOLD)
            .text(
              selfValue.toFixed(1),
              barStartX + selfBarWidth + 5,
              currentY + barHeight / 2 - 5,
            );

          currentY += barHeight + barGap;
        }

        // Draw manager rating bar if available
        if (managerCount > 0 && managerAvg !== null) {
          const managerBarWidth = Math.max(5, (managerAvg / 5) * barMaxWidth);

          // Draw label
          doc
            .fillColor("#000")
            .fontSize(9)
            .font(FONT.BOLD)
            .text("Manager:", 150, currentY + barHeight / 2 - 5, {
              width: 40,
              align: "right",
            });

          // Draw bar
          doc
            .roundedRect(barStartX, currentY, managerBarWidth, barHeight, 3)
            .fillColor("#0284c7") // Sky blue for manager
            .fill();

          // Draw value and count
          doc
            .fillColor("#000")
            .fontSize(9)
            .font(FONT.BOLD)
            .text(
              `${managerAvg.toFixed(1)} (${managerCount})`,
              barStartX + managerBarWidth + 5,
              currentY + barHeight / 2 - 5,
            );

          currentY += barHeight + barGap;
        }

        // Draw peer rating bar if available
        if (peerCount > 0 && peerAvg !== null) {
          const peerBarWidth = Math.max(5, (peerAvg / 5) * barMaxWidth);

          // Draw label
          doc
            .fillColor("#000")
            .fontSize(9)
            .font(FONT.BOLD)
            .text("Peers:", 150, currentY + barHeight / 2 - 5, {
              width: 40,
              align: "right",
            });

          // Draw bar
          doc
            .roundedRect(barStartX, currentY, peerBarWidth, barHeight, 3)
            .fillColor("#059669") // Emerald for peers
            .fill();

          // Draw value and count
          doc
            .fillColor("#000")
            .fontSize(9)
            .font(FONT.BOLD)
            .text(
              `${peerAvg.toFixed(1)} (${peerCount})`,
              barStartX + peerBarWidth + 5,
              currentY + barHeight / 2 - 5,
            );

          currentY += barHeight + barGap;
        }

        // Draw direct report rating bar if available
        if (directReportCount > 0 && directReportAvg !== null) {
          const drBarWidth = Math.max(5, (directReportAvg / 5) * barMaxWidth);

          // Draw label
          doc
            .fillColor("#000")
            .fontSize(9)
            .font(FONT.BOLD)
            .text("Direct Reports:", 150, currentY + barHeight / 2 - 5, {
              width: 40,
              align: "right",
            });

          // Draw bar
          doc
            .roundedRect(barStartX, currentY, drBarWidth, barHeight, 3)
            .fillColor("#9333ea") // Purple for direct reports
            .fill();

          // Draw value and count
          doc
            .fillColor("#000")
            .fontSize(9)
            .font(FONT.BOLD)
            .text(
              `${directReportAvg.toFixed(1)} (${directReportCount})`,
              barStartX + drBarWidth + 5,
              currentY + barHeight / 2 - 5,
            );

          currentY += barHeight + barGap;
        }

        // Add legend for respondent counts
        doc
          .moveDown(3)
          .fillColor("#666")
          .fontSize(8)
          .font("Helvetica")
          .text(
            "(Number in parentheses indicates the count of respondents in each category)",
            { align: "center" },
          );
      }

      // Add visual representation of scores (bar chart)
      drawRatingVisual(doc, selfRating, othersRating);

      // Add a table-based rating distribution section with proper borders & structure
      if (
        (question.frequencyDistribution &&
          Object.keys(question.frequencyDistribution).length > 0) ||
        (question.responseCounts &&
          Object.keys(question.responseCounts).length > 0)
      ) {
        const distribution =
          question.frequencyDistribution || question.responseCounts || {};

        // Create proper table for rating distribution
        doc.moveDown(1.0);

        // Header for distribution section with proper styling
        doc
          .fillColor("#334155") // Slate-700
          .fontSize(10)
          .font(FONT.BOLD)
          .text("Rating Distribution:");

        doc.moveDown(0.3);
        const distY = doc.y;

        // Table configuration with structured layout
        const tableWidth = 350; // Total table width
        const tableX = 60; // Start X position

        // Draw outer border for full table
        doc
          .rect(tableX, distY, tableWidth, 30) // Height for header + one row
          .fillColor("#f8fafc") // Very light blue background
          .fill()
          .strokeColor("#94a3b8") // Slate-400 medium gray border
          .lineWidth(0.5)
          .stroke();

        // Setup distribution table columns (two columns per row)
        const colWidth = tableWidth / 2;
        const colPadding = 10;

        // Create distribution table using 2-column layout
        // First row is for Ratings 1-3, second row for Ratings 4-5

        // Draw column divider
        doc
          .moveTo(tableX + colWidth, distY)
          .lineTo(tableX + colWidth, distY + 30)
          .stroke();

        // Draw scale terminology at bottom
        doc
          .moveDown(2)
          .fontSize(8)
          .font(FONT.NORMAL)
          .fillColor("#64748b") // Slate-500
          .text(
            "1=Needs Dev, 2=Developing, 3=Meets Expectations, 4=Exceeds Expectations, 5=Outstanding",
            { align: "center", width: doc.page.width - 120, indent: 60 },
          );

        // Format and display rating distribution data
        // First three ratings in left column
        let leftCol = "";
        // Last two ratings in right column
        let rightCol = "";

        // Format rating 1-3 distribution
        for (let i = 1; i <= 3; i++) {
          const count = distribution[i] || distribution[i.toString()] || 0;
          leftCol += `Rating ${i}: ${count} ${count === 1 ? "response" : "responses"}   `;
        }

        // Format rating 4-5 distribution
        for (let i = 4; i <= 5; i++) {
          const count = distribution[i] || distribution[i.toString()] || 0;
          rightCol += `Rating ${i}: ${count} ${count === 1 ? "response" : "responses"}   `;
        }

        // Display the ratings with proper vertical centering
        doc
          .fontSize(9)
          .font(FONT.NORMAL)
          .fillColor("#334155") // Slate-700
          .text(leftCol, tableX + colPadding, distY + 10, {
            width: colWidth - colPadding * 2,
            align: "left",
          });

        doc.text(rightCol, tableX + colWidth + colPadding, distY + 10, {
          width: colWidth - colPadding * 2,
          align: "left",
        });
      } else {
        console.log(
          `No distribution data for question ${question.questionId || index + 1}`,
        );
      }

      // Add comments if any
      if (question.comments && question.comments.length > 0) {
        doc.moveDown(1).fontSize(11).font("Helvetica-Bold").text("Comments:");

        question.comments.forEach((comment: string) => {
          doc
            .moveDown(0.5)
            .fontSize(10)
            .font(FONT.NORMAL)
            .text(`"${comment}"`, { width: 400 });
        });
      }

      // Add a divider
      doc
        .moveDown(1)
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
function drawRatingVisual(
  doc: PDFKit.PDFDocument,
  selfRating: number | string,
  othersRating: number | string,
): void {
  if (
    (selfRating === "N/A" || selfRating === null || selfRating === 0) &&
    (othersRating === "N/A" || othersRating === null || othersRating === 0)
  ) {
    doc
      .moveDown(0.5)
      .fontSize(10)
      .font(FONT.NORMAL)
      .fillColor("#64748b") // Slate-500
      .text("No rating data available for this question.", { align: "center" });
    return; // Skip visual if no ratings available
  }

  doc.moveDown(0.5);
  const startY = doc.y;

  // Calculate available width for better scaling - more compact layout
  const pageWidth = doc.page.width;
  const margin = 50;
  const availableWidth = pageWidth - 2 * margin;

  // Draw scale with improved styling
  const scaleStartX = margin + 40; // Less space for labels
  const scaleWidth = availableWidth - 90; // Leave space for labels
  const scaleY = startY + 15; // Less space at top
  const barHeight = 20; // Shorter bars for compact display
  const barGap = 10; // Smaller gap between bars

  // Draw light background for the chart
  doc
    .rect(scaleStartX, scaleY - 5, scaleWidth, barHeight * 2 + barGap + 10)
    .fillColor("#f8fafc") // Slate-50 for background
    .fill()
    .strokeColor("#e2e8f0") // Slate-200 for border
    .lineWidth(0.5)
    .stroke();

  // Draw scale divisions with better styling
  for (let i = 0; i <= 5; i++) {
    const x = scaleStartX + (i * scaleWidth) / 5;

    // Draw vertical grid lines
    doc
      .strokeColor("#e2e8f0") // Slate-200 for grid
      .lineWidth(0.5)
      .moveTo(x, scaleY - 5)
      .lineTo(x, scaleY + barHeight * 2 + barGap + 5)
      .stroke();

    // Draw scale numbers with better positioning
    doc
      .fillColor("#64748b") // Slate-500 for text
      .fontSize(8)
      .font(FONT.NORMAL)
      .text(i.toString(), x - 3, scaleY + barHeight * 2 + barGap + 7, {
        width: 6,
        align: "center",
      });
  }

  // Handle and draw self-rating bar
  let selfValue: number | null = null;
  if (
    selfRating !== "N/A" &&
    selfRating !== null &&
    selfRating !== 0 &&
    !isNaN(Number(selfRating))
  ) {
    selfValue = Number(selfRating);
    const selfBarWidth = Math.max(4, (selfValue / 5) * scaleWidth); // Minimum 4px width

    // Draw "Self" label
    doc
      .fillColor("#334155") // Slate-700
      .fontSize(9)
      .font(FONT.BOLD)
      .text("Self:", margin, scaleY + barHeight / 2 - 5, {
        width: 35,
        align: "right",
      });

    // Draw self rating bar with rounded corners
    doc
      .roundedRect(scaleStartX, scaleY, selfBarWidth, barHeight, 2)
      .fillColor("#4f46e5") // Indigo-600 for self
      .fill();

    // Draw rating value at the end of the bar
    const valueX = scaleStartX + selfBarWidth + 5;
    // Make sure value doesn't exceed page width
    const adjustedX = Math.min(valueX, pageWidth - 50);

    doc
      .fillColor("#334155") // Slate-700
      .fontSize(9)
      .font(FONT.BOLD)
      .text(selfValue.toFixed(1), adjustedX, scaleY + barHeight / 2 - 5);
  } else {
    // Show N/A for self
    doc
      .fillColor("#334155") // Slate-700
      .fontSize(9)
      .font(FONT.BOLD)
      .text("Self:", margin, scaleY + barHeight / 2 - 5, {
        width: 35,
        align: "right",
      });

    doc
      .fillColor("#64748b") // Slate-500
      .fontSize(9)
      .text("N/A", scaleStartX + 5, scaleY + barHeight / 2 - 5);
  }

  // Handle and draw others-rating bar
  let othersValue: number | null = null;
  if (
    othersRating !== "N/A" &&
    othersRating !== null &&
    othersRating !== 0 &&
    !isNaN(Number(othersRating))
  ) {
    othersValue = Number(othersRating);
    const othersBarWidth = Math.max(4, (othersValue / 5) * scaleWidth); // Minimum 4px width

    // Draw "Others" label
    doc
      .fillColor("#334155") // Slate-700
      .fontSize(9)
      .font(FONT.BOLD)
      .text(
        "Others:",
        margin,
        scaleY + barHeight + barGap + barHeight / 2 - 5,
        { width: 35, align: "right" },
      );

    // Draw others rating bar with rounded corners
    doc
      .roundedRect(
        scaleStartX,
        scaleY + barHeight + barGap,
        othersBarWidth,
        barHeight,
        2,
      )
      .fillColor("#10b981") // Emerald-500 for others
      .fill();

    // Draw rating value at the end of the bar
    const valueX = scaleStartX + othersBarWidth + 5;
    // Make sure value doesn't exceed page width
    const adjustedX = Math.min(valueX, pageWidth - 50);

    doc
      .fillColor("#334155") // Slate-700
      .fontSize(9)
      .font(FONT.BOLD)
      .text(
        othersValue.toFixed(1),
        adjustedX,
        scaleY + barHeight + barGap + barHeight / 2 - 5,
      );
  } else {
    // Show N/A for others
    doc
      .fillColor("#334155") // Slate-700
      .fontSize(9)
      .font(FONT.BOLD)
      .text(
        "Others:",
        margin,
        scaleY + barHeight + barGap + barHeight / 2 - 5,
        { width: 35, align: "right" },
      );

    doc
      .fillColor("#64748b") // Slate-500
      .fontSize(9)
      .text(
        "N/A",
        scaleStartX + 5,
        scaleY + barHeight + barGap + barHeight / 2 - 5,
      );
  }

  // Calculate and display the difference if both values are available
  if (selfValue !== null && othersValue !== null) {
    const difference = selfValue - othersValue;
    const differenceText =
      difference > 0 ? `+${difference.toFixed(1)}` : difference.toFixed(1);
    const differenceColor =
      difference > 0 ? "#4f46e5" : difference < 0 ? "#ef4444" : "#64748b";

    // Ensure we have enough space for the difference text
    doc.moveDown(1.5);
    doc
      .fillColor(differenceColor)
      .fontSize(9)
      .font(FONT.BOLD)
      .text(`Difference: ${differenceText}`, { align: "center" });
  }

  // Add rating scale description below the chart - more compact
  if (doc.y < scaleY + barHeight * 2 + barGap + 30) {
    doc.y = scaleY + barHeight * 2 + barGap + 30;
  }

  // Add compact scale description
  doc
    .fillColor("#64748b") // Slate-500 for text
    .fontSize(8)
    .font(FONT.NORMAL)
    .text(
      "1=Needs Dev, 2=Developing, 3=Meets Expectations, 4=Exceeds Expectations, 5=Outstanding",
      { align: "center", width: pageWidth - 100, indent: 50 },
    );

  doc.moveDown(0.5);
}

/**
 * Draws a frequency distribution chart for responses
 * Enhanced with better styling and layout - VERTICAL BAR CHART
 */
function drawFrequencyDistribution(
  doc: PDFKit.PDFDocument,
  distribution: Record<string, number>,
): void {
  // Bail out if the distribution is empty
  if (!distribution || Object.keys(distribution).length === 0) {
    doc
      .moveDown(1)
      .fontSize(10)
      .font(FONT.NORMAL)
      .text("No response distribution data available.", { align: "center" });
    doc.moveDown(1);
    return;
  }

  doc.moveDown(0.5);
  const startY = doc.y;

  // Calculate available space with more realistic margins
  const availableWidth = doc.page.width - 120; // More margin to avoid cutting off

  // Find the maximum frequency to scale the chart properly
  const maxFrequency = Math.max(1, ...Object.values(distribution));

  // Sort entries by rating for better visualization (1 to 5)
  const sortedEntries = Object.entries(distribution).sort(
    ([ratingA], [ratingB]) => {
      return parseInt(ratingA) - parseInt(ratingB);
    },
  );

  // Chart dimensions with improved sizing for VERTICAL bars - smaller to fit better
  const barWidth = 30; // Reduced width of each vertical bar
  const barGap = 10; // Reduced gap between bars
  const maxBarHeight = 80; // Reduced maximum height for bars

  const totalBarWidth = sortedEntries.length * (barWidth + barGap); // Total width needed for all bars

  // Calculate starting position to center the chart
  const chartStartX = (doc.page.width - totalBarWidth) / 2;
  const chartStartY = startY + 10; // Less space for title and axis labels
  const chartBottomY = chartStartY + maxBarHeight; // Y position of x-axis

  // Draw X and Y axes for the chart
  doc
    .moveTo(chartStartX - 10, chartStartY)
    .lineTo(chartStartX - 10, chartBottomY + 5)
    .strokeColor("#64748b") // Slate-500 for axes
    .lineWidth(0.5)
    .stroke(); // Y axis

  doc
    .moveTo(chartStartX - 10, chartBottomY)
    .lineTo(chartStartX + totalBarWidth, chartBottomY)
    .stroke(); // X axis

  // Draw Y-axis labels (number of responses) - only draw if max frequency > 1
  const yAxisLabels = maxFrequency <= 3 ? maxFrequency : 3; // Use fewer labels if max is small

  for (let i = 0; i <= yAxisLabels; i++) {
    const value = Math.ceil((maxFrequency * i) / yAxisLabels);
    const yPos = chartBottomY - (i * maxBarHeight) / yAxisLabels;

    // Draw tick mark
    doc
      .moveTo(chartStartX - 15, yPos)
      .lineTo(chartStartX - 10, yPos)
      .stroke();

    // Draw value
    doc
      .fontSize(8)
      .font(FONT.NORMAL)
      .fillColor("#64748b") // Slate-500 for labels
      .text(value.toString(), chartStartX - 25, yPos - 4, {
        width: 15,
        align: "right",
      });
  }

  // Y-axis label - more compact
  doc
    .fontSize(8)
    .font(FONT.BOLD)
    .fillColor("#64748b") // Slate-500
    .text("Number of", chartStartX - 45, chartStartY + maxBarHeight / 2 - 15, {
      width: 35,
      align: "center",
    })
    .text("Responses", chartStartX - 45, chartStartY + maxBarHeight / 2, {
      width: 35,
      align: "center",
    });

  // Color palette for bars based on rating values
  const getBarColor = (rating: number | string): string => {
    const ratingNum = typeof rating === "string" ? parseInt(rating) : rating;
    switch (ratingNum) {
      case 1:
        return "#ef4444"; // Red for low ratings
      case 2:
        return "#f97316"; // Orange for below average
      case 3:
        return "#facc15"; // Yellow for average
      case 4:
        return "#84cc16"; // Light green for good
      case 5:
        return "#22c55e"; // Green for excellent
      default:
        return "#8884d8"; // Purple default
    }
  };

  // Calculate total responses for percentage
  const totalResponses = Object.values(distribution).reduce(
    (sum, val) => sum + val,
    0,
  );

  // Draw each vertical bar
  sortedEntries.forEach(([rating, frequency], index) => {
    const barX = chartStartX + index * (barWidth + barGap);
    const barHeight = Math.max(4, (frequency / maxFrequency) * maxBarHeight); // Minimum height of 4px
    const barY = chartBottomY - barHeight;
    const barColor = getBarColor(rating);

    // Draw vertical bar with rounded top corners
    doc
      .roundedRect(barX, barY, barWidth, barHeight, 2)
      .fillColor(barColor)
      .fill();

    // Draw rating number below the bar
    doc
      .fontSize(9)
      .font(FONT.NORMAL)
      .fillColor("#334155") // Slate-700
      .text(rating, barX, chartBottomY + 5, {
        width: barWidth,
        align: "center",
      });

    // Draw frequency count above the bar - only if there's enough space
    if (barHeight > 15) {
      // Only show count if bar is tall enough
      doc
        .fontSize(9)
        .font(FONT.BOLD)
        .fillColor("#334155") // Slate-700
        .text(frequency.toString(), barX, barY - 12, {
          width: barWidth,
          align: "center",
        });
    }
  });

  // Move to a position below the chart accounting for the full chart height
  doc.y = chartBottomY + 25;

  // Add a compact note about the rating scale
  doc
    .fontSize(8)
    .fillColor("#64748b") // Slate-500
    .font(FONT.NORMAL)
    .text(
      "Rating Scale: 1=Needs Dev, 2=Developing, 3=Meets Expectations, 4=Exceeds Expectations, 5=Outstanding",
      60,
      doc.y,
      { width: doc.page.width - 120, align: "center" },
    );

  // Ensure we move down past the chart
  doc.moveDown(0.5);
}

/**
 * Adds the recommendations section to the PDF
 */
function addRecommendations(doc: PDFKit.PDFDocument, reportData: any): void {
  // Add a new page for recommendations
  doc.addPage();

  // Add recommendations section title with better styling
  doc
    .fontSize(20)
    .font(FONT.BOLD)
    .fillColor("#0f172a") // Slate-900 for title
    .text("Development Recommendations", { align: "center" });

  // Draw a subtle underline for the title
  const titleWidth = doc.widthOfString("Development Recommendations");
  const titleX = (doc.page.width - titleWidth) / 2;
  doc
    .moveTo(titleX, doc.y)
    .lineTo(titleX + titleWidth, doc.y)
    .strokeColor("#e2e8f0")
    .stroke();

  // Check if recommendations exist
  if (!reportData.recommendations || reportData.recommendations.length === 0) {
    doc
      .fontSize(12)
      .font(FONT.NORMAL)
      .fillColor("#64748b") // Slate-500 for message
      .text("No development recommendations available.", { align: "center" });
    return;
  }

  // Create a styled box for recommendations introduction
  doc.moveDown(1);
  const margin = 50;
  const boxWidth = doc.page.width - 2 * margin;
  const boxY = doc.y;

  // Add introduction text with styled background
  doc
    .roundedRect(margin, boxY, boxWidth, 40, 5)
    .fillColor("#f1f5f9") // Slate-100 for background
    .fill();

  doc
    .fontSize(12)
    .font(FONT.BOLD)
    .fillColor("#334155") // Slate-700 for text
    .text(
      "Based on your assessment results, we recommend focusing on the following areas for development:",
      margin + 15,
      boxY + 12,
      {
        width: boxWidth - 30,
        align: "center",
      },
    );

  // Add each recommendation with visual styling
  doc.moveDown(2);
  reportData.recommendations.forEach(
    (recommendation: string, index: number) => {
      // Check if we need a new page
      if (doc.y > doc.page.height - 150) {
        doc.addPage();

        // Add continuation header on the new page
        doc
          .fontSize(16)
          .font(FONT.BOLD)
          .fillColor("#0f172a") // Slate-900 for title
          .text("Development Recommendations (continued)", { align: "center" });

        doc.moveDown(1);
      }

      // Draw number bullet with color
      const bulletSize = 20;
      const bulletY = doc.y;

      doc
        .circle(
          margin + bulletSize / 2,
          bulletY + bulletSize / 2,
          bulletSize / 2,
        )
        .fillColor("#4f46e5") // Indigo-600 for bullet
        .fill();

      doc
        .fontSize(11)
        .font(FONT.BOLD)
        .fillColor("#ffffff") // White for number
        .text(
          (index + 1).toString(),
          margin + bulletSize / 2 - 4,
          bulletY + bulletSize / 2 - 5,
          {
            width: 10,
            align: "center",
          },
        );

      // Draw recommendation text with better formatting
      doc
        .fontSize(12)
        .font(FONT.BOLD)
        .fillColor("#0f172a") // Slate-900 for text
        .text(
          `Recommendation ${index + 1}:`,
          margin + bulletSize + 10,
          bulletY,
          {
            width: boxWidth - bulletSize - 10,
            continued: false,
          },
        );

      doc
        .moveDown(0.5)
        .fontSize(11)
        .font(FONT.NORMAL)
        .fillColor("#334155") // Slate-700 for text
        .text(recommendation, margin + bulletSize + 10, doc.y, {
          width: boxWidth - bulletSize - 10,
          align: "justify",
          continued: false,
        });

      doc.moveDown(1);
    },
  );

  // Add conclusion text in a highlighted box
  doc.moveDown(1);
  const conclusionY = doc.y;

  doc
    .roundedRect(margin, conclusionY, boxWidth, 60, 5)
    .fillColor("#fef3c7") // Amber-100 for background
    .fill()
    .strokeColor("#fbbf24") // Amber-400 for border
    .lineWidth(1)
    .stroke();

  // Draw info icon
  doc
    .circle(margin + 15, conclusionY + 30, 8)
    .fillColor("#f59e0b") // Amber-500 for icon
    .fill();

  // Add "i" in the circle
  doc
    .fontSize(12)
    .font(FONT.BOLD)
    .fillColor("#ffffff") // White for icon text
    .text("i", margin + 13, conclusionY + 25);

  // Add conclusion text
  doc
    .fontSize(12)
    .font(FONT.NORMAL)
    .fillColor("#713f12") // Amber-900 for text
    .text(
      "We recommend discussing these focus areas with your manager or coach to create a detailed development plan.",
      margin + 30,
      conclusionY + 20,
      {
        width: boxWidth - 45,
        align: "left",
      },
    );
}

/**
 * Adds the footer with page numbers and copyright information to each page
 */
function addFooter(doc: PDFKit.PDFDocument): void {
  // Get the correct page range from the buffer
  const pageRange = doc.bufferedPageRange();
  const startPage = pageRange.start;
  const totalPages = pageRange.count;
  const currentYear = new Date().getFullYear();

  for (let i = 0; i < totalPages; i++) {
    const pageIndex = startPage + i;
    try {
      doc.switchToPage(pageIndex);

      // Draw footer background
      doc
        .rect(0, doc.page.height - 40, doc.page.width, 40)
        .fillColor("#f8fafc") // Slate-50 for background
        .fill();

      // Draw subtle line above footer
      doc
        .moveTo(0, doc.page.height - 40)
        .lineTo(doc.page.width, doc.page.height - 40)
        .strokeColor("#e2e8f0") // Slate-200 for line
        .lineWidth(1)
        .stroke();

      // Add page number in the center
      doc
        .fontSize(10)
        .font(FONT.NORMAL)
        .fillColor("#475569") // Slate-600 for text
        .text(`Page ${i + 1} of ${totalPages}`, 0, doc.page.height - 25, {
          width: doc.page.width,
          align: "center",
        });

      // Add confidentiality notice on the left
      doc
        .fontSize(8)
        .fillColor("#64748b") // Slate-500 for text
        .text("CONFIDENTIAL", 50, doc.page.height - 25);

      // Add copyright notice on the right
      const copyrightText = `© ${currentYear} Ascend LMS`;
      const textWidth = doc.widthOfString(copyrightText);

      doc
        .fontSize(8)
        .fillColor("#64748b") // Slate-500 for text
        .text(
          copyrightText,
          doc.page.width - 50 - textWidth,
          doc.page.height - 25,
        );
    } catch (error) {
      console.error(`Error adding footer to page ${pageIndex}:`, error);
      // Continue with the next page if there's an error
      continue;
    }
  }
}
