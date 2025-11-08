import express from "express";
import { storage } from "../storage";
import { insertCoachLearnerAssignmentSchema } from "@shared/schema";
import { pool } from "../db";
import { authenticateAdmin, authenticateCoach } from "../middleware/coach-auth";
import { requireAuth } from "../middleware/auth";
import { z } from "zod";
import { generateSignedUrl } from "../utils/s3";

// Schema for bulk assignment with more flexible input handling
const bulkAssignmentSchema = z.object({
  coachId: z
    .union([z.number(), z.string().transform((val) => Number(val))])
    .transform((val) => Number(val)),
  learnerIds: z.array(
    z
      .union([z.number(), z.string().transform((val) => Number(val))])
      .transform((val) => Number(val)),
  ),
});

const router = express.Router();

// Get all coach-learner assignments (admin only)
router.get("/", authenticateAdmin, async (req, res) => {
  try {
    console.log("[Coach-Learner] Fetching all coach-learner assignments");
    const assignments = await storage.getAllCoachLearnerAssignments();

    return res.status(200).json({
      success: true,
      data: assignments,
    });
  } catch (error) {
    console.error("[Coach-Learner] Error fetching all assignments:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Get coach-learner assignments for a specific coach (coach only)
router.get("/coach/:coachId", authenticateCoach, async (req, res) => {
  try {
    const coachId = parseInt(req.params.coachId);
    if (isNaN(coachId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coach ID",
      });
    }

    const coach = await storage.getCoachByUserId(req.user!.id);
    if (!coach || coach?.userId !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized coach",
      });
    }
    console.log(`[Coach-Learner] Fetching assignments for coach ${coachId}`);
    
    // Check if this coach belongs to a coaching company and apply restrictions
    const coachingCompany = await storage.getCoachingCompanyByCoachId(coachId);
    let assignments;
    
    if (coachingCompany) {
      console.log(`[Coach-Learner] Coach ${coachId} belongs to coaching company ${coachingCompany.id}, restricting to company engagements`);
      // Restrict to only learners from company engagements
      assignments = await storage.getAssignedLearnersForCoach(coachId, true, coachingCompany.id);
    } else {
      console.log(`[Coach-Learner] Coach ${coachId} is an individual coach, showing all assigned learners`);
      // Standard behavior for individual coaches
      assignments = await storage.getAssignedLearnersForCoach(coachId);
    }
    // getAssignedCoachForLearner
    return res.status(200).json({
      success: true,
      data: assignments,
    });
  } catch (error) {
    console.error(
      "[Coach-Learner] Error fetching assignments by coach:",
      error,
    );
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Get coach-learner assignments for the authenticated coach
router.get("/my-learners", authenticateCoach, async (req, res) => {
  try {
    const userId = req.user!.id;

    // Get the coach record for this user
    const coach = await storage.getCoachByUserId(userId);
    if (!coach) {
      return res.status(404).json({
        success: false,
        message: "Coach profile not found for the authenticated user",
      });
    }

    console.log(
      `[Coach-Learner] Fetching assignments for authenticated coach ${coach.id}`,
    );

    // Check if this coach belongs to a coaching company
    const coachingCompany = await storage.getCoachingCompanyByCoachId(coach.id);
    let assignments;
    
    if (coachingCompany) {
      console.log(`[Coach-Learner] Coach ${coach.id} belongs to coaching company ${coachingCompany.id}, restricting to company engagements`);
      // Restrict to only learners from company engagements
      assignments = await storage.getAssignedLearnersForCoach(coach.id, true, coachingCompany.id);
    } else {
      console.log(`[Coach-Learner] Coach ${coach.id} is an individual coach, showing all assigned learners`);
      // Standard behavior for individual coaches
      assignments = await storage.getAssignedLearnersForCoach(coach.id);
    }

    return res.status(200).json({
      success: true,
      data: assignments,
    });
  } catch (error) {
    console.error(
      "[Coach-Learner] Error fetching assignments for authenticated coach:",
      error,
    );
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Get coach-learner assignments for a specific learner
router.get("/learner/:learnerId", requireAuth, async (req, res) => {
  try {
    const learnerId = parseInt(req.params.learnerId);
    if (isNaN(learnerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid learner ID",
      });
    }

    // Check if the user is requesting their own data or is an admin/coach
    const userId = req.user!.id;
    const userType = req.user!.userType;
    const isAdmin = req.user!.isAdmin;

    if (learnerId !== userId && userType !== "coach" && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to access this data",
      });
    }

    console.log(
      `[Coach-Learner] Fetching assignments for learner ${learnerId}`,
    );
    const assignments =
      await storage.getCoachLearnerAssignmentsByLearner(learnerId);

    return res.status(200).json({
      success: true,
      data: assignments,
    });
  } catch (error) {
    console.error(
      "[Coach-Learner] Error fetching assignments by learner:",
      error,
    );
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Get coach-learner assignments for the authenticated user
router.get("/my-coaches", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;

    console.log(
      `[Coach-Learner] Fetching coaches for authenticated user ${userId}`,
    );
    const assignments =
      await storage.getCoachLearnerAssignmentsByLearner(userId);

    // Generate signed URLs for coach profile images
    const assignmentsWithSignedUrls = await Promise.all(
      assignments.map(async (assignment) => {
        if (assignment.coach?.profileImage) {
          try {
            const signedUrl = await generateSignedUrl(assignment.coach.profileImage);
            return {
              ...assignment,
              coach: {
                ...assignment.coach,
                profileImage: signedUrl,
              },
            };
          } catch (urlError) {
            console.error(
              `[Coach-Learner] Error generating signed URL for coach ${assignment.coach.id}:`,
              urlError,
            );
            // Return assignment with original profileImage if signing fails
            return assignment;
          }
        }
        return assignment;
      }),
    );

    return res.status(200).json({
      success: true,
      data: assignmentsWithSignedUrls,
    });
  } catch (error) {
    console.error(
      "[Coach-Learner] Error fetching coaches for authenticated user:",
      error,
    );
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Create a new coach-learner assignment (admin only)
router.post("/", authenticateAdmin, async (req, res) => {
  try {
    console.log(
      "[Coach-Learner] Creating new coach-learner assignment:",
      req.body,
    );

    // Validate request body
    const parsedData = insertCoachLearnerAssignmentSchema.safeParse(req.body);
    if (!parsedData.success) {
      console.error("[Coach-Learner] Validation error:", parsedData.error);
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: parsedData.error.errors,
      });
    }

    const assignmentData = parsedData.data;

    // Add the authenticated user as the assigner
    assignmentData.assignedById = req.user!.id;

    // Create the assignment
    const assignment =
      await storage.createCoachLearnerAssignment(assignmentData);

    return res.status(201).json({
      success: true,
      data: assignment,
    });
  } catch (error) {
    console.error("[Coach-Learner] Error creating assignment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create coach-learner assignment",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Update a coach-learner assignment (admin only)
router.patch("/:id", authenticateAdmin, async (req, res) => {
  try {
    const assignmentId = parseInt(req.params.id);
    if (isNaN(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID",
      });
    }

    console.log(
      `[Coach-Learner] Updating assignment ${assignmentId}:`,
      req.body,
    );

    // Get the existing assignment
    const existingAssignment =
      await storage.getCoachLearnerAssignment(assignmentId);
    if (!existingAssignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    // Update the assignment
    const updatedAssignment = await storage.updateCoachLearnerAssignment(
      assignmentId,
      {
        status: req.body.status || existingAssignment.status,
        notes: req.body.notes || existingAssignment.notes,
      },
    );

    return res.status(200).json({
      success: true,
      data: updatedAssignment,
    });
  } catch (error) {
    console.error("[Coach-Learner] Error updating assignment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update coach-learner assignment",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Delete a coach-learner assignment (admin only)
router.delete("/:id", authenticateAdmin, async (req, res) => {
  try {
    const assignmentId = parseInt(req.params.id);
    if (isNaN(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID",
      });
    }

    console.log(`[Coach-Learner] Deleting assignment ${assignmentId}`);

    // Get the existing assignment
    const existingAssignment =
      await storage.getCoachLearnerAssignment(assignmentId);
    if (!existingAssignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    // Delete the assignment
    await storage.deleteCoachLearnerAssignment(assignmentId);

    return res.status(200).json({
      success: true,
      message: "Assignment deleted successfully",
    });
  } catch (error) {
    console.error("[Coach-Learner] Error deleting assignment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete coach-learner assignment",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Bulk assign learners to a coach (admin only) - Using direct SQL for reliability
router.post("/bulk-assign", authenticateAdmin, async (req, res) => {
  try {
    console.log(
      "[Coach-Learner] Processing bulk assignment request:",
      req.body,
    );
    console.log(
      "[Coach-Learner] Authenticated user:",
      req.user?.id,
      "Type:",
      req.user?.userType,
      "Admin:",
      req.user?.isAdmin,
    );

    // Log detailed request information for debugging
    console.log("[Coach-Learner] Request body type:", typeof req.body);
    console.log(
      "[Coach-Learner] Request body coachId type:",
      typeof req.body.coachId,
    );
    console.log(
      "[Coach-Learner] Request body coachId value:",
      req.body.coachId,
    );
    console.log(
      "[Coach-Learner] Request body learnerIds type:",
      typeof req.body.learnerIds,
    );
    console.log(
      "[Coach-Learner] Request body learnerIds:",
      req.body.learnerIds,
    );

    // Ensure numbers in both fields
    if (
      req.body &&
      req.body.coachId !== undefined &&
      req.body.coachId !== null
    ) {
      const numericId = Number(req.body.coachId);
      if (!isNaN(numericId)) {
        req.body.coachId = numericId;
      } else {
        console.error(
          "[Coach-Learner] Coach ID is not a valid number:",
          req.body.coachId,
        );
        return res.status(400).json({
          success: false,
          message: "Coach ID must be a valid number",
          receivedValue: req.body.coachId,
          receivedType: typeof req.body.coachId,
        });
      }
    } else {
      console.error("[Coach-Learner] Coach ID is missing from request");
      return res.status(400).json({
        success: false,
        message: "Coach ID is required",
        receivedBody: req.body,
      });
    }

    if (req.body && req.body.learnerIds && Array.isArray(req.body.learnerIds)) {
      // Check for any non-numeric values in the array
      if (
        req.body.learnerIds.some((id: string | number) => isNaN(Number(id)))
      ) {
        console.error(
          "[Coach-Learner] Invalid learner IDs in array:",
          req.body.learnerIds,
        );
        return res.status(400).json({
          success: false,
          message: "All learner IDs must be valid numbers",
          receivedValues: req.body.learnerIds,
        });
      }
      req.body.learnerIds = req.body.learnerIds.map((id: string | number) =>
        Number(id),
      );
    } else {
      console.error(
        "[Coach-Learner] Learner IDs array is missing or invalid:",
        req.body.learnerIds,
      );
      return res.status(400).json({
        success: false,
        message: "Learner IDs must be provided as an array",
        receivedValue: req.body.learnerIds,
        receivedType: typeof req.body.learnerIds,
      });
    }

    // Validate request data
    const parsedData = bulkAssignmentSchema.safeParse(req.body);
    if (!parsedData.success) {
      console.error(
        "[Coach-Learner] Validation error for bulk assignment:",
        parsedData.error,
      );
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: parsedData.error.errors,
        receivedBody: req.body,
      });
    }

    const { coachId, learnerIds } = parsedData.data;
    const assignedById = req.user!.id; // Use the authenticated user's ID

    // Using PostgreSQL Pool directly from imported pool
    let addedCount = 0;

    // Get a client from the pool
    const client = await pool.connect();

    try {
      console.log(
        `[Coach-Learner] Starting database operations for coach ${coachId}`,
      );

      // Check and log the schema
      console.log("[Coach-Learner] Checking database schema");

      try {
        // First, check if table exists
        const tableCheckResult = await client.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_name = 'coach_learner_assignments'
          );
        `);

        const tableExists = tableCheckResult.rows[0].exists;
        console.log(
          `[Coach-Learner] Table coach_learner_assignments exists: ${tableExists}`,
        );

        if (!tableExists) {
          console.log(
            `[Coach-Learner] Creating coach_learner_assignments table`,
          );
          await client.query(`
            CREATE TABLE coach_learner_assignments (
              id SERIAL PRIMARY KEY,
              coach_id INTEGER NOT NULL,
              learner_id INTEGER NOT NULL,
              assigned_by_id INTEGER NOT NULL,
              status VARCHAR(50) NOT NULL DEFAULT 'active',
              created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
              updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
              UNIQUE(coach_id, learner_id)
            );
          `);
        } else {
          // Check the table columns
          console.log("[Coach-Learner] Checking table structure");
          const columnsResult = await client.query(`
            SELECT column_name, data_type
            FROM information_schema.columns
            WHERE table_name = 'coach_learner_assignments';
          `);

          console.log(
            "[Coach-Learner] Table columns:",
            JSON.stringify(columnsResult.rows),
          );
        }
      } catch (schemaError) {
        console.error("[Coach-Learner] Error checking schema:", schemaError);
        // Continue anyway - we'll catch any issues in the transaction
      }

      // Start transaction
      await client.query("BEGIN");

      // Delete assignments for learners not in the list anymore
      if (learnerIds.length > 0) {
        const placeholders = learnerIds.map((_, i) => `$${i + 2}`).join(",");
        const deleteQuery = `
          DELETE FROM coach_learner_assignments 
          WHERE coach_id = $1 AND learner_id NOT IN (${placeholders})
        `;
        await client.query(deleteQuery, [coachId, ...learnerIds]);
      } else {
        // Delete all assignments for this coach if learnerIds is empty
        await client.query(
          "DELETE FROM coach_learner_assignments WHERE coach_id = $1",
          [coachId],
        );
      }

      // Get existing learner IDs to avoid duplicates
      const existingResult = await client.query(
        "SELECT learner_id FROM coach_learner_assignments WHERE coach_id = $1",
        [coachId],
      );

      const existingLearnerIds = existingResult.rows.map(
        (row: any) => row.learner_id,
      );
      console.log(
        `[Coach-Learner] Found ${existingLearnerIds.length} existing assignments`,
      );

      // Filter out learners that already have assignments
      const learnersToAdd = learnerIds.filter(
        (id: number) => !existingLearnerIds.includes(id),
      );
      console.log(
        `[Coach-Learner] Preparing to add ${learnersToAdd.length} new assignments`,
      );

      // Insert new assignments for each learner
      for (const learnerId of learnersToAdd) {
        try {
          // Modified query to log the actual columns we're inserting
          console.log(
            `[Coach-Learner] Inserting: coach_id=${coachId}, learner_id=${learnerId}, assigned_by_id=${assignedById}`,
          );

          // First check if assignment already exists to avoid duplicates
          const checkQuery = `
            SELECT id FROM coach_learner_assignments 
            WHERE coach_id = $1 AND learner_id = $2
          `;

          const checkResult = await client.query(checkQuery, [
            coachId,
            learnerId,
          ]);

          // Only insert if no matching record exists
          if (checkResult.rowCount === 0) {
            // Insert without conflict clause
            const insertQuery = `
              INSERT INTO coach_learner_assignments (coach_id, learner_id, assigned_by_id, status)
              VALUES ($1, $2, $3, $4)
              RETURNING id
            `;

            // Execute the insert query
            const result = await client.query(insertQuery, [
              coachId,
              learnerId,
              assignedById,
              "active",
            ]);

            // Log the result to debug
            console.log(`[Coach-Learner] Insert result:`, {
              command: result.command,
              rowCount: result.rowCount,
              rows: result.rows,
            });

            // Check if result has rowCount property and it's greater than 0
            if (result && result.rowCount && result.rowCount > 0) {
              addedCount++;
            } else {
              console.log(
                `[Coach-Learner] Insert might have succeeded but rowCount is undefined or 0`,
              );
              // If we have rows but rowCount isn't set, still count it as success
              if (result && result.rows && result.rows.length > 0) {
                addedCount++;
                console.log(
                  `[Coach-Learner] Counting insert as success based on rows being present`,
                );
              }
            }
          } else {
            console.log(
              `[Coach-Learner] Assignment already exists for coach ${coachId} and learner ${learnerId}, skipping`,
            );
          }
        } catch (insertError) {
          console.error(
            `[Coach-Learner] Error inserting assignment:`,
            insertError,
          );
          // Continue with other inserts
        }
      }

      // Commit transaction
      await client.query("COMMIT");
      console.log(
        `[Coach-Learner] Transaction committed successfully, added ${addedCount} assignments`,
      );

      return res.status(200).json({
        success: true,
        message: `Successfully assigned learners to coach`,
        data: {
          added: addedCount,
          total: learnerIds.length,
        },
      });
    } catch (error) {
      // Rollback transaction on error
      await client.query("ROLLBACK");
      console.error(`[Coach-Learner] Transaction failed, rolling back:`, error);
      throw error;
    } finally {
      // Release the client back to the pool
      client.release();
    }
  } catch (error) {
    console.error("[Coach-Learner] Error in bulk assignment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process bulk assignment",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export default router;
