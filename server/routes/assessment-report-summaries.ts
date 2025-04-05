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

    // Get assessment report summaries from database
    // Join with assessment_assignments to get the assessment_id
    const result = await db.execute(sql`
      SELECT 
        ar.id,
        aa.assessment_id as "assessmentId",
        a.title as "assessmentName",
        ar.assessment_assignment_id as "assessmentAssignmentId",
        ar.report_url as "reportUrl",
        ar.report_data->'summary' as summary,
        ar.generated_at as "generatedAt"
      FROM assessment_reports ar
      JOIN assessment_assignments aa ON ar.assessment_assignment_id = aa.id
      JOIN assessments a ON aa.assessment_id = a.id
      WHERE aa.assigned_to_user_id = ${userId}
      ORDER BY ar.generated_at DESC
    `);

    return res.status(200).json({
      success: true,
      data: result.rows || []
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