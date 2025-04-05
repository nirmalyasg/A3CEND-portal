import { Router, Request, Response } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";

export const assessmentReportSummariesRouter = Router();

// Apply authentication middleware
assessmentReportSummariesRouter.use(requireAuth);

// GET /api/assessment-report-summaries/:userId
// Gets assessment reports summaries for a specific user
assessmentReportSummariesRouter.get("/:userId", async (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  
  // Ensure the requesting user is accessing their own data or is an admin
  if (req.user?.id !== userId && !req.user?.isAdmin) {
    return res.status(403).json({
      success: false,
      error: "Unauthorized to access this user's assessment report summaries",
    });
  }

  try {
    // Query to get assessment reports for the user
    const result = await pool.query(
      `SELECT 
        ar.id, 
        ar.assessment_assignment_id, 
        ar.report_data->>'summary' as summary,
        ar.report_url,
        ar.generated_at,
        a.assessment_id,
        ast.name as assessment_name
      FROM 
        assessment_reports ar
      JOIN 
        assessment_assignments aa ON ar.assessment_assignment_id = aa.id
      JOIN 
        assessments a ON aa.assessment_id = a.id
      JOIN
        assessment_types ast ON a.type_id = ast.id
      WHERE 
        aa.assigned_to_user_id = $1
      ORDER BY 
        ar.generated_at DESC`,
      [userId]
    );

    // Format the results
    const reports = result.rows.map(row => ({
      id: row.id,
      assessmentId: row.assessment_id,
      assessmentName: row.assessment_name,
      assessmentAssignmentId: row.assessment_assignment_id,
      reportUrl: row.report_url,
      summary: row.summary ? JSON.parse(row.summary) : null,
      generatedAt: row.generated_at,
    }));

    return res.json({
      success: true,
      data: reports,
    });
  } catch (error) {
    console.error("Error fetching assessment report summaries:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to fetch assessment report summaries",
    });
  }
});

export default assessmentReportSummariesRouter;