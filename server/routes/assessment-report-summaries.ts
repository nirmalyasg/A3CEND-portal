import { Router, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";

export const assessmentReportSummariesRouter = Router();

// Get assessment report summaries for a given user
assessmentReportSummariesRouter.get("/:userId", async (req: Request, res: Response) => {
  try {
    // Ensure user is authenticated
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({
        success: false,
        message: "You must be logged in to access assessment report summaries",
      });
    }

    console.log(`[Auth] Checking authentication for path: ${req.path}`);
    console.log(`[Auth] User authenticated successfully: ${req.user.id} (${req.user.username})`);

    const userId = parseInt(req.params.userId, 10);

    // Get assessment report summaries from database with related data
    const result = await db.execute(sql`
      SELECT 
        ar.id,
        aa.assessment_id as "assessmentId",
        a.title as "assessmentName",
        ar.assessment_assignment_id as "assessmentAssignmentId",
        ar.report_url as "reportUrl",
        ar.report_data as "reportData",
        ar.generated_at as "generatedAt"
      FROM assessment_reports ar
      JOIN assessment_assignments aa ON ar.assessment_assignment_id = aa.id
      JOIN assessments a ON aa.assessment_id = a.id
      WHERE aa.assigned_to_user_id = ${userId}
      ORDER BY ar.generated_at DESC
    `);
    
    // Process the data to match the expected format seen in the screenshot
    const processedData = result.rows.map(row => {
      // Parse the report_data JSONB
      const reportData = row.reportData;
      const summary = reportData?.summary || {};
      
      return {
        ...row,
        reportType: "360 Competency Assessment", // Default type or use data from assessment if available
        formattedSummary: {
          overallScore: summary.overallScore ? `${summary.overallScore}/5.0` : "N/A",
          responseRate: summary.responseRate ? `${summary.responseRate}%` : "N/A",
          responses: `${summary.completedResponses || 0} responses received, ${summary.pendingResponses || 0} pending`,
          topStrengths: summary.topStrengths || [],
          topDevelopmentAreas: summary.topDevelopmentAreas || []
        }
      };
    });

    return res.status(200).json({
      success: true,
      data: processedData || []
    });

  } catch (error) {
    console.error("Error fetching assessment report summaries:", error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "An unknown error occurred"
    });
  }
});

export default assessmentReportSummariesRouter;