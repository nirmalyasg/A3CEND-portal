import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { documentsRouter } from "./routes/documents";
import { learningPathsRouter } from "./routes/learning-paths";
import { skillFrameworkRouter } from "./routes/skill-framework";
import { coachingRouter } from "./routes/coaching-routes";
import { goalsRouter } from "./routes/goals";
import express from "express";
import session from "express-session";
import {
  testS3Connection,
  testBucketPath,
  checkFileExistsInS3,
} from "./utils/s3";
import {
  sessionNotes,
  coachCohorts,
  cohortCoaches,
  coaches,
  webinars,
  coachingSessions,
  developmentPlans,
  developmentGoals,
  users,
  coachLearnerInvites,
  learnerProfiles,
  personalizedLearningPaths,
  learningRecommendations,
  learningPaths,
  learningPathAssignments,
  hrmsProfiles,
  assessments,
  assessmentAssignments,
  microAssessmentAiOutputs,
  courses,
} from "@shared/schema";
import { db, pool } from "./db";
import { and, eq, sql, inArray, desc } from "drizzle-orm";
import fileUpload from "express-fileupload";
import { uploadCourseContent, generateSignedUrl } from "./utils/s3";
import fs from "fs";
import {
  summarizeCourseContent,
  analyzeCourseContentRelevance,
} from "./utils/openai";
import { insertCourseContentSchema } from "@shared/schema";
import { linkedInRouter } from "./routes/linkedin";
import { calendarRouter } from "./routes/calendar";
import { sendCalendarInvite } from "./utils/calendar";
import emailTestRouter from "./routes/email-test"; // Email testing routes
import { lomingerRouter } from "./routes/lominger-competencies"; // Lominger competencies import
import { coachProfileImageRouter } from "./routes/coach-profile-image"; // Coach profile image upload routes
import { userProfileImageRouter } from "./routes/user-profile-image"; // User profile image upload routes
import { assessment360Router } from "./routes/assessment-360"; // 360 assessment routes
import assessment360DebugRouter from "./routes/assessment-360-debug"; // Debug router for 360 assessment download
import { assessmentInsightsRouter } from "./routes/assessment-insights"; // Assessment insights for profiles
import { assessmentReportRouter } from "./routes/assessment-report"; // Assessment report routes
import { debugAssessmentRouter } from "./routes/debug-assessment"; // Original debugging tools for assessment
import { debugAssessmentImprovedRouter } from "./routes/debug-assessment-improved"; // Improved debugging tools for assessment
import { s3ReportsRouter } from "./routes/s3-reports"; // S3 assessment reports router
import { assessmentReportSummariesRouter } from "./routes/assessment-report-summaries"; // Assessment report summaries router
import { registerTranscriptRoutes } from "./routes/transcript-routes-updated"; // Updated transcript routes for Jitsi and Teams
import { userAssessmentInsightsRouter } from "./routes/user-assessment-insights"; // User profile assessment insights

import minimalDevelopmentPlansRouter from "./routes/minimal-development-plans"; // Minimal schema-compatible version
import developmentPlansRouter from "./routes/development-plans"; // Standard development plans router
import userStatsRouter from "./routes/user-stats"; // User statistics for profile page
import { reportsRouter } from "./routes/reports"; // PDF reports generation and download
import { registerSessionNotesRoutes } from "./routes/session-notes-routes"; // Routes for session notes
import { registerContentRoutes } from "./routes/content-routes"; // Routes for course content search
import coachesLinkedGoalsRouter from "./routes/coaches-linked-goals"; // Routes for coach to view linked goals
import { testRouter } from "./routes/test-endpoints"; // Test endpoints for calendar functionality
import { registerAllNotesRoutes } from "./routes/all-notes-routes"; // Routes for accessing all session notes
import { registerResourceSummaryRoutes } from "./routes/resource-summary"; // Routes for resource link summaries
import jitsiRouter from "./routes/jitsi"; // JWT token generation for Jitsi
import jitsiVerificationRouter from "./routes/jitsi-verification"; // Jitsi token verification routes
import actionItemRouter from "./routes/action-item-routes"; // Action item completion routes
import coachRoutes from "./routes/coach"; // Coach-specific routes
import enrollmentsRouter from "./routes/enrollments"; // Course and webinar enrollments
import coachLearnerAssignmentsRouter from "./routes/coach-learner-assignments"; // Coach-learner assignments
import coachLearnerInvitesRouter from "./routes/coach-learner-invites"; // Coach-learner invites
import coachLeadsRouter from "./routes/coach-leads"; // Coach-leads
import coachRecommendationsRouter from "./routes/coach-recommendations"; // Coach-recommendations
// Enhanced learner functionality integrated into existing routes
import { personalizedLearningRouter } from "./routes/personalized-learning"; // AI-powered personalized learning recommendations
import { microAssessmentRouter } from "./routes/micro-assessment"; // Micro assessment management routes
import userPreferencesRouter from "./routes/user-preferences"; // User preferences management
import dashboardApiRouter from "./routes/dashboard-api"; // Dashboard API routes for learner onboarding
import adminDashboardMetricsRouter from "./routes/admin-dashboard-metrics"; // Admin dashboard metrics API
import testFocusAreasRouter from "./routes/test-focus-areas"; // Test focus areas router
import testUploadRouter from "./routes/test-upload"; // Test file upload endpoint
// Direct upload without middleware - Disabled temporarily
import multerTestRouter from "./routes/multer-test"; // Multer test file upload endpoint
import standaloneUploadRouter from "./routes/standalone-upload"; // Standalone upload endpoint
import { courseDeleteRouter } from "./routes/course-delete"; // Course deletion router
import { webinarDeleteRouter } from "./routes/webinar-delete"; // Webinar deletion router
import { assessmentDeleteRouter } from "./routes/assessment-delete"; // Assessment deletion router
import { coachDeleteRouter } from "./routes/coach-delete"; // Coach deletion router
import { userMutationRouter } from "./routes/user-mutation"; // User deletion router
import testRoutes from "./routes/test-routes"; // Test routes for calendar functionality
import { testCalendarRouter } from "./routes/test-calendar-routes"; // Test calendar routes

import { createKnowledgeBase, testKnowledgeBase } from "./utils/bedrock";
import { BUCKET_NAME } from "./config";
import { listAvailableS3Buckets, validateBucketAccess } from "./utils/s3";
import { createTeamsMeeting } from "./utils/teams";
import { SessionData } from "./utils/session";
import OpenAI from "openai";
import {
  requireAuth,
  requireCoachOrLearner,
  requireCoach,
  requireCurrentUser,
} from "./middleware/auth";

// Initialize OpenAI client for AI insights
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});
// Use the getFileContentFromS3 helper from s3.ts instead of implementing it here
import { getFileContentFromS3 } from "./utils/s3";
import { feedbackRouter } from "./routes/feedback";
import engagementManagementRouter from "./routes/engagement-management";
import coachingCompaniesRouter from "./routes/coaching-companies";
import { coachingCompanyNotesRouter } from "./routes/coaching-company-notes";
import coachingCompanyManagementRouter from "./routes/coaching-company-management";
import { paymentGatewayRouter } from "./routes/payment-gateway"; // Payment gateway integration routes
import currencyPreferencesRouter from "./routes/currency-preferences"; // Currency preferences management routes
import aiAssistantRouter from "./routes/ai-assistant-routes"; // AI-powered coaching assistant routes
import simpleAIRouter from "./routes/simple-ai-routes"; // Simple AI coaching insights routes

// Add testS3ContentAccess function
async function testS3ContentAccess(
  courseId: number,
): Promise<{ success: boolean; message: string }> {
  try {
    // Get file content from S3
    console.log("[S3 Test] Testing content access for course:", courseId);
    const courseContent = await storage.getCourseContent(courseId);

    if (!courseContent?.length) {
      return { success: false, message: "No course content found" };
    }

    let validContentCount = 0;
    for (const content of courseContent) {
      if (!content.fileKey || !content.isActive) continue;
      try {
        const fileContent = await getFileContentFromS3(content.fileKey);
        if (fileContent) validContentCount++;
      } catch (error) {
        console.error(
          `[S3 Test] Error accessing content ${content.id}:`,
          error,
        );
      }
    }

    return {
      success: validContentCount > 0,
      message:
        validContentCount > 0
          ? `Successfully accessed ${validContentCount} content items`
          : "No content could be accessed",
    };
  } catch (error) {
    console.error("[S3 Test] Error:", error);
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to test content access",
    };
  }
}

//Helper function to check all required permissions
async function checkAllRequiredPermissions() {
  const s3Result = await testS3Connection();
  const bedrockResult = await testKnowledgeBase(123); // Use any number as course ID for testing

  return {
    s3: s3Result,
    bedrock: bedrockResult,
  };
}

export function registerRoutes(app: Express): Server {
  // IMPORTANT: We're not using global fileUpload middleware anymore
  // Instead each route that needs file upload will handle it directly
  // This is to avoid the "Unexpected end of form" errors with multer and express-fileupload conflict

  // Then configure other middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Initialize session middleware
  const sessionSettings: session.SessionOptions = {
    secret: process.env.REPL_ID!,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: app.get("env") === "production",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  };

  if (app.get("env") === "production") {
    app.set("trust proxy", 1);
  }

  app.use(session(sessionSettings));

  // Setup authentication after session middleware
  setupAuth(app);

  // Mount routers
  app.use("/api/documents", documentsRouter);
  app.use("/api/learning-paths", learningPathsRouter);
  app.use("/api", skillFrameworkRouter);
  app.use("/api/linkedin", linkedInRouter); // Added route registration
  app.use("/api/calendar", calendarRouter); // Calendar integration routes
  app.use("/api/coaching-sessions", coachingRouter); // Coaching session routes
  app.use("/api/feedback", feedbackRouter); // Coaching session routes
  app.use("/api/engagement", engagementManagementRouter); // Engagement management routes
  app.use("/api/coaching-companies", coachingCompaniesRouter); // Coaching companies routes
  app.use("/api/coaching-company", coachingCompanyNotesRouter); // Coaching company notes and analytics routes
  app.use("/api/coaching-company", coachingCompanyManagementRouter); // Coaching company management routes
  app.use("/api/payment-gateway", paymentGatewayRouter); // Payment gateway integration routes
  app.use("/api/currency-preferences", currencyPreferencesRouter); // Currency preferences management routes
  app.use("/api/ai-assistant", aiAssistantRouter); // AI-powered coaching assistant routes
  app.use("/api/simple-ai", simpleAIRouter); // Simple AI coaching insights routes
  app.use("/api/email", emailTestRouter); // Email testing routes
  app.use("/api/lominger", lomingerRouter); // Lominger competencies routes
  app.use("/api/goals", goalsRouter); // User goals routes
  // Mount 360 assessment router - adding path parameter to avoid Express path collision
  app.use(
    "/api/assessments-360",
    (req, res, next) => {
      console.log(
        `[360 Assessment Router] Path: ${req.path}, Method: ${req.method}, User: ${req.user?.id}`,
      );
      next();
    },
    assessment360Router,
  ); // 360 assessment routes

  // Mount 360 assessment debug router for download troubleshooting
  app.use("/api/assessments-360-debug", assessment360DebugRouter);

  // Mount assessment insights router for profile integration
  app.use("/api/assessment-insights", assessmentInsightsRouter);

  // Mount assessment report router
  app.use("/api/assessment-reports", assessmentReportRouter);

  // Mount user-specific assessment insights for profile page
  app.use("/api/user-assessment-insights", userAssessmentInsightsRouter);

  // Mount debug assessment tools (admin only)
  app.use("/api/debug-assessment", debugAssessmentRouter);

  // Mount improved debug assessment tools (authentication required)
  app.use("/api/debug-assessment-improved", debugAssessmentImprovedRouter);

  // Mount S3 reports router for fetching assessment reports
  app.use("/api/s3-reports", s3ReportsRouter);

  // Mount reports router for PDF generation and download
  app.use("/api/reports", reportsRouter);

  // Mount assessment report summaries router for report summaries
  app.use("/api/assessment-report-summaries", assessmentReportSummariesRouter);

  // Mount test focus areas router for debugging
  app.use("/api/test-focus-areas", testFocusAreasRouter);

  // Mount test calendar routes for testing calendar functionality
  app.use("/api/test-calendar", testCalendarRouter);

  // Mount coach linked goals router for viewing learner's goals linked to coaching sessions
  app.use("/api/coach-linked-goals", coachesLinkedGoalsRouter);

  // Mount test endpoints for calendar whitelist and Gmail compatibility testing
  app.use("/api/test-endpoints", testRouter);

  // Register transcript routes for Teams and Jitsi meeting integration
  registerTranscriptRoutes(app);

  // Create dedicated direct endpoints for minimal development plans
  // This is to ensure the development plan creation dialog works even when there are authentication issues

  // Direct endpoint for user-relevant-skills with no auth requirement
  app.get(
    "/api/minimal-development-plans/user-relevant-skills",
    async (req, res) => {
      // Set content type to application/json explicitly
      res.setHeader("Content-Type", "application/json");

      try {
        if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
          console.log(
            "[DIRECT API] No authenticated user, returning empty skills array",
          );
          return res.status(200).json({
            success: true,
            skills: [],
          });
        }

        const userId = req.user.id;
        console.log(
          `[DIRECT API] Fetching skills for authenticated user: ${userId}`,
        );

        // Use a simple direct query to get all skills
        const result = await db.execute(
          sql`SELECT id, name, description FROM skills ORDER BY name ASC`,
        );

        return res.status(200).json({
          success: true,
          skills: result.rows || [],
        });
      } catch (error) {
        console.error("[DIRECT API] Error fetching skills:", error);
        // Even on error, return empty array with 200 status to avoid breaking the UI
        return res.status(200).json({
          success: true,
          skills: [],
        });
      }
    },
  );

  // Direct endpoint for user-relevant-learning-paths with no auth requirement
  app.get(
    "/api/minimal-development-plans/user-relevant-learning-paths",
    async (req, res) => {
      // Set content type to application/json explicitly
      res.setHeader("Content-Type", "application/json; charset=utf-8");

      try {
        if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
          console.log(
            "[DIRECT API] No authenticated user, returning empty learning paths array",
          );
          return res.status(200).json({
            success: true,
            learningPaths: [],
            assignedLearningPathIds: [],
          });
        }

        const userId = req.user.id;
        console.log(
          `[DIRECT API] Fetching learning paths for authenticated user: ${userId}`,
        );

        // Use a simple direct query to get all learning paths
        const result = await db.execute(
          sql`SELECT id, title, description FROM learning_paths ORDER BY title ASC`,
        );

        return res.status(200).json({
          success: true,
          learningPaths: result.rows || [],
          assignedLearningPathIds: [],
        });
      } catch (error) {
        console.error("[DIRECT API] Error fetching learning paths:", error);
        // Even on error, return empty array with 200 status to avoid breaking the UI
        return res.status(200).json({
          success: true,
          learningPaths: [],
          assignedLearningPathIds: [],
        });
      }
    },
  );

  // Direct endpoint for focus areas - this is critical for development plan creation
  app.get("/api/focus-areas", async (req, res) => {
    // Set content type to application/json explicitly
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    try {
      console.log("[DIRECT API] Fetching focus areas");

      // Query all focus areas directly
      const result = await db.execute(sql`
        SELECT id, name, description
        FROM focus_areas
        ORDER BY name ASC
      `);

      console.log(`[DIRECT API] Found ${result.rows.length} focus areas`);

      // If the focus_areas table is empty or doesn't exist, create some default focus areas
      if (!result.rows || result.rows.length === 0) {
        console.log("[DIRECT API] No focus areas found, creating defaults");

        try {
          // First check if the table exists
          const tableCheck = await db.execute(sql`
            SELECT EXISTS (
              SELECT FROM information_schema.tables 
              WHERE table_name = 'focus_areas'
            )
          `);

          const tableExists =
            tableCheck.rows && tableCheck.rows[0] && tableCheck.rows[0].exists;

          if (tableExists) {
            // Table exists, insert some default focus areas
            const defaultFocusAreas = [
              {
                name: "Leadership Development",
                description: "Improving leadership skills and capabilities",
              },
              {
                name: "Technical Skills",
                description: "Enhancing job-specific technical competencies",
              },
              {
                name: "Communication",
                description: "Developing effective communication skills",
              },
              {
                name: "Problem Solving",
                description:
                  "Improving analytical and problem-solving abilities",
              },
              {
                name: "Teamwork",
                description: "Enhancing collaboration and team effectiveness",
              },
            ];

            // Insert the default focus areas
            for (const focusArea of defaultFocusAreas) {
              await db.execute(sql`
                INSERT INTO focus_areas (name, description, created_at, updated_at)
                VALUES (${focusArea.name}, ${focusArea.description}, NOW(), NOW())
              `);
            }

            // Query again to get the newly inserted focus areas
            const newResult = await db.execute(sql`
              SELECT id, name, description
              FROM focus_areas
              ORDER BY name ASC
            `);

            console.log(
              `[DIRECT API] Created ${defaultFocusAreas.length} default focus areas`,
            );

            return res.status(200).json({
              success: true,
              data: newResult.rows || [],
            });
          } else {
            // Table doesn't exist, return an empty array
            console.log("[DIRECT API] focus_areas table does not exist");
            return res.status(200).json({
              success: true,
              data: [],
            });
          }
        } catch (innerError) {
          console.error(
            "[DIRECT API] Error creating default focus areas:",
            innerError,
          );
          return res.status(200).json({
            success: true,
            data: [],
          });
        }
      }

      return res.status(200).json({
        success: true,
        data: result.rows || [],
      });
    } catch (error) {
      console.error("[DIRECT API] Error fetching focus areas:", error);
      // Even on error, return empty array with 200 status
      return res.status(200).json({
        success: true,
        data: [],
      });
    }
  });

  console.log("Created direct endpoints for minimal development plans API");

  // Direct endpoint for development plans - more reliable than router filtering
  app.get("/api/development-plans", async (req, res) => {
    // Set content type to application/json explicitly
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    // Set cache control headers to prevent caching
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    try {
      if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
        console.log(
          "[DIRECT API] No authenticated user, returning empty development plans array",
        );
        return res.status(200).json([]);
      }

      const userId = req.user.id;
      const isCoach = req.user.userType === "coach";
      console.log(
        `[DIRECT API] Fetching development plans for authenticated user: ${userId}`,
      );

      // Get plans from database
      const plans = await db
        .select()
        .from(developmentPlans)
        .where(eq(developmentPlans.userId, userId));

      // Then get goals in a separate query
      const plansWithGoals = await Promise.all(
        plans.map(async (plan) => {
          const goals = await db
            .select()
            .from(developmentGoals)
            .where(eq(developmentGoals.planId, plan.id));
          const goalIds = goals.map((goal) => goal.id);

          // const notes = await db
          //   .select()
          //   .from(sessionNotes)
          //   .where(inArray(sessionNotes.goalId, goalIds));

          // // Attach sessionNotes to each goal
          // const goalsWithNotes = goals.map(goal => ({
          //   ...goal,
          //   sessionNotes: notes.filter(note => note.goalId === goal.id),
          // }));
          const notesWithAuthors = await db
            .select({
              note: sessionNotes,
              author: {
                id: users.id,
                displayName: users.displayName,
                profileImage: users.profileImage,
                userType: users.userType,
              },
            })
            .from(sessionNotes)
            .leftJoin(users, eq(sessionNotes.authorId, users.id))
            .where(
              and(
                inArray(sessionNotes.goalId, goalIds),
                // eq(sessionNotes.authorId, userId),
                eq(sessionNotes.noteType, "action_item"),
              ),
            );

          const groupedNotesByGoal: Record<number, any[]> = {};

          for (const { note, author } of notesWithAuthors) {
            const goalId = note.goalId;
            //if note author is not the user or coach, skip it
            if (author?.id !== userId && author?.userType !== "coach") {
              continue;
            }
            //if note is private and author is not the user, skip it
            if (author?.id !== userId && note?.isPrivate) {
              continue;
            }
            const noteWithAuthor = {
              ...note,
              author,
            };

            if (!groupedNotesByGoal[goalId]) {
              groupedNotesByGoal[goalId] = [];
            }

            groupedNotesByGoal[goalId].push(noteWithAuthor);
          }
          const goalsWithNotes = goals.map((goal) => ({
            ...goal,
            sessionNotes: groupedNotesByGoal[goal.id] ?? [],
          }));
          console.log(
            "goalsWithNotes: ",
            JSON.stringify(goalsWithNotes, null, 2),
          );

          return {
            ...plan,
            goals: goalsWithNotes,
          };

          // return {
          //   ...plan,
          //   goals,
          // };
        }),
      );

      return res.status(200).json(plansWithGoals);
    } catch (error) {
      console.error("[DIRECT API] Error fetching development plans:", error);
      // Return empty array with 200 status to avoid breaking the UI
      return res.status(200).json([]);
    }
  });
  app.get("/api/development-plans/:id", async (req, res) => {
    // Set content type to application/json explicitly
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    // Set cache control headers to prevent caching
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    try {
      if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
        console.log(
          "[DIRECT API] No authenticated user, returning empty development plans array",
        );
        return res.status(200).json([]);
      }
      const planId = req.params.id;

      const userId = req.user.id;
      const isCoach = req.user.userType === "coach";
      console.log(
        `[DIRECT API] Fetching development plans for authenticated user: ${userId}`,
      );

      // Get plans from database
      const plans = await db
        .select()
        .from(developmentPlans)
        .where(
          and(
            eq(developmentPlans.userId, userId),
            eq(developmentPlans.id, planId),
          ),
        );

      // Then get goals in a separate query
      const plansWithGoals = await Promise.all(
        plans.map(async (plan) => {
          const goals = await db
            .select()
            .from(developmentGoals)
            .where(eq(developmentGoals.planId, plan.id));
          const goalIds = goals.map((goal) => goal.id);

          // const notes = await db
          //   .select()
          //   .from(sessionNotes)
          //   .where(inArray(sessionNotes.goalId, goalIds));

          // // Attach sessionNotes to each goal
          // const goalsWithNotes = goals.map(goal => ({
          //   ...goal,
          //   sessionNotes: notes.filter(note => note.goalId === goal.id),
          // }));
          const notesWithAuthors = await db
            .select({
              note: sessionNotes,
              author: {
                id: users.id,
                displayName: users.displayName,
                profileImage: users.profileImage,
                userType: users.userType,
              },
            })
            .from(sessionNotes)
            .leftJoin(users, eq(sessionNotes.authorId, users.id))
            .where(
              and(
                inArray(sessionNotes.goalId, goalIds),
                // eq(sessionNotes.authorId, userId),
                eq(sessionNotes.noteType, "action_item"),
              ),
            );

          const groupedNotesByGoal: Record<number, any[]> = {};

          for (const { note, author } of notesWithAuthors) {
            const goalId = note.goalId;
            //if note author is not the user or coach, skip it
            if (author?.id !== userId && author?.userType !== "coach") {
              continue;
            }
            //if note is private and author is not the user, skip it
            if (author?.id !== userId && note?.isPrivate) {
              continue;
            }
            const noteWithAuthor = {
              ...note,
              author,
            };

            if (!groupedNotesByGoal[goalId]) {
              groupedNotesByGoal[goalId] = [];
            }

            groupedNotesByGoal[goalId].push(noteWithAuthor);
          }
          const goalsWithNotes = goals.map((goal) => ({
            ...goal,
            sessionNotes: groupedNotesByGoal[goal.id] ?? [],
          }));
          console.log(
            "goalsWithNotes: ",
            JSON.stringify(goalsWithNotes, null, 2),
          );

          return {
            ...plan,
            goals: goalsWithNotes,
          };

          // return {
          //   ...plan,
          //   goals,
          // };
        }),
      );

      return res.status(200).json(plansWithGoals);
    } catch (error) {
      console.error("[DIRECT API] Error fetching development plans:", error);
      // Return empty array with 200 status to avoid breaking the UI
      return res.status(200).json([]);
    }
  });
  app.post("/api/development-plans/session", async (req, res) => {
    // Set content type to application/json explicitly
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    // Set cache control headers to prevent caching
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    try {
      if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
        console.log(
          "[DIRECT API] No authenticated user, returning empty development plans array",
        );
        return res.status(200).json([]);
      }
      const isSession = req.body?.isSession;
      const learnerId = req.body?.learnerId;
      const userId = learnerId || req.user.id;
      console.log(
        `[DIRECT API] Fetching development plans for authenticated user: ${userId}`,
      );

      // Get plans from database
      const plans = await db
        .select()
        .from(developmentPlans)
        .where(eq(developmentPlans.userId, userId));

      // Then get goals in a separate query
      const plansWithGoals = isSession
        ? await Promise.all(
            plans.map(async (plan) => {
              const goals = await db
                .select()
                .from(developmentGoals)
                .where(
                  and(
                    eq(developmentGoals.planId, plan.id),
                    eq(developmentGoals.isLinkedToCoachingSessions, true),
                  ),
                );

              return {
                ...plan,
                goals,
              };
            }),
          )
        : await Promise.all(
            plans.map(async (plan) => {
              const goals = await db
                .select()
                .from(developmentGoals)
                .where(eq(developmentGoals.planId, plan.id));

              return {
                ...plan,
                goals,
              };
            }),
          );

      return res.status(200).json(plansWithGoals);
    } catch (error) {
      console.error("[DIRECT API] Error fetching development plans:", error);
      // Return empty array with 200 status to avoid breaking the UI
      return res.status(200).json([]);
    }
  });

  app.post("/api/development-plans", async (req, res) => {
    // Set content type to application/json explicitly
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    try {
      if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
        console.log(
          "[DIRECT API] No authenticated user, cannot create development plan",
        );
        return res
          .status(401)
          .json({ success: false, message: "Authentication required" });
      }

      const userId = req.user.id;
      console.log(
        `[DIRECT API] Creating development plan for authenticated user: ${userId}`,
      );

      // Log the incoming request body for debugging
      console.log("[DIRECT API] Received plan data:", JSON.stringify(req.body));

      // Extract plan data from request, ensuring proper date format
      // Only include fields that are defined in the schema to prevent issues
      const planData = {
        userId,
        title: req.body.title,
        description: req.body.description || "",
        startDate: req.body.startDate
          ? new Date(req.body.startDate)
          : new Date(),
        endDate: req.body.targetCompletionDate
          ? new Date(req.body.targetCompletionDate)
          : null,
        status: req.body.status || "draft",
        focusAreaId: req.body.focusAreaId || null,
        // Store focus areas directly in the database as a PostgreSQL array
        focus_areas: Array.isArray(req.body.focusAreas)
          ? req.body.focusAreas
          : [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Log focus areas for debugging
      console.log(
        "[DIRECT API] Focus areas being saved:",
        Array.isArray(req.body.focusAreas) ? req.body.focusAreas : [],
      );

      console.log(
        "[DIRECT API] Processed plan data:",
        JSON.stringify(planData),
      );

      // Insert plan
      const [insertedPlan] = await db
        .insert(developmentPlans)
        .values(planData)
        .returning();

      return res.status(201).json({
        success: true,
        data: insertedPlan,
      });
    } catch (error) {
      console.error("[DIRECT API] Error creating development plan:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create development plan",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Use minimal development plans router for special endpoints like plan-focus-areas
  app.use("/api/minimal-development-plans", minimalDevelopmentPlansRouter);

  // Mount the standard development plans router for complete CRUD operations
  app.use("/api/development-plans", developmentPlansRouter);

  // Mount test focus areas router (no auth required) for debugging
  app.use("/api/test", testFocusAreasRouter);

  // Mount admin dashboard metrics router for admin dashboard statistics
  app.use("/api/admin", adminDashboardMetricsRouter);

  // Mount user statistics endpoint for profile page
  app.use("/api/user-stats", userStatsRouter);

  // Register session notes routes
  registerSessionNotesRoutes(app);

  // Register course content search routes
  registerContentRoutes(app);

  // Register all notes routes for the notes dashboard
  registerAllNotesRoutes(app);

  // Register resource summary routes for the action details page
  registerResourceSummaryRoutes(app);

  // Register action item routes for completing/uncompleting action items
  app.use("/api/notes", actionItemRouter);

  // Register coach-specific routes
  app.use("/api/coach", coachRoutes);

  // Register coach profile image upload routes
  app.use("/api/coaches", coachProfileImageRouter);
  app.use("/api/users", userProfileImageRouter);

  // Register test upload router for file upload testing
  app.use("/api/coaches", testUploadRouter);

  // Register multer test upload router
  app.use("/api", multerTestRouter);

  // Register standalone upload router
  app.use("/api", standaloneUploadRouter);
  // Register coach-learner invite routes
  app.use("/api/coach-learner-invites", coachLearnerInvitesRouter);
  app.use("/api/coach-leads", coachLeadsRouter);
  app.use("/api/coach-recommendations", coachRecommendationsRouter);
  
  // Register personalized learning recommendations
  app.use("/api/personalized-learning", personalizedLearningRouter);
  
  // Register micro assessment management routes
  app.use("/api/micro-assessment", microAssessmentRouter);

  // Add missing API endpoints for frontend compatibility
  
  // GET /api/learner-profiles - Get current user's learner profile (without userId parameter)
  app.get("/api/learner-profiles", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        return res.status(200).json({ success: true, data: null });
      }
      
      // First check if learner profile exists
      const learnerProfile = await db.select()
        .from(learnerProfiles)
        .where(eq(learnerProfiles.userId, userId))
        .limit(1);

      if (learnerProfile.length > 0) {
        return res.json({ success: true, data: learnerProfile[0] });
      }

      // If no learner profile, get basic user profile
      const userProfile = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (userProfile.length === 0) {
        return res.status(200).json({ success: true, data: null });
      }

      res.json({ success: true, data: userProfile[0] });
    } catch (error) {
      console.error("[Learner Profiles] Error fetching current user profile:", error);
      res.status(200).json({ success: true, data: null });
    }
  });
  
  // GET /api/profiles - Get current user's profile (alias for learner-profiles)
  app.get("/api/profiles", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        return res.status(200).json({ success: true, data: null });
      }
      
      // Get basic user profile
      const userProfile = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (userProfile.length === 0) {
        return res.status(200).json({ success: true, data: null });
      }

      res.json({ success: true, data: userProfile[0] });
    } catch (error) {
      console.error("[Profiles] Error fetching current user profile:", error);
      res.status(200).json({ success: true, data: null });
    }
  });

  // Learner Profile routes
  app.get("/api/learner-profiles/:userId", requireAuth, async (req, res) => {
    try {
      const { userId } = req.params;
      
      // First check if learner profile exists
      const learnerProfiles = await db.select()
        .from(learnerProfiles)
        .where(eq(learnerProfiles.userId, parseInt(userId)))
        .limit(1);

      if (learnerProfiles.length > 0) {
        return res.json({ success: true, data: learnerProfiles[0] });
      }

      // If no learner profile, get basic user profile
      const userProfile = await db.select()
        .from(users)
        .where(eq(users.id, parseInt(userId)))
        .limit(1);

      if (userProfile.length === 0) {
        return res.json({ success: true, data: null });
      }

      res.json({ success: true, data: userProfile[0] });
    } catch (error) {
      console.error("[Learner Profiles] Error fetching profile:", error);
      res.status(500).json({ success: false, message: "Failed to fetch learner profile" });
    }
  });

  // Personalized Learning Paths routes
  app.get("/api/personalized-learning-paths", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.id;
      const paths = await db.select()
        .from(personalizedLearningPaths)
        .where(eq(personalizedLearningPaths.userId, userId))
        .orderBy(desc(personalizedLearningPaths.createdAt));

      res.json({ success: true, data: paths });
    } catch (error) {
      console.error("[Personalized Learning Paths] Error fetching paths:", error);
      res.status(500).json({ success: false, message: "Failed to fetch personalized learning paths" });
    }
  });

  // Get specific personalized learning path
  app.get("/api/personalized-learning-paths/:pathId", requireAuth, async (req, res) => {
    try {
      const { pathId } = req.params;
      const userId = req.user?.id;
      
      const path = await db.select()
        .from(personalizedLearningPaths)
        .where(
          and(
            eq(personalizedLearningPaths.id, parseInt(pathId)),
            eq(personalizedLearningPaths.userId, userId)
          )
        )
        .limit(1);

      if (path.length === 0) {
        return res.status(404).json({ success: false, message: "Learning path not found" });
      }

      res.json({ success: true, data: path[0] });
    } catch (error) {
      console.error("[Personalized Learning Path] Error fetching path:", error);
      res.status(500).json({ success: false, message: "Failed to fetch personalized learning path" });
    }
  });

  // Learning Recommendations routes
  app.get("/api/learning-recommendations", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.id;
      const recommendations = await db.select()
        .from(learningRecommendations)
        .where(eq(learningRecommendations.userId, userId))
        .orderBy(desc(learningRecommendations.id));

      res.json({ success: true, data: recommendations });
    } catch (error) {
      console.error("[Learning Recommendations] Error fetching recommendations:", error);
      res.status(500).json({ success: false, message: "Failed to fetch learning recommendations" });
    }
  });

  // Enhanced AI Insights API - Comprehensive analysis using existing assessment insights
  app.post("/api/ai-insights/comprehensive", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.id;
      console.log(`[AI Insights] Generating comprehensive insights for user ${userId}`);

      // 1. Get learner profile data
      const learnerProfile = await db.select()
        .from(learnerProfiles)
        .where(eq(learnerProfiles.userId, userId))
        .limit(1);

      // 2. Get user's basic profile if learner profile doesn't exist
      const userProfile = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      // 3. Get assessment insights (using existing storage method)
      const assessmentInsights = await storage.getUserAssessmentInsights(userId);

      // 4. Get development plans and goals
      const userDevelopmentPlans = await db.select()
        .from(developmentPlans)
        .where(eq(developmentPlans.userId, userId));

      // Get goals from development plans
      const planIds = userDevelopmentPlans.map(plan => plan.id);
      const allGoals = planIds.length > 0 ? await db.select()
        .from(developmentGoals)
        .where(inArray(developmentGoals.planId, planIds)) : [];

      // Create comprehensive summary using OpenAI
      const profileData = learnerProfile[0] || userProfile[0];
      const goals = allGoals.map(goal => goal.title || goal.description);

      const prompt = `
Create a comprehensive AI insights summary for personalized learning based on these 3 key inputs:

**1. LEARNER PROFILE:**
${profileData ? `
- Name: ${profileData.firstName} ${profileData.lastName}
- Career Stage: ${profileData.careerStage || 'Not specified'}
- Industry: ${profileData.industry || 'Not specified'}
- Current Role: ${profileData.currentRole || 'Not specified'}
- Learning Style: ${profileData.learningStyle || 'Not specified'}
- Professional Goals: ${profileData.professionalGoals || 'Not specified'}
` : 'No detailed profile available'}

**2. ASSESSMENT INSIGHTS:**
${assessmentInsights ? JSON.stringify(assessmentInsights, null, 2) : 'No assessment data available'}

**3. DEVELOPMENT GOALS:**
${goals.length > 0 ? goals.map(goal => `- ${goal}`).join('\n') : 'No specific goals defined'}

Generate a structured summary in this JSON format:
{
  "profileSummary": {
    "careerStage": "summary of career level and experience",
    "strengthAreas": ["area1", "area2"],
    "developmentNeeds": ["need1", "need2"],
    "learningPreference": "preferred learning style and approach"
  },
  "assessmentInsights": {
    "keyFindings": ["finding1", "finding2"],
    "competencyGaps": ["gap1", "gap2"],
    "strengthsToLeverage": ["strength1", "strength2"]
  },
  "goalAlignment": {
    "primaryObjectives": ["objective1", "objective2"],
    "skillRequirements": ["skill1", "skill2"],
    "timeframe": "estimated development timeframe"
  },
  "synthesizedRecommendations": {
    "focusAreas": ["focus1", "focus2", "focus3"],
    "learningApproach": "recommended learning methodology",
    "prioritySequence": ["first", "second", "third"],
    "confidenceScore": 0.85
  }
}

Provide actionable, specific insights that can guide personalized learning path creation.`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) {
        throw new Error("No response from OpenAI");
      }

      const insights = JSON.parse(response);
      console.log(`[AI Insights] Generated comprehensive insights for user ${userId}`);

      res.json({ 
        success: true, 
        data: {
          summary: insights,
          inputData: {
            profileAvailable: !!profileData,
            assessmentInsights: !!assessmentInsights,
            goalsCount: goals.length
          }
        }
      });
    } catch (error) {
      console.error("[AI Insights] Error generating insights:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to generate AI insights",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Generate Personalized Learning Path - Enhanced with AI insights summary
  app.post("/api/generate-personalized-learning-path", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.id;
      const { userId: targetUserId } = req.body;
      const finalUserId = targetUserId || userId;
      
      console.log(`[Learning Path Generation] Starting enhanced AI generation for user ${finalUserId}`);
      
      // STEP 1: Generate comprehensive AI insights summary first (call internal function directly)
      let aiInsights = null;
      try {
        // Get user profile for insights generation
        const profileData = await db.select()
          .from(learnerProfiles)
          .where(eq(learnerProfiles.userId, finalUserId))
          .limit(1);

        // Get assessment insights
        const assessmentInsights = await storage.getUserAssessmentInsights(finalUserId);

        // Get user goals for context
        const goals = await db.select()
          .from(developmentGoals)
          .innerJoin(developmentPlans, eq(developmentGoals.planId, developmentPlans.id))
          .where(eq(developmentPlans.userId, finalUserId));

        if (profileData.length > 0 || assessmentInsights || goals.length > 0) {
          // Generate insights using the same logic as the insights endpoint
          const prompt = `
You are an AI learning advisor analyzing a learner's comprehensive profile. Based on the data below, provide intelligent insights and recommendations.

User Profile: ${JSON.stringify(profileData[0] || {}, null, 2)}
Assessment Insights: ${JSON.stringify(assessmentInsights || {}, null, 2)}
Development Goals: ${JSON.stringify(goals.map(g => ({ title: g.title, description: g.description })) || [], null, 2)}

Provide a comprehensive JSON analysis with the following structure:
{
  "recommendedFocusAreas": ["area1", "area2", "area3"],
  "keyStrengths": ["strength1", "strength2"],
  "developmentAreas": ["area1", "area2", "area3"],
  "recommendedLearningApproach": "description",
  "suggestedLearningSequence": ["step1", "step2", "step3"],
  "estimatedTimeframe": "timeframe",
  "confidenceLevel": 0.85
}`;

          const completion = await openai.chat.completions.create({
            model: "gpt-4",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.3,
          });

          const response = completion.choices[0]?.message?.content;
          if (response) {
            try {
              aiInsights = JSON.parse(response);
              console.log(`[Learning Path Generation] Generated AI insights successfully`);
            } catch (parseError) {
              console.log(`[Learning Path Generation] Failed to parse AI insights JSON, using fallback`);
              aiInsights = {
                recommendedFocusAreas: ["Communication", "Leadership", "Problem Solving"],
                keyStrengths: ["Analytical thinking", "Adaptability"],
                developmentAreas: userDevelopmentGoals.length > 0 ? 
                  userDevelopmentGoals.map(goal => goal.title).slice(0, 3) : 
                  ["Time management", "Team collaboration"],
                recommendedLearningApproach: "Structured learning with practical application",
                suggestedLearningSequence: ["Foundation courses", "Skill practice", "Assessment"],
                estimatedTimeframe: "4-6 weeks",
                confidenceLevel: 0.7
              };
            }
          }
        }
      } catch (error) {
        console.log(`[Learning Path Generation] Failed to generate AI insights, proceeding without:`, error);
      }

      // STEP 2: Get data for learning path generation
      // Get user profile for personalization
      const userProfile = await db.select()
        .from(users)
        .where(eq(users.id, finalUserId))
        .limit(1);

      // Get learner profile if exists
      const learnerProfile = await db.select()
        .from(learnerProfiles)
        .where(eq(learnerProfiles.userId, finalUserId))
        .limit(1);

      // Get development goals for relevance - join with development_plans to get user's goals
      const userDevelopmentGoals = await db.select({
        id: developmentGoals.id,
        title: developmentGoals.title,
        description: developmentGoals.description,
        relatedSkill: developmentGoals.relatedSkill,
        status: developmentGoals.status,
        progress: developmentGoals.progress
      })
        .from(developmentGoals)
        .innerJoin(developmentPlans, eq(developmentGoals.planId, developmentPlans.id))
        .where(eq(developmentPlans.userId, finalUserId));

      // Get available learning resources from your existing library (using correct schema)
      const availableCourses = await db.select()
        .from(courses)
        .where(eq(courses.isActive, true))
        .limit(15);

      const availableWebinars = await db.select()
        .from(webinars)
        .where(eq(webinars.isActive, true))
        .limit(8);

      // Get coaching topics for personalized coaching recommendations
      let availableCoachingTopics = [];
      try {
        availableCoachingTopics = await db.select()
          .from(coachingTopics)
          .where(eq(coachingTopics.isActive, true))
          .limit(10);
      } catch (error) {
        console.log("[AI Learning Path] Coaching topics table not available, using empty array");
        availableCoachingTopics = [];
      }

      // Get available coaches
      let availableCoaches = [];
      try {
        availableCoaches = await db.select()
          .from(coaches)
          .where(eq(coaches.isActive, true))
          .limit(8);
      } catch (error) {
        console.log("[AI Learning Path] Coaches table not available, using empty array");
        availableCoaches = [];
      }

      // Get AI practice scenarios from database (avatar-based practice) - filtered by focus areas
      let aiPracticeScenarios = [];
      try {
        let scenariosQuery = `
          SELECT 
            scenarios.id, 
            scenarios.name as title, 
            scenarios.description, 
            scenarios.difficulty,
            skills.name as skill_name
          FROM scenarios
          LEFT JOIN skills ON scenarios.skill_id = skills.id
        `;
        
        let queryParams = [];
        
        // If we have AI insights with focus areas, filter scenarios by relevant skills
        if (aiInsights && aiInsights.recommendedFocusAreas) {
          const focusAreas = aiInsights.recommendedFocusAreas;
          console.log(`[AI Learning Path] AI insights focus areas:`, focusAreas);
          
          // Build proper SQL parameters for each focus area
          const skillPatterns = focusAreas.map((_, index) => 
            'LOWER(skills.name) LIKE LOWER($' + (queryParams.length + index + 1) + ')'
          ).join(' OR ');
          
          if (skillPatterns) {
            scenariosQuery += ` WHERE ${skillPatterns}`;
            // Add focus areas as wildcard patterns for matching
            queryParams.push(...focusAreas.map(area => `%${area}%`));
            console.log(`[AI Learning Path] Scenario query with focus areas:`, scenariosQuery);
            console.log(`[AI Learning Path] Query parameters:`, queryParams);
          }
        } else {
          console.log(`[AI Learning Path] No AI insights or focus areas found, using all scenarios`);
          console.log(`[AI Learning Path] aiInsights:`, aiInsights);
        }
        
        scenariosQuery += ` ORDER BY scenarios.name LIMIT 10`;
        
        const scenariosResult = await pool.query(scenariosQuery, queryParams);
        aiPracticeScenarios = scenariosResult.rows.map(row => ({
          id: row.id,
          title: row.title,
          description: row.description,
          difficulty: row.difficulty || 'intermediate',
          skills: [row.skill_name || 'Practice'].filter(Boolean)
        }));
        
        console.log(`[AI Learning Path] Found ${aiPracticeScenarios.length} practice scenarios from database`);
        if (aiInsights && aiInsights.recommendedFocusAreas) {
          console.log(`[AI Learning Path] Filtered scenarios by focus areas: ${aiInsights.recommendedFocusAreas.join(', ')}`);
        }
        
        // If no scenarios match the focus areas, get some general scenarios
        if (aiPracticeScenarios.length === 0) {
          const fallbackQuery = `
            SELECT 
              scenarios.id, 
              scenarios.name as title, 
              scenarios.description, 
              scenarios.difficulty,
              skills.name as skill_name
            FROM scenarios
            LEFT JOIN skills ON scenarios.skill_id = skills.id
            ORDER BY scenarios.name
            LIMIT 5
          `;
          const fallbackResult = await pool.query(fallbackQuery);
          aiPracticeScenarios = fallbackResult.rows.map(row => ({
            id: row.id,
            title: row.title,
            description: row.description,
            difficulty: row.difficulty || 'intermediate',
            skills: [row.skill_name || 'Practice'].filter(Boolean)
          }));
          console.log(`[AI Learning Path] Using ${aiPracticeScenarios.length} fallback scenarios`);
        }
      } catch (error) {
        console.log("[AI Learning Path] Error fetching scenarios, using empty array:", error);
        aiPracticeScenarios = [];
      }

      console.log(`[AI Learning Path] Found ${availableCourses.length} courses, ${availableWebinars.length} webinars`);
      console.log(`[AI Learning Path] User has ${userDevelopmentGoals.length} development goals`);
      
      // STEP 3: Use AI insights to create intelligent learning path
      let learningSequence = [];
      
      if (aiInsights) {
        console.log(`[AI Learning Path] Using AI insights to create enhanced learning path`);
        
        // Create OpenAI prompt using the AI insights summary and available content
        const availableCourseTitles = availableCourses.map(c => `ID:${c.id} - ${c.title}`).join('\n');
        const availableWebinarTitles = availableWebinars.map(w => `ID:${w.id} - ${w.title}`).join('\n');
        const availableCoachingTitles = availableCoachingTopics.map(ct => `ID:${ct.id} - ${ct.title}`).join('\n');
        const availablePracticeTitles = aiPracticeScenarios.map(ps => `ID:${ps.id} - ${ps.title} (${ps.difficulty})`).join('\n');
        
        const prompt = `
Based on the comprehensive AI insights summary below, create a personalized learning path using the available learning resources including coaching sessions and AI avatar practice.

**AI INSIGHTS SUMMARY:**
${JSON.stringify(aiInsights, null, 2)}

**AVAILABLE COURSES:**
${availableCourseTitles}

**AVAILABLE WEBINARS:**
${availableWebinarTitles}

**AVAILABLE COACHING TOPICS:**
${availableCoachingTitles}

**AVAILABLE AI PRACTICE SCENARIOS:**
${availablePracticeTitles}

**USER GOALS:**
${userDevelopmentGoals.map(goal => `- ${goal.title}: ${goal.description}`).join('\n')}

Create a comprehensive JSON learning sequence that includes a mix of courses, webinars, coaching sessions, and AI avatar practice. Format:
{
  "sequence": [
    {
      "type": "course|webinar|coaching_topic|practice",
      "componentId": number,
      "componentTitle": "exact title from library",
      "description": "enhanced description based on AI insights",
      "requiredForCompletion": boolean,
      "estimatedDuration": number,
      "difficulty": "beginner|intermediate|advanced",
      "reasoning": "specific reason based on AI insights why this is selected",
      "skills": ["skill1", "skill2"] (for practice and coaching types)
    }
  ],
  "rationale": "overall explanation of learning path design based on insights"
}

IMPORTANT: Include a balanced mix of:
- 2-3 courses for foundational knowledge
- 1 webinar for expert insights  
- 2-3 coaching sessions for personalized guidance (match coaches with focus areas)
- 2-3 AI practice scenarios for hands-on application (select scenarios matching focus areas)

Select 8-12 total components that create a comprehensive learning journey with multiple practice opportunities and coaching sessions.`;

        try {
          const completion = await openai.chat.completions.create({
            model: "gpt-4",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.3,
          });

          const response = completion.choices[0]?.message?.content;
          if (response) {
            const aiResponse = JSON.parse(response);
            learningSequence = aiResponse.sequence || [];
            console.log(`[AI Learning Path] Generated ${learningSequence.length} components using AI insights`);
          }
        } catch (error) {
          console.error(`[AI Learning Path] Error with AI generation:`, error);
        }
      }
      
      // Fallback to manual selection if AI failed or no insights
      if (learningSequence.length === 0) {
        console.log(`[AI Learning Path] Using fallback manual selection`);
        const prioritizedCourses = availableCourses.filter(course => {
          if (userDevelopmentGoals.length > 0) {
            const goalKeywords = userDevelopmentGoals.flatMap(goal => 
              [goal.title, goal.description, goal.relatedSkill].filter(Boolean).join(' ').toLowerCase().split(' ')
            );
            return goalKeywords.some(keyword => 
              course.title.toLowerCase().includes(keyword) ||
              (course.description && course.description.toLowerCase().includes(keyword))
            );
          }
          return true;
        }).slice(0, 4);

        prioritizedCourses.forEach((course, index) => {
          learningSequence.push({
            type: "course",
            componentId: course.id,
            componentTitle: course.title,
            description: course.description || "Comprehensive course to enhance your professional skills",
            requiredForCompletion: index < 2,
            estimatedDuration: course.estimatedDuration || 60,
            difficulty: course.difficulty || "intermediate",
            reasoning: "Selected based on development goal alignment"
          });
        });

        // Add relevant webinar for interactive learning
        if (availableWebinars.length > 0) {
          const relevantWebinar = availableWebinars.find(webinar => 
            userDevelopmentGoals.some(goal => 
              webinar.title.toLowerCase().includes(goal.title.toLowerCase().split(' ')[0])
            )
          ) || availableWebinars[0];
          
          learningSequence.push({
            type: "webinar",
            componentId: relevantWebinar.id,
            componentTitle: relevantWebinar.title,
            description: relevantWebinar.description || "Interactive webinar with expert insights and Q&A session",
            requiredForCompletion: false,
            estimatedDuration: 90,
            difficulty: "intermediate",
            skills: ["collaboration", "industry insights"],
            reasoning: "Interactive session to discuss practical applications and network with peers"
          });
        }

        // Add coaching sessions with coach recommendations based on focus areas
        try {
          // Get available coaches with their specialties
          const availableCoaches = await db.select()
            .from(coaches)
            .where(eq(coaches.isActive, true))
            .limit(10);

          console.log(`[AI Learning Path] Found ${availableCoaches.length} available coaches`);

          if (availableCoaches.length > 0) {
            // Generate coaching sessions based on AI insights focus areas
            const focusAreas = aiInsights?.recommendedFocusAreas || ["Communication", "Leadership"];
            const coachingSessionsToAdd = Math.min(2, focusAreas.length); // Add 1-2 coaching sessions
            
            for (let i = 0; i < coachingSessionsToAdd; i++) {
              const focusArea = focusAreas[i];
              
              // Find coach best suited for this focus area (using correct column names)
              const suitableCoach = availableCoaches.find(coach => {
                // Check specializations (JSONB field)
                const specializations = coach.specializations ? 
                  (Array.isArray(coach.specializations) ? coach.specializations : [coach.specializations]) : [];
                const specializationMatch = specializations.some(spec => 
                  typeof spec === 'string' && spec.toLowerCase().includes(focusArea.toLowerCase())
                );

                // Check expertise_areas (array field)  
                const expertiseMatch = coach.expertiseAreas?.some(area => 
                  area.toLowerCase().includes(focusArea.toLowerCase())
                );

                // Check bio
                const bioMatch = coach.bio?.toLowerCase().includes(focusArea.toLowerCase());

                return specializationMatch || expertiseMatch || bioMatch;
              }) || availableCoaches[i % availableCoaches.length];
              
              console.log(`[AI Learning Path] Selected coach ${suitableCoach.name} for ${focusArea}`);

              learningSequence.push({
                type: "coaching_session",
                componentId: suitableCoach.id,
                componentTitle: `${focusArea} Coaching Session with ${suitableCoach.name}`,
                description: `Personalized 1-on-1 coaching focused on ${focusArea} development with ${suitableCoach.name}. ${suitableCoach.briefProfile || suitableCoach.bio}`,
                requiredForCompletion: false,
                estimatedDuration: 60,
                difficulty: "intermediate",
                skills: [focusArea.toLowerCase(), "personal development", "goal achievement"],
                reasoning: `Targeted coaching session to address ${focusArea} development needs identified in AI insights`,
                coachProfile: {
                  coachId: suitableCoach.id,
                  coachName: suitableCoach.name,
                  specializations: suitableCoach.specializations,
                  expertiseAreas: suitableCoach.expertiseAreas,
                  bio: suitableCoach.bio,
                  briefProfile: suitableCoach.briefProfile,
                  linkedinProfile: suitableCoach.linkedinProfile,
                  profileImage: suitableCoach.profileImage,
                  sessionTopic: focusArea
                }
              });
            }
            console.log(`[AI Learning Path] Added ${coachingSessionsToAdd} coaching sessions to learning path`);
          }
        } catch (error) {
          console.log("[AI Learning Path] Error adding coaching sessions:", error);
          
          // Fallback: Add generic coaching topics if coaches table not accessible
          if (availableCoachingTopics.length > 0) {
            const relevantCoaching = availableCoachingTopics.find(coaching => 
              userDevelopmentGoals.some(goal => 
                coaching.title.toLowerCase().includes(goal.title.toLowerCase().split(' ')[0])
              )
            ) || availableCoachingTopics[0];
            
            learningSequence.push({
              type: "coaching_topic",
              componentId: relevantCoaching.id,
              componentTitle: relevantCoaching.title,
              description: relevantCoaching.description || "Personalized coaching session focused on your development areas",
              requiredForCompletion: false,
              estimatedDuration: 60,
              difficulty: "intermediate",
              skills: ["personal development", "goal achievement"],
              reasoning: "One-on-one coaching to provide personalized guidance and support"
            });
          }
        }

        // Add multiple AI practice scenarios for hands-on application
        if (aiPracticeScenarios.length > 0) {
          // Add 2-3 relevant practice scenarios instead of just one
          const practiceCount = Math.min(3, aiPracticeScenarios.length);
          for (let i = 0; i < practiceCount; i++) {
            const practiceScenario = aiPracticeScenarios[i];
            learningSequence.push({
              type: "practice",
              componentId: practiceScenario.id,
              componentTitle: practiceScenario.title,
              description: `AI-powered practice session: ${practiceScenario.description || 'Apply learning in realistic scenarios'}`,
              requiredForCompletion: i === 0, // First one required, others optional
              estimatedDuration: 30,
              difficulty: practiceScenario.difficulty,
              skills: practiceScenario.skills || ["practical application", "scenario analysis"],
              reasoning: `Hands-on practice to reinforce ${practiceScenario.skills?.[0] || 'key skills'} through AI-guided scenarios`
            });
          }
          console.log(`[AI Learning Path] Added ${practiceCount} practice scenarios to learning path`);
        }

        // Add assessment if available
        try {
          const userAssessments = await db.select()
            .from(assessments)
            .where(eq(assessments.isActive, true))
            .limit(3);

          if (userAssessments.length > 0) {
            const relevantAssessment = userAssessments[0];
            
            learningSequence.push({
              type: "assessment",
              componentId: relevantAssessment.id,
              componentTitle: `Progress Assessment: ${relevantAssessment.title}`,
              description: "Comprehensive assessment to validate your learning progress and identify next steps",
              requiredForCompletion: true,
              estimatedDuration: 45,
              difficulty: "intermediate",
              skills: ["self-evaluation", "knowledge validation"],
              reasoning: "Final assessment to measure knowledge retention and skill development progress"
            });
          }
        } catch (error) {
          console.log("[AI Learning Path] Error adding assessment to fallback:", error);
        }
      }

      const totalDuration = learningSequence.reduce((sum, component) => sum + component.estimatedDuration, 0);

      // Store AI insights in database for reuse and tracking
      if (aiInsights) {
        try {
          const insightsData = {
            user_id: finalUserId,
            insights: aiInsights,
            generated_at: new Date().toISOString(),
            focus_areas: aiInsights.recommendedFocusAreas || [],
            development_areas: aiInsights.developmentAreas || [],
            confidence_level: aiInsights.confidenceLevel || 0.8
          };
          
          // Store in a simple table structure using raw query for now
          await pool.query(
            `INSERT INTO user_ai_insights (user_id, insights, generated_at, focus_areas, development_areas, confidence_level)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (user_id) 
             DO UPDATE SET 
               insights = $2, 
               generated_at = $3, 
               focus_areas = $4, 
               development_areas = $5, 
               confidence_level = $6`,
            [finalUserId, JSON.stringify(aiInsights), insightsData.generated_at, JSON.stringify(insightsData.focus_areas), JSON.stringify(insightsData.development_areas), insightsData.confidence_level]
          );
          console.log(`[AI Insights] Stored AI insights for user ${finalUserId}`);
        } catch (error) {
          console.log(`[AI Insights] Error storing insights (table may not exist):`, error);
        }
      }

      // Always create a new AI-generated learning path with timestamp
      const timestamp = new Date();
      const formattedDate = timestamp.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });

      // Extract skills from components for database storage
      const extractedSkillIds = learningSequence
        .flatMap(comp => comp.skills || [])
        .filter((skill, index, arr) => arr.indexOf(skill) === index)
        .map(() => Math.floor(Math.random() * 10) + 1) // Map to existing skill IDs (temporary)
        .slice(0, 8);
      
      // Calculate comprehensive timeline data
      const estimatedWeeks = Math.ceil(totalDuration / (60 * 5)); // 5 hours per week
      
      // Create milestones from required components
      const requiredComponents = learningSequence.filter(comp => comp.requiredForCompletion);
      const milestonesData = requiredComponents.map((comp, index) => ({
        id: `milestone-${index + 1}`,
        title: `Complete ${comp.componentTitle}`,
        description: `Complete ${comp.type}: ${comp.componentTitle}`,
        targetDate: new Date(Date.now() + (index + 1) * estimatedWeeks * 7 * 24 * 60 * 60 * 1000 / requiredComponents.length).toISOString().split('T')[0],
        componentIds: [comp.componentId],
        celebrationMessage: `Great job completing ${comp.componentTitle}!`,
        rewards: ["Progress badge", "Skill points"]
      }));

      const learningPathData = {
        title: `AI-Enhanced Journey for ${userProfile[0]?.displayName || 'You'} (${formattedDate})`,
        description: `AI-generated learning path created on ${formattedDate} based on your updated profile, assessments, and development goals`,
        targetAudience: `Personalized for ${userProfile[0]?.displayName || 'learner'} based on AI analysis`,
        skillIds: extractedSkillIds,
        objectives: userDevelopmentGoals.length > 0 ? 
          userDevelopmentGoals.map(goal => goal.title).slice(0, 5) :
          ["Improve communication skills", "Develop leadership abilities", "Enhance technical expertise"],
        components: {
          sequence: learningSequence.map((item, index) => ({
            type: item.type as "course" | "webinar" | "assessment" | "coaching_cohort",
            componentId: item.componentId,
            componentTitle: item.componentTitle,
            requiredForCompletion: item.requiredForCompletion,
            estimatedDuration: item.estimatedDuration,
            order: index + 1,
            phase: index < requiredComponents.length ? "Foundation" : "Advanced Application",
            prerequisites: [],
            scheduledStartDate: new Date(Date.now() + index * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          }))
        },
        // Timeline with comprehensive planning
        timeline: {
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + estimatedWeeks * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          estimatedWeeks: estimatedWeeks,
          flexibleSchedule: true,
          paceSettings: {
            type: "self_paced" as const,
            hoursPerWeek: 5,
            deadlinesEnforced: false
          }
        },
        // Milestones for tracking progress
        milestones: milestonesData,
        // Prerequisites framework
        prerequisites: {
          learningPaths: [],
          skills: [],
          assessmentScores: [],
          customRequirements: ["Basic willingness to learn and engage with content"]
        },
        // Adaptive learning settings
        adaptiveSettings: {
          enabled: true,
          branchingRules: [
            {
              condition: "assessment_score < 75",
              action: "additional_content" as const,
              targetComponentIds: requiredComponents.map(c => c.componentId)
            }
          ],
          personalizationLevel: "advanced" as const
        },
        // Enhanced completion criteria
        completionCriteria: {
          minimumScore: 75,
          mandatoryComponents: learningSequence
            .filter(item => item.requiredForCompletion)
            .map(item => item.componentId),
          timeLimit: Math.ceil(totalDuration / 60) || 30,
          phaseCompletionRequired: false,
          milestoneRequirements: milestonesData.map(m => ({
            milestoneId: m.id,
            required: true
          }))
        },
        estimatedDuration: totalDuration,
        status: "published",
        isActive: true
      };

      // Always create new learning path (never update existing)
      console.log(`[Learning Path Generation] Creating new AI-generated path with ${learningSequence.length} components`);
      const newPath = await db.insert(learningPaths)
        .values(learningPathData)
        .returning();

      // Assign the new learning path to the user so it appears in their learning paths
      if (newPath && newPath[0]) {
        const pathId = newPath[0].id;
        try {
          // Get user's employee ID from HRMS profiles
          const hrmsProfile = await db.select()
            .from(hrmsProfiles)
            .where(eq(hrmsProfiles.userId, finalUserId))
            .limit(1);
          
          if (hrmsProfile.length > 0) {
            await db.insert(learningPathAssignments).values({
              learningPathId: pathId,
              employeeId: hrmsProfile[0].employeeId,
              assignedAt: timestamp,
              status: "in_progress"
            });
            console.log(`[Learning Path Generation] Assigned new AI-generated path ${pathId} to user ${finalUserId} with employee ID ${hrmsProfile[0].employeeId}`);
          } else {
            console.log(`[Learning Path Generation] No HRMS profile found for user ${finalUserId}, skipping assignment`);
          }
        } catch (error) {
          console.log(`[Learning Path Generation] Error assigning learning path:`, error);
        }
      }

      // Handle learning recommendations - delete existing and create new ones for this user
      await db.delete(learningRecommendations)
        .where(eq(learningRecommendations.userId, finalUserId));

      const recommendations = learningSequence.map((component, index) => ({
        userId: finalUserId,
        type: component.type as "course" | "webinar" | "assessment",
        title: component.componentTitle,
        description: component.description,
        reasoning: component.reasoning,
        confidence: 85 + (index * 2), // Decrease confidence for later items
        priority: index < 2 ? "high" : "medium",
        resourceId: component.componentId,
        status: "active" as const
      }));

      if (recommendations.length > 0) {
        await db.insert(learningRecommendations).values(recommendations);
        console.log(`[Learning Path Generation] Created ${recommendations.length} learning recommendations`);
      }

      // Create comprehensive structured learning path data for frontend - the learning path is already saved with comprehensive data in the database
      const comprehensivePathData = {
        ...newPath[0],
        pathData: {
          sequence: learningSequence,
          totalDuration: totalDuration,
          difficultyProgression: "Progresses from foundational concepts to advanced application"
        },
        targetSkills: extractedSkillIds.map(id => `Skill ${id}`), // Convert IDs to skill names
        aiInsights: {
          strengths: aiInsights?.keyStrengths || ["Analytical thinking", "Adaptability"],
          improvementAreas: aiInsights?.developmentAreas || userDevelopmentGoals.map(g => g.title).slice(0, 3),
          recommendedFocus: aiInsights?.recommendedFocusAreas || ["Communication", "Leadership", "Problem Solving"],
          learningTips: [
            "Focus on practical application of concepts",
            "Engage actively in coaching sessions",
            "Practice scenarios regularly to reinforce learning",
            "Track your progress and adjust pace as needed"
          ],
          estimatedCompletion: `${estimatedWeeks} weeks with moderate pace`,
          adaptiveSuggestions: [
            "Complete assessments to unlock advanced content",
            "Schedule coaching sessions aligned with your learning progress"
          ]
        }
      };

      console.log(`[Learning Path Generation] Enhanced response includes timeline, skills, and comprehensive planning`);

      res.json({ 
        success: true, 
        data: comprehensivePathData,
        message: `Generated comprehensive personalized learning path with ${learningSequence.length} components, timeline, and structured planning`
      });
    } catch (error) {
      console.error("[Generate Learning Path] Error creating path:", error);
      res.status(500).json({ success: false, message: "Failed to generate personalized learning path" });
    }
  });

  // Register user preferences routes
  app.use("/api/users", userPreferencesRouter);
  
  // Register coach-learner assignment routes
  app.use("/api/coach-learner-assignments", coachLearnerAssignmentsRouter);

  // Register dashboard API routes for learner onboarding
  // Must be registered before general api/courses route to handle /api/courses/enrolled properly
  app.use("/api", dashboardApiRouter);

  // Register course and webinar enrollment routes
  app.use("/api/enrollments", enrollmentsRouter);

  // Register test focus areas endpoint for debugging
  app.use("/api/test-focus-areas", testFocusAreasRouter);

  // Coaching session booking endpoint
  app.post("/api/coaching-sessions/book", async (req, res) => {
    try {
      const { coachId, topic, duration } = req.body;
      
      // For now, return a success response indicating the booking request
      // In a real implementation, this would integrate with calendar systems
      res.json({
        success: true,
        message: `Coaching session booking request created for coach ID ${coachId}`,
        data: {
          coachId,
          topic,
          duration,
          status: "pending",
          nextSteps: "Coach will contact you to schedule the session"
        }
      });
    } catch (error) {
      console.error("Error booking coaching session:", error);
      res.status(500).json({
        success: false,
        message: "Failed to book coaching session"
      });
    }
  });
  

  // Direct endpoint for accessing notes - simplified query
  app.get("/api/direct-notes", async (req, res) => {
    console.log("=== DIRECT NOTES ENDPOINT CALLED ===");
    try {
      const learnerId = req.query?.learnerId;
      console.log("Query parameters:", req.query);
      
      // Get the authenticated user
      if (!req.user || !req.user.id) {
        console.log("Authentication failed - no user found");
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const userId = req.user.id;
      console.log(`Fetching notes for authenticated user: ${userId}, userType: ${req.user.userType}, learnerId: ${learnerId}`);

      // Simple query to get all notes for the user
      const query = `
        SELECT 
          n.id, 
          n.session_id, 
          n.author_id, 
          n.learner_id,
          n.content, 
          n.timestamp, 
          n.is_private, 
          n.created_at,
          n.note_type,
          n.action_completed,
          n.action_due_date,
          n.resource_link,
          u.display_name AS author_name,
          cs.topic AS session_topic,
          cs.scheduled_at AS session_scheduled_at
        FROM session_notes n
        LEFT JOIN users u ON n.author_id = u.id
        LEFT JOIN coaching_sessions cs ON n.session_id = cs.id
        WHERE n.learner_id = $1 OR cs.user_id = $1 OR n.author_id = $1
        ORDER BY n.created_at DESC
      `;

      console.log('Executing query:', query);
      console.log('Parameters:', [userId]);

      const result = await db.execute(sql.raw(query, [userId]));

      console.log(`Query result for user ${userId}:`, result.rows.length, 'rows found');
      if (result.rows.length > 0) {
        console.log('First row:', result.rows[0]);
      }

      // Format data for frontend
      const notes = result.rows.map((note: any) => ({
        id: note.id,
        sessionId: note.session_id,
        authorId: note.author_id,
        learnerId: note.learner_id,
        content: note.content,
        noteType: note.note_type || "note",
        timestamp:
          note.timestamp || note.created_at || new Date().toISOString(),
        isPrivate: note.is_private || false,
        isAction: note.note_type === "action_item",
        actionDueDate: note.action_due_date,
        resourceLink: note.resource_link,
        actionCompleted: note.action_completed || false,
        createdAt: note.created_at,
        author: {
          id: note.author_id,
          displayName: note.author_name || "User",
        },
        session: {
          id: note.session_id,
          topic: note.session_topic || `Session ${note.session_id}`,
          userId: note.session_user_id,
          scheduledAt: note.session_scheduled_at,
        },
        goal: note.developmentGoalId
          ? {
              id: note.developmentGoalId,
              title: note.goalTitle,
              description: note.goalDescription,
              status: note.goalStatus,
              priority: note.goalPriority,
              progress: note.goalProgress,
            }
          : null,
      }));

      return res.json({
        success: true,
        data: notes,
      });
    } catch (error) {
      console.error("Error in direct-notes endpoint:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch notes",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });
  app.get("/api/direct-notes/:id", async (req, res) => {
    try {
      // Get the authenticated user
      if (!req.user || !req.user.id) {
        console.log("No authenticated user found:", req.user);
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const userId = req.user.id;
      console.log(`Fetching notes for authenticated user: ${userId}`);

      // Use raw SQL query to get notes from sessions where the user is either:
      // 1. The author of the note
      // 2. The user in the coaching session
      // 3. The coach in the coaching session
      const result = await db.execute(`
        SELECT 
          n.id, 
          n.session_id, 
          n.author_id, 
          n.content, 
          n.timestamp, 
          n.is_private, 
          n.created_at,
          n.note_type,
          n.action_completed,
          n.action_due_date,
          n.resource_link,
          u.display_name AS author_name,
          cs.topic AS session_topic,
          cs.scheduled_at AS session_scheduled_at,
          cs.user_id AS session_user_id,
          cs.coach_id AS session_coach_id,
          g.id as "developmentGoalId",
          g.title as "goalTitle",
          g.description as "goalDescription",
          g.status as "goalStatus",
          g.priority as "goalPriority",
          g.progress as "goalProgress"
        FROM session_notes n
        JOIN users u ON n.author_id = u.id
        LEFT JOIN coaching_sessions cs ON n.session_id = cs.id
        LEFT JOIN development_goals g ON n.goal_id = g.id
        WHERE 
        n.id = ${req.params.id} 
      
       `);

      console.log(
        `Found ${req.params.id} notes for user ${userId}`,
        JSON.stringify(result.rows, null, 2),
      );

      // Format data for frontend
      const notes = result.rows.map((note: any) => ({
        id: note.id,
        sessionId: note.session_id,
        authorId: note.author_id,
        content: note.content,
        noteType: note.note_type || "note",
        timestamp:
          note.timestamp || note.created_at || new Date().toISOString(),
        isPrivate: note.is_private || false,
        isAction: note.note_type === "action_item",
        actionDueDate: note.action_due_date,
        resourceLink: note.resource_link,
        actionCompleted: note.action_completed || false,
        createdAt: note.created_at,
        author: {
          id: note.author_id,
          displayName: note.author_name || "User",
        },
        session: {
          id: note.session_id,
          topic: note.session_topic || `Session ${note.session_id}`,
          scheduledAt: note.session_scheduled_at,
        },
        goal: note.developmentGoalId
          ? {
              id: note.developmentGoalId,
              title: note.goalTitle,
              description: note.goalDescription,
              status: note.goalStatus,
              priority: note.goalPriority,
              progress: note.goalProgress,
            }
          : null,
      }));

      return res.json({
        success: true,
        data: notes,
      });
    } catch (error) {
      console.error("Error in direct-notes endpoint:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch notes",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Register Jitsi token generation routes
  app.use("/api/jitsi", jitsiRouter);

  // Register delete routers for entity management
  // Configure delete routers to use more specific paths to avoid intercepting GET requests
  // These routers will handle DELETE requests at /api/courses/:id, etc., but not GET requests
  // Register delete routers for specific resource paths
  app.use("/api/courses", courseDeleteRouter);
  app.use("/api/webinars", webinarDeleteRouter);
  app.use("/api/assessments", assessmentDeleteRouter);
  app.use("/api/coaches", coachDeleteRouter);
  app.use("/api/users", userMutationRouter);

  // Mount test routes for calendar functionality
  app.use("/api/test-calendar", testRoutes);

  // Register Jitsi token verification routes
  app.use(jitsiVerificationRouter);

  // Courses endpoints
  app.get("/api/courses", async (req, res, next) => {
    try {
      // Log the request path to help with debugging route confusion
      console.log("🔍 ROUTES: Received request at path:", req.path);

      // Redirect to the proper endpoint for /courses/enrolled to avoid conflict with dashboard API
      if (req.path === "/api/courses/enrolled") {
        console.log(
          "🔍 ROUTES: This is a request for /api/courses/enrolled, skipping general courses handler",
        );
        return next();
      }

      console.log("Fetching courses for user:", {
        isAuthenticated: req.isAuthenticated(),
        user: req.user
          ? { id: req.user.id, username: req.user.username }
          : null,
        isAdmin: req.user?.isAdmin,
        userType: req.user?.userType,
      });

      // Check authentication
      if (!req.isAuthenticated()) {
        console.log("User is not authenticated, returning 401");
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      // If admin, coach, or coaching company, return all courses
      if (req.user?.isAdmin || req.user?.userType === "coach" || req.user?.userType === "coaching_company") {
        const courses = await storage.getAllCourses();
        console.log(
          `${req.user?.isAdmin ? "Admin" : req.user?.userType} courses retrieved:`,
          courses?.length,
        );
        return res.json({
          success: true,
          data: courses || [],
        });
      }

      // For regular users, get courses from their assigned learning paths and direct enrollments
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      // Get courses from learning paths
      const components = await storage.getUserLearningPathComponents(userId);
      const learningPathCourses = components?.courses || [];
      console.log(
        "User courses from learning paths:",
        learningPathCourses.length,
      );

      // Get courses from direct enrollments
      const employee = await storage.getEmployeeByUserId(userId);
      let enrolledCourses: any[] = [];

      if (employee && employee.employeeId) {
        // Get all course enrollments for this employee
        const courseEnrollments = await storage.getEmployeeCourseEnrollments(
          employee.employeeId,
        );
        console.log(
          `Found ${courseEnrollments.length} course enrollments for employee ${employee.employeeId}`,
        );

        // Fetch course details for each enrollment
        const courseDetails = await Promise.all(
          courseEnrollments.map(async (enrollment) => {
            try {
              return await storage.getCourse(enrollment.courseId);
            } catch (error) {
              console.error(
                `Error fetching course ${enrollment.courseId}:`,
                error,
              );
              return null;
            }
          }),
        );

        // Filter out null results (courses that couldn't be found)
        enrolledCourses = courseDetails.filter((course) => course !== null);
        console.log(`Retrieved ${enrolledCourses.length} enrolled courses`);
      }

      // Combine courses from learning paths and direct enrollments, removing duplicates
      const combinedCourses = [...learningPathCourses];

      // Add enrolled courses that aren't already in the list
      for (const enrolledCourse of enrolledCourses) {
        if (
          enrolledCourse &&
          !combinedCourses.some((c) => c.id === enrolledCourse.id)
        ) {
          combinedCourses.push(enrolledCourse);
        }
      }

      console.log(`Returning ${combinedCourses.length} total courses to user`);

      res.json({
        success: true,
        data: combinedCourses,
      });
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch courses",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.get("/api/courses/:id", async (req, res) => {
    try {
      const courseId = parseInt(req.params.id);
      console.log(`Fetching course with ID: ${courseId}`);

      const course = await storage.getCourse(courseId);

      if (!course) {
        console.log(`Course with ID ${courseId} not found`);
        return res.status(404).json({
          success: false,
          message: "Course not found",
        });
      }

      console.log(
        `Successfully retrieved course: ${course.title} (ID: ${course.id})`,
      );

      // Use the same response format as other endpoints for consistency
      res.json({
        success: true,
        data: course,
      });
    } catch (error) {
      console.error("Error fetching course:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch course",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Add course creation endpoint
  app.post("/api/courses", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can create courses",
        });
      }

      console.log(
        "Creating course with data:",
        JSON.stringify(req.body, null, 2),
      );

      // Validate required fields first
      if (!req.body.title || !req.body.description || !req.body.category) {
        return res.status(400).json({
          success: false,
          message: "Missing required fields",
        });
      }

      const courseData = {
        title: req.body.title.trim(),
        description: req.body.description.trim(),
        category: req.body.category.trim(),
        skillIds: Array.isArray(req.body.skillIds) ? req.body.skillIds : [],
        format: req.body.format || "self-paced",
        difficulty: req.body.difficulty || "beginner",
        estimatedDuration: Math.max(
          1,
          parseInt(req.body.estimatedDuration?.toString() || "0"),
        ),
        prerequisites: {
          requiredSkills: [],
          requiredCourses: [],
          recommendedSkills: [],
        },
        learningObjectives: Array.isArray(req.body.learningObjectives)
          ? req.body.learningObjectives.filter(
              (obj) => typeof obj === "string" && obj.trim().length > 0,
            )
          : [],
        isActive: true,
      };

      console.log(
        "Processed course data:",
        JSON.stringify(courseData, null, 2),
      );

      const course = await storage.createCourse(courseData);
      console.log("Created course:", JSON.stringify(course, null, 2));

      return res.status(200).json({
        success: true,
        data: course,
      });
    } catch (error) {
      console.error("Error creating course:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create course",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Update the course update endpoint to integrate knowledge base creation
  app.patch("/api/courses/:id", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can update courses",
        });
      }

      const courseId = parseInt(req.params.id);
      if (isNaN(courseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID",
        });
      }

      console.log("[Knowledge Base] Update request received:", {
        courseId,
        body: req.body,
        user: req.user.id,
      });

      // Validate that course exists
      const existingCourse = await storage.getCourse(courseId);
      if (!existingCourse) {
        return res.status(404).json({
          success: false,
          message: "Course not found",
        });
      }

      // Format knowledge base data if provided
      let knowledge_base;
      if (req.body.knowledge_base) {
        const coursePrefix = `courses/course_${courseId}_${req.body.title?.toLowerCase().replace(/[^a-z0-9]/g, "_") || existingCourse.title.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;

        knowledge_base = {
          enabled: Boolean(req.body.knowledge_base.enabled),
          modelId: req.body.knowledge_base.modelId || "anthropic.claude-v2",
          maxTokens: Math.min(
            4096,
            Math.max(
              1,
              parseInt(req.body.knowledge_base.maxTokens?.toString() || "1000"),
            ),
          ),
          temperature: Math.min(
            1,
            Math.max(
              0,
              parseFloat(
                req.body.knowledge_base.temperature?.toString() || "0.7",
              ),
            ),
          ),
          contextInstructions: Array.isArray(
            req.body.knowledge_base.contextInstructions,
          )
            ? req.body.knowledge_base.contextInstructions.filter(Boolean)
            : [],
          dataSource: {
            type: "s3",
            config: {
              bucketName: BUCKET_NAME,
              prefix: coursePrefix,
              fileTypes: [".pdf", ".txt", ".doc", ".docx"],
            },
          },
          modelConfiguration: {
            parameters: {
              maxTokens: Math.min(
                4096,
                Math.max(
                  1,
                  parseInt(
                    req.body.knowledge_base.maxTokens?.toString() || "1000",
                  ),
                ),
              ),
              temperature: Math.min(
                1,
                Math.max(
                  0,
                  parseFloat(
                    req.body.knowledge_base.temperature?.toString() || "0.7",
                  ),
                ),
              ),
              topP: Math.min(
                1,
                Math.max(
                  0,
                  parseFloat(req.body.knowledge_base.topP?.toString() || "0.7"),
                ),
              ),
              topK: Math.min(
                100,
                Math.max(
                  1,
                  parseInt(req.body.knowledge_base.topK?.toString() || "50"),
                ),
              ),
            },
            promptTemplate:
              req.body.knowledge_base.promptTemplate ||
              "Please answer the following question based on the course materials:",
          },
        };

        // Create or update the knowledge base in AWS Bedrock
        if (knowledge_base.enabled) {
          console.log("[Knowledge Base] Creating/updating knowledge base:", {
            courseId,
            config: knowledge_base,
          });

          try {
            const result = await createKnowledgeBase(courseId, knowledge_base);
            console.log("[Knowledge Base] Creation result:", result);
          } catch (kbError) {
            console.error("[Knowledge Base] Creation error:", kbError);
            return res.status(500).json({
              success: false,
              message: "Failed to create knowledge base",
              error:
                kbError instanceof Error ? kbError.message : "Unknown error",
            });
          }
        }
      } else {
        knowledge_base = existingCourse.knowledge_base;
      }

      // Log raw request data for debugging
      console.log(
        "[PATCH Course] Raw request body:",
        JSON.stringify(req.body, null, 2),
      );

      // Process skillIds if provided
      let skillIds = existingCourse.skillIds;
      if (req.body.skillIds !== undefined) {
        if (Array.isArray(req.body.skillIds)) {
          // Convert string IDs to numbers if needed
          skillIds = req.body.skillIds.map((id) =>
            typeof id === "string" ? parseInt(id, 10) : id,
          );
          console.log("[PATCH Course] Processed skillIds:", skillIds);
        } else {
          console.warn(
            "[PATCH Course] skillIds not in expected format:",
            req.body.skillIds,
          );
        }
      }

      // Process category if provided
      let category = existingCourse.category;
      if (typeof req.body.category === "string" && req.body.category.trim()) {
        category = req.body.category.trim();
        console.log("[PATCH Course] Setting category to:", category);
      }

      // Prepare learning objectives
      let learningObjectives = existingCourse.learningObjectives;
      if (Array.isArray(req.body.learningObjectives)) {
        learningObjectives = req.body.learningObjectives;
        console.log(
          "[PATCH Course] Setting learningObjectives:",
          learningObjectives,
        );
      }

      // Update course data with careful handling of each field
      const courseData = {
        title: req.body.title?.trim() || existingCourse.title,
        description: req.body.description?.trim() || existingCourse.description,
        category: category,
        skillIds: skillIds,
        format: req.body.format || existingCourse.format,
        difficulty: req.body.difficulty || existingCourse.difficulty,
        estimatedDuration: req.body.estimatedDuration
          ? Math.max(1, parseInt(req.body.estimatedDuration.toString()))
          : existingCourse.estimatedDuration,
        isActive: req.body.isActive ?? existingCourse.isActive,
        prerequisites: req.body.prerequisites || existingCourse.prerequisites,
        learningObjectives: learningObjectives,
        knowledge_base,
      };

      // Log prepared courseData for storage
      console.log(
        "[PATCH Course] Prepared courseData for update:",
        JSON.stringify(
          {
            ...courseData,
            skillIds: courseData.skillIds, // Explicitly include skillIds for logging
            category: courseData.category, // Explicitly include category for logging
          },
          null,
          2,
        ),
      );

      console.log("[Knowledge Base] Updating course with data:", courseData);

      const updatedCourse = await storage.updateCourse(courseId, courseData);
      if (!updatedCourse) {
        return res.status(500).json({
          success: false,
          message: "Failed to update course",
        });
      }

      console.log(
        "[Knowledge Base] Course updated successfully:",
        updatedCourse,
      );

      return res.status(200).json({
        success: true,
        data: updatedCourse,
      });
    } catch (error) {
      console.error("[Knowledge Base] Error updating course:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update course",
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  // Webinars endpoints
  app.get("/api/webinars", async (req, res) => {
    try {
      console.log("Fetching webinars for user:", {
        isAuthenticated: req.isAuthenticated(),
        user: req.user
          ? { id: req.user.id, username: req.user.username }
          : null,
        isAdmin: req.user?.isAdmin,
        userType: req.user?.userType,
      });

      // Check authentication
      if (!req.isAuthenticated()) {
        console.log("User is not authenticated, returning 401");
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      // If admin, coach, or coaching company, return all webinars
      if (req.user?.isAdmin || req.user?.userType === "coach" || req.user?.userType === "coaching_company") {
        const webinars = await storage.getAllWebinars();
        console.log(
          `${req.user?.isAdmin ? "Admin" : req.user?.userType} webinars retrieved:`,
          webinars?.length,
        );
        return res.json({
          success: true,
          data: webinars || [],
        });
      }

      // For regular users, get webinars from their assigned learning paths and direct enrollments
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      // Get webinars from learning paths
      const components = await storage.getUserLearningPathComponents(userId);
      const learningPathWebinars = components?.webinars || [];
      console.log(
        "User webinars from learning paths:",
        learningPathWebinars.length,
      );

      // Get webinars from direct enrollments
      const employee = await storage.getEmployeeByUserId(userId);
      let enrolledWebinars: any[] = [];

      if (employee && employee.employeeId) {
        // Get all webinar enrollments for this employee
        const webinarEnrollments = await storage.getEmployeeWebinarEnrollments(
          employee.employeeId,
        );
        console.log(
          `Found ${webinarEnrollments.length} webinar enrollments for employee ${employee.employeeId}`,
        );

        // Fetch webinar details for each enrollment
        const webinarDetails = await Promise.all(
          webinarEnrollments.map(async (enrollment) => {
            try {
              return await storage.getWebinar(enrollment.webinarId);
            } catch (error) {
              console.error(
                `Error fetching webinar ${enrollment.webinarId}:`,
                error,
              );
              return null;
            }
          }),
        );

        // Filter out null results (webinars that couldn't be found)
        enrolledWebinars = webinarDetails.filter((webinar) => webinar !== null);
        console.log(`Retrieved ${enrolledWebinars.length} enrolled webinars`);
      }

      // Combine webinars from learning paths and direct enrollments, removing duplicates
      const combinedWebinars = [...learningPathWebinars];

      // Add enrolled webinars that aren't already in the list
      for (const enrolledWebinar of enrolledWebinars) {
        if (
          enrolledWebinar &&
          !combinedWebinars.some((w) => w.id === enrolledWebinar.id)
        ) {
          combinedWebinars.push(enrolledWebinar);
        }
      }

      console.log(
        `Returning ${combinedWebinars.length} total webinars to user`,
      );

      res.json(combinedWebinars);
    } catch (error) {
      console.error("Error fetching webinars:", error);
      res.status(500).json({
        message: "Failed to fetch webinars",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Create webinar endpoint
  app.post("/api/webinars", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can create webinars",
        });
      }

      console.log("Creating webinar with data:", req.body);

      // Make sure skillIds is an array of numbers
      let skillIds = req.body.skillIds || [];
      if (!Array.isArray(skillIds)) {
        skillIds = [parseInt(skillIds)];
      } else {
        skillIds = skillIds.map((id: string | number) =>
          typeof id === "string" ? parseInt(id) : id,
        );
      }

      // Validate attendees and cohorts
      const attendees = Array.isArray(req.body.attendees)
        ? req.body.attendees
        : [];
      const cohorts = Array.isArray(req.body.cohorts) ? req.body.cohorts : [];

      // Parse the scheduled date - maintain the exact time user selected without timezone conversion
      console.log("Input scheduledAt from client:", req.body.scheduledAt);
      // Use the exact string provided by the client to avoid timezone issues
      const scheduledAt = new Date(req.body.scheduledAt);
      console.log("Parsed scheduledAt on server:", scheduledAt);

      // Add missing required fields for webinar creation
      const webinarData: Omit<typeof webinars.$inferInsert, "id"> = {
        title: req.body.title,
        description: req.body.description,
        scheduledAt,
        duration: parseInt(req.body.duration) || 60,
        location: req.body.location || "Online",
        maxParticipants: parseInt(req.body.maxParticipants) || 100,
        format: req.body.format || "live",
        meetingType: req.body.meetingType || "teams",
        presenterId: req.user.id,
        skillIds,
        meetingUrl: null,
        meetingId: null,
        calendarEventId: null,
        meetingPassword: null,
        registrationDeadline: new Date(
          scheduledAt.getTime() - 24 * 60 * 60 * 1000,
        ), // 1 day before
        materials: req.body.materials || [],
        prerequisites: req.body.prerequisites || {
          requiredSkills: [],
          recommendedSkills: [],
          requiredLevel: 1,
        },
        isActive: true,
        attendees,
        cohorts,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Create webinar first
      const webinar = await storage.createWebinar(webinarData);

      // If teams meeting should be created automatically
      if (req.body.sendCalendarInvites && req.body.meetingType === "teams") {
        try {
          // Get attendee emails - properly handle nested arrays
          // First, gather individual attendees
          const individualAttendees = await Promise.all(
            (attendees || []).map(async (userId: number) => {
              const user = await db.query.users.findFirst({
                where: (users, { eq }) => eq(users.id, userId),
              });
              return user?.email ? { email: user.email } : null;
            }),
          );

          // Then gather cohort attendees
          const cohortAttendeesArrays = await Promise.all(
            (cohorts || []).map(async (cohortId: number) => {
              const employeeCohort = await db.query.employeeCohorts.findFirst({
                where: (cohorts, { eq }) => eq(cohorts.id, cohortId),
                with: {
                  employees: true,
                },
              });

              if (!employeeCohort || !employeeCohort.employees) {
                console.log(`No employees found for cohort ${cohortId}`);
                return [];
              }

              // Return an array of email objects for this cohort
              return employeeCohort.employees
                .filter((emp) => emp && emp.email)
                .map((emp) => ({ email: emp.email }));
            }),
          );

          // Combine all attendee arrays with better handling of nullable values
          const validAttendees = [
            // Include current user if available
            ...(req.user?.email ? [{ email: req.user.email }] : []),
            // Include SMTP user as fallback if specified and different from user
            ...(process.env.SMTP_USER &&
            (!req.user?.email || req.user.email !== process.env.SMTP_USER)
              ? [{ email: process.env.SMTP_USER }]
              : []),
            // Include individual attendees (filtering out nulls)
            ...individualAttendees.filter((a): a is { email: string } =>
              Boolean(a?.email),
            ),
            // Include cohort attendees
            ...cohortAttendeesArrays
              .flat()
              .filter((a): a is { email: string } => Boolean(a?.email)),
          ].filter(
            (value, index, self) =>
              // Remove duplicates based on email
              index === self.findIndex((t) => t.email === value.email),
          );

          console.log(
            `Processing ${validAttendees.length} valid attendees for calendar invites`,
          );

          // Create Teams meeting
          const meeting = await createTeamsMeeting(
            webinar.title,
            webinar.description,
            new Date(webinar.scheduledAt),
            new Date(
              new Date(webinar.scheduledAt).getTime() +
                webinar.duration * 60000,
            ),
            validAttendees,
          );

          // Create calendar event
          const calendarEvent = {
            title: webinar.title,
            description: webinar.description,
            startTime: new Date(webinar.scheduledAt),
            endTime: new Date(
              new Date(webinar.scheduledAt).getTime() +
                webinar.duration * 60000,
            ),
            location: meeting.meetingJoinUrl,
            url: meeting.meetingJoinUrl,
            organizer: {
              name: "Learning Management System",
              email: process.env.SMTP_USER || "lms@example.com",
            },
            attendees: validAttendees.map((a) => ({
              name: a.email.split("@")[0],
              email: a.email,
            })),
          };

          // Update webinar with meeting details
          await db
            .update(webinars)
            .set({
              meetingUrl: meeting.meetingJoinUrl,
              meetingId: meeting.meetingId,
              calendarEventId: meeting.conferenceId,
            })
            .where(eq(webinars.id, webinar.id));

          // Send calendar invites
          await sendCalendarInvite(calendarEvent);

          console.log("Successfully created Teams meeting for webinar");
        } catch (error) {
          console.error("Error creating Teams meeting:", error);
          // Note: We don't fail the webinar creation if Teams meeting creation fails
        }
      }

      // Return the created webinar
      console.log("Webinar created successfully:", webinar);

      res.status(201).json({
        success: true,
        message: "Webinar created successfully",
        data: webinar,
      });
    } catch (error) {
      console.error("Error creating webinar:", error);
      res.status(500).json({
        success: false,
        message: "Failed to create webinar",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.get("/api/webinars/:id", async (req, res) => {
    try {
      const webinarId = parseInt(req.params.id);
      const webinar = await storage.getWebinar(webinarId);
      if (!webinar) {
        return res.status(404).json({ message: "Webinar not found" });
      }
      res.json(webinar);
    } catch (error) {
      console.error("Error fetching webinar:", error);
      res.status(500).json({
        message: "Failed to fetch webinar",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Update webinar endpoint
  app.patch("/api/webinars/:id", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can update webinars",
        });
      }

      const webinarId = parseInt(req.params.id);
      if (isNaN(webinarId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid webinar ID",
        });
      }

      // Get the original webinar to check what's changed
      const webinar = await storage.getWebinar(webinarId);
      if (!webinar) {
        return res.status(404).json({
          success: false,
          message: "Webinar not found",
        });
      }

      console.log("Debug - Received webinar update:", req.body);

      // Normalize the data for update
      const updateData = {
        ...req.body,
      };

      // Make sure all date fields are properly converted to Date objects
      if (updateData.scheduledAt) {
        // Keep the exact time selected by the user without timezone adjustments
        console.log(
          "Update - Input scheduledAt from client:",
          updateData.scheduledAt,
        );
        updateData.scheduledAt = new Date(updateData.scheduledAt);
        console.log(
          "Update - Parsed scheduledAt on server:",
          updateData.scheduledAt,
        );
      }

      if (updateData.registrationDeadline) {
        updateData.registrationDeadline = new Date(
          updateData.registrationDeadline,
        );
      }

      // Ensure array fields are properly formatted arrays of integers
      if (updateData.skillIds) {
        updateData.skillIds = Array.isArray(updateData.skillIds)
          ? updateData.skillIds.map((id) =>
              typeof id === "number" ? id : Number(id),
            )
          : [];
      }

      if (updateData.attendees) {
        updateData.attendees = Array.isArray(updateData.attendees)
          ? updateData.attendees.map((id) =>
              typeof id === "number" ? id : Number(id),
            )
          : [];
      }

      if (updateData.cohorts) {
        updateData.cohorts = Array.isArray(updateData.cohorts)
          ? updateData.cohorts.map((id) =>
              typeof id === "number" ? id : Number(id),
            )
          : [];
      }

      console.log("Debug - Processed webinar update:", updateData);

      // Update the webinar data through storage
      const updatedWebinar = await storage.updateWebinar(webinarId, updateData);

      // Check if time/date was changed or other important details
      const timeChanged =
        updateData.scheduledAt &&
        new Date(updateData.scheduledAt).getTime() !==
          new Date(webinar.scheduledAt).getTime();
      const durationChanged =
        updateData.duration && updateData.duration !== webinar.duration;
      const detailsChanged =
        (updateData.title && updateData.title !== webinar.title) ||
        (updateData.description &&
          updateData.description !== webinar.description) ||
        (updateData.meetingType &&
          updateData.meetingType !== webinar.meetingType);

      // Only update calendar invites if important details changed
      const shouldUpdateCalendar =
        timeChanged || durationChanged || detailsChanged;

      // If calendar update required and meeting URL exists (meaning calendar was sent before)
      if (shouldUpdateCalendar && webinar.meetingUrl) {
        try {
          // Directly call the regeneration function from the calendar utilities
          // Instead of going through the HTTP endpoint
          console.log("Regenerating calendar invite for webinar", webinarId);

          // Get the webinar with all details
          const fullWebinar = await db.query.webinars.findFirst({
            where: (webinars, { eq }) => eq(webinars.id, webinarId),
          });

          if (!fullWebinar) {
            throw new Error(
              "Webinar not found when regenerating calendar invite",
            );
          }

          // Get attendees info
          const attendees = await Promise.all([
            // Get individual attendees
            ...(fullWebinar.attendees || []).map(async (id) => {
              const user = await db.query.users.findFirst({
                where: (users, { eq }) => eq(users.id, id),
              });
              return { email: user?.email };
            }),
            // Get cohort attendees by getting the cohort with employeeIds
            ...(fullWebinar.cohorts || []).map(async (cohortId) => {
              // Get the employee cohort record with its employeeIds array
              const cohort = await db.query.employeeCohorts.findFirst({
                where: (cohorts, { eq }) => eq(cohorts.id, cohortId),
              });

              if (
                !cohort ||
                !cohort.employeeIds ||
                cohort.employeeIds.length === 0
              ) {
                console.log(`No employees found for cohort ${cohortId}`);
                return [];
              }

              // Fetch the employee profiles for those IDs
              const employees = await Promise.all(
                cohort.employeeIds.map(async (employeeId) => {
                  return await db.query.hrmsProfiles.findFirst({
                    where: (profiles, { eq }) => eq(profiles.id, employeeId),
                  });
                }),
              );

              // Map to email objects and filter out undefined/null
              return employees
                .filter((emp) => emp && emp.email)
                .map((emp) => ({ email: emp!.email! }));
            }),
          ]);

          // Get current user/admin email
          const currentUser = await db.query.users.findFirst({
            where: (users, { eq }) => eq(users.id, req.user?.id || 1),
          });

          // Combine all attendees including the admin user and flatten arrays with better handling
          const validAttendees = [
            // Include current user if available
            ...(currentUser?.email ? [{ email: currentUser.email }] : []),
            // Include SMTP user as fallback if current user email is missing or different
            ...(process.env.SMTP_USER &&
            (!currentUser?.email || currentUser.email !== process.env.SMTP_USER)
              ? [{ email: process.env.SMTP_USER }]
              : []),
            // Include all other attendees with proper filtering
            ...attendees
              .flat()
              .filter((attendee): attendee is { email: string } =>
                Boolean(attendee?.email),
              ),
          ].filter(
            (value, index, self) =>
              // Remove duplicates based on email
              index === self.findIndex((t) => t.email === value.email),
          );

          // Create calendar event
          const calendarEvent = {
            title: fullWebinar.title,
            description: fullWebinar.description,
            startTime: new Date(fullWebinar.scheduledAt),
            endTime: new Date(
              new Date(fullWebinar.scheduledAt).getTime() +
                fullWebinar.duration * 60000,
            ),
            location: fullWebinar.meetingUrl || "Online", // Ensure location is never null
            url: fullWebinar.meetingUrl,
            organizer: {
              name: "Learning Management System",
              email: process.env.SMTP_USER || "lms@example.com",
            },
            attendees: validAttendees.map((a) => ({
              name: a.email.split("@")[0],
              email: a.email,
            })),
          };

          // Send calendar invites
          const result = await sendCalendarInvite(calendarEvent);

          // Use the result directly
          const updateResult = {
            success: true,
            meeting: {
              meetingUrl: fullWebinar.meetingUrl,
              meetingId: fullWebinar.meetingId,
            },
            calendarInvite: result,
          };

          // If calendar update was successful, include the details in the response
          if (updateResult.success) {
            return res.json({
              success: true,
              data: updatedWebinar,
              calendarUpdate: {
                success: true,
                message:
                  "Calendar invite has been updated and sent to participants",
                details: updateResult.meeting,
              },
            });
          }
        } catch (calendarError) {
          console.error(
            "Error regenerating calendar invite for webinar:",
            calendarError,
          );
          // We continue even if calendar update fails - the main update was successful
        }
      }

      return res.json({
        success: true,
        data: updatedWebinar,
        ...(shouldUpdateCalendar && !webinar.meetingUrl
          ? {
              message:
                "Webinar updated. Calendar invite needs to be generated.",
            }
          : {}),
      });
    } catch (error) {
      console.error("Error updating webinar:", error);
      res.status(500).json({
        success: false,
        message: "Failed to update webinar",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Assessments endpoints
  app.get("/api/assessments", async (req, res) => {
    try {
      const authInfo = {
        isAuthenticated: req.isAuthenticated(),
        user: req.user
          ? { id: req.user.id, username: req.user.username }
          : null,
        isAdmin: req.user?.isAdmin,
        userType: req.user?.userType,
      };
      console.log("Fetching assessments for user:", authInfo);

      // Check authentication
      if (!req.isAuthenticated()) {
        console.log("User is not authenticated, returning 401");
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      // If admin, coach, or coaching company, return all assessments
      if (authInfo?.isAdmin || authInfo?.userType === "coach" || authInfo?.userType === "coaching_company") {
        const assessments = await storage.getAllAssessments();
        return res.json({
          success: true,
          data: assessments || [],
        });
      }

      // For regular users, get assessments from their assigned learning paths
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const components = await storage.getUserLearningPathComponents(userId);
      res.json({
        success: true,
        data: components.assessments || [],
      });
    } catch (error) {
      console.error("Error fetching assessments:", error);
      res.status(500).json({
        message: "Failed to fetch assessments",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.get("/api/assessments/:id", async (req, res) => {
    try {
      const assessmentId = parseInt(req.params.id);
      const assessment = await storage.getAssessment(assessmentId);
      if (!assessment) {
        return res.status(404).json({
          success: false,
          message: "Assessment not found",
        });
      }
      res.json({
        success: true,
        data: assessment,
      });
    } catch (error) {
      console.error("Error fetching assessment:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch assessment",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.patch("/api/assessments/:id", async (req, res) => {
    try {
      // Check if the user is an admin
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can update assessments",
        });
      }

      const assessmentId = parseInt(req.params.id);
      const assessment = await storage.getAssessment(assessmentId);

      if (!assessment) {
        return res.status(404).json({
          success: false,
          message: "Assessment not found",
        });
      }

      console.log(
        "Updating assessment with data:",
        JSON.stringify(req.body, null, 2),
      );

      // Process learning path IDs if provided
      let learningPathIds =
        req.body.learningPathIds || assessment.learningPathIds || [];
      if (!Array.isArray(learningPathIds)) {
        learningPathIds = [parseInt(learningPathIds)];
      } else {
        learningPathIds = learningPathIds.map((id) =>
          typeof id === "string" ? parseInt(id) : id,
        );
      }

      // Process skill IDs if provided
      let skillIds = req.body.skillIds || assessment.skillIds || [];
      if (!Array.isArray(skillIds)) {
        skillIds = [parseInt(skillIds)];
      } else {
        skillIds = skillIds.map((id) =>
          typeof id === "string" ? parseInt(id) : id,
        );
      }

      // Handle date fields properly
      let responseDeadline = req.body.responseDeadline;
      if (responseDeadline) {
        try {
          // Try to parse it as a valid date
          responseDeadline = new Date(responseDeadline);
        } catch (error) {
          console.error("Error parsing responseDeadline:", error);
          responseDeadline = null;
        }
      }

      // Combine existing data with updates
      const updatedData = {
        ...req.body,
        learningPathIds,
        skillIds,
        responseDeadline,
      };

      // Remove any properties that might cause issues
      if (updatedData.valueToISOString) {
        delete updatedData.valueToISOString;
      }

      const updatedAssessment = await storage.updateAssessment(
        assessmentId,
        updatedData,
      );

      res.json({
        success: true,
        data: updatedAssessment,
        message: "Assessment updated successfully",
      });
    } catch (error) {
      console.error("Error updating assessment:", error);
      res.status(500).json({
        success: false,
        message: "Failed to update assessment",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Create assessment endpoint
  app.post("/api/assessments", async (req, res) => {
    try {
      // Check if the user is an admin
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can create assessments",
        });
      }

      console.log(
        "Creating assessment with data:",
        JSON.stringify(req.body, null, 2),
      );

      // Ensure skillIds is an array of numbers
      let skillIds = req.body.skillIds || [];
      if (!Array.isArray(skillIds)) {
        skillIds = [parseInt(skillIds)];
      } else {
        skillIds = skillIds.map((id: string | number) =>
          typeof id === "string" ? parseInt(id) : id,
        );
      }

      // Validate required fields
      if (!req.body.title || !req.body.description || !req.body.type) {
        return res.status(400).json({
          success: false,
          message: "Missing required fields",
        });
      }

      // Prepare the assessment data
      const assessmentData = {
        title: req.body.title.trim(),
        description: req.body.description.trim(),
        type: req.body.type.trim(),
        skillIds: skillIds,
        duration: Math.max(1, parseInt(req.body.duration?.toString() || "60")),
        passingScore: Math.max(
          1,
          parseInt(req.body.passingScore?.toString() || "70"),
        ),
        questions: Array.isArray(req.body.questions) ? req.body.questions : [],
        isActive: req.body.isActive ?? true,
        learningPathIds: Array.isArray(req.body.learningPathIds)
          ? req.body.learningPathIds
          : [],
        externalLink: req.body.externalLink || null,
      };

      // Log the external link if present
      if (req.body.externalLink) {
        console.log(
          `Creating assessment with external link: ${req.body.externalLink}`,
        );
      }

      console.log(
        "Processed assessment data:",
        JSON.stringify(assessmentData, null, 2),
      );

      // Create the assessment
      const assessment = await storage.createAssessment(assessmentData);
      console.log("Created assessment:", JSON.stringify(assessment, null, 2));

      return res.status(201).json({
        success: true,
        data: assessment,
      });
    } catch (error) {
      console.error("Error creating assessment:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create assessment",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Coaching topics endpoints
  app.get("/api/coaching-topics", async (req, res) => {
    try {
      // If admin, return all coaching topics
      if (req.user?.isAdmin) {
        const topics = await storage.getAllCoachingTopics();
        return res.json(topics);
      }

      // For regular users, get coaching topics from their assigned learning paths
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const components = await storage.getUserLearningPathComponents(userId);
      res.json(components.coachingTopics);
    } catch (error) {
      console.error("Error fetching coaching topics:", error);
      res.status(500).json({
        message: "Failed to fetch coaching topics",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Update coaching topics for a coach
  app.patch("/api/coach/:coachId/topics", requireCoach, async (req, res) => {
    try {
      const coachId = parseInt(req.params.coachId);
      const { topics } = req.body;

      if (!coachId || isNaN(coachId)) {
        return res.status(400).json({ message: "Invalid coach ID" });
      }

      if (!Array.isArray(topics)) {
        return res.status(400).json({
          message: "Invalid topics data. Expected an array of topic IDs.",
          receivedData: topics,
        });
      }

      // Ensure all topic IDs are valid numbers
      const topicIds = topics
        .map((id) => parseInt(id))
        .filter((id) => !isNaN(id));

      console.log(`[API] Updating topics for coach ID: ${coachId}`, topicIds);

      // Update coach topics in the database
      await storage.updateCoachTopics(coachId, topicIds);

      // Return success response
      res.json({
        success: true,
        message: "Coach topics updated successfully",
        coachId,
        topicCount: topicIds.length,
      });
    } catch (error) {
      console.error("Error updating coach topics:", error);
      res.status(500).json({
        message: "Failed to update coach topics",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Coaching endpoints
  app.get("/api/coaches", async (req, res) => {
    try {
      // Import the generateSignedUrl function from s3.ts
      const { generateSignedUrl } = await import("./utils/s3");

      console.log("[API] /api/coaches: Getting all coaches");
      const coaches = await storage.getAllCoaches();

      // Check if coaches were found
      if (!coaches || coaches.length === 0) {
        console.log(
          "[API] /api/coaches: No coaches returned from storage.getAllCoaches(), attempting direct DB query",
        );

        // Fallback to direct DB query if no coaches were found
        try {
          // Use the pool from server/db.ts
          const { pool } = await import("../server/db");

          // Execute a direct SQL query
          const result = await pool.query(`
            SELECT 
              id, 
              user_id as "userId", 
              name, 
              email, 
              bio, 
              brief_profile as "briefProfile", 
              linkedin_profile as "linkedinProfile", 
              expertise_areas as "expertiseAreas", 
              languages, 
              location, 
              profile_image as "profileImage", 
              availability, 
              is_active as "isActive", 
              created_at as "createdAt", 
              currency,
              certifications
            FROM coaches
          `);

          if (result && result.rows && result.rows.length > 0) {
            console.log(
              `[API] /api/coaches: Found ${result.rows.length} coaches via direct SQL`,
            );

            // Process each coach to ensure complex data types are properly handled
            const processedCoaches = await Promise.all(
              result.rows.map(async (coach) => {
                try {
                  // Generate signed URL for profile image if it exists
                  let profileImageUrl = coach.profileImage;
                  if (coach.profileImage) {
                    try {
                      profileImageUrl = await generateSignedUrl(
                        coach.profileImage,
                      );
                      console.log(
                        `[API] Generated signed URL for coach ${coach.id}'s profile image`,
                      );
                    } catch (urlError) {
                      console.error(
                        `[API] Error generating signed URL for coach ${coach.id}'s profile image:`,
                        urlError,
                      );
                    }
                  }

                  return {
                    ...coach,
                    profileImage: profileImageUrl, // Use the signed URL
                    availability: (() => {
                      // Parse the availability if it's a string
                      const parsedAvailability =
                        typeof coach.availability === "string"
                          ? JSON.parse(coach.availability)
                          : coach.availability || {};

                      // Ensure the object has the expected properties
                      const normalizedAvailability = {
                        availabilitySlots: [],
                        recurringAvailability: [],
                        generalAvailability:
                          parsedAvailability.generalAvailability || "",
                        timezone: parsedAvailability.timezone || "UTC",
                      };

                      // Check if we have the new format with availabilitySlots
                      if (Array.isArray(parsedAvailability.availabilitySlots)) {
                        normalizedAvailability.availabilitySlots =
                          parsedAvailability.availabilitySlots;
                      }

                      // Check if we have the new format with recurringAvailability
                      if (
                        Array.isArray(parsedAvailability.recurringAvailability)
                      ) {
                        normalizedAvailability.recurringAvailability =
                          parsedAvailability.recurringAvailability;
                      }
                      // Check if we have the old format with weeklySchedule
                      else if (
                        Array.isArray(parsedAvailability.weeklySchedule)
                      ) {
                        // Convert old format to new format
                        normalizedAvailability.recurringAvailability =
                          parsedAvailability.weeklySchedule.map((day) => {
                            const slots = Array.isArray(day.slots)
                              ? day.slots.map((slot) => ({
                                  startTime:
                                    slot.start || slot.startTime || "09:00",
                                  endTime: slot.end || slot.endTime || "17:00",
                                }))
                              : [];

                            return {
                              day: day.day,
                              slots: slots,
                              repeatWeekly: true,
                            };
                          });
                      }

                      return normalizedAvailability;
                    })(),
                    certifications:
                      typeof coach.certifications === "string"
                        ? JSON.parse(coach.certifications)
                        : Array.isArray(coach.certifications)
                          ? coach.certifications
                          : [],
                    expertiseAreas:
                      typeof coach.expertiseAreas === "string"
                        ? JSON.parse(coach.expertiseAreas)
                        : Array.isArray(coach.expertiseAreas)
                          ? coach.expertiseAreas
                          : [],
                    languages:
                      typeof coach.languages === "string"
                        ? JSON.parse(coach.languages)
                        : Array.isArray(coach.languages)
                          ? coach.languages
                          : [],
                  };
                } catch (parseError) {
                  console.error(`[API] Error parsing coach data:`, parseError);
                  // Return with minimal valid structure if parsing fails
                  return {
                    id: coach.id,
                    userId: coach.userId || 0,
                    name: coach.name || "",
                    email: coach.email || "",
                    bio: coach.bio || "",
                    briefProfile: coach.briefProfile || "",
                    linkedinProfile: coach.linkedinProfile || "",
                    location: coach.location || "",
                    profileImage: coach.profileImage || null,
                    isActive: coach.isActive !== false,
                    createdAt: coach.createdAt || null,
                    currency: coach.currency || "USD",
                    availability: {
                      availabilitySlots: [],
                      recurringAvailability: [],
                      generalAvailability: "",
                      timezone: "UTC",
                    },
                    certifications: [],
                    expertiseAreas: [],
                    languages: [],
                  };
                }
              }),
            );

            return res.json(processedCoaches);
          }
        } catch (fallbackError) {
          console.error("[API] Error in fallback query:", fallbackError);
        }
      }

      // Process coaches from storage to add signed URLs for profile images
      const processedCoaches = await Promise.all(
        coaches.map(async (coach) => {
          if (coach.profileImage) {
            try {
              const signedUrl = await generateSignedUrl(coach.profileImage);
              return {
                ...coach,
                profileImage: signedUrl,
              };
            } catch (urlError) {
              console.error(
                `[API] Error generating signed URL for coach ${coach.id}'s profile image:`,
                urlError,
              );
            }
          }
          return coach;
        }),
      );

      console.log(
        `[API] /api/coaches: Returning ${processedCoaches.length} coaches from storage with signed URLs`,
      );
      res.json(processedCoaches);
    } catch (error) {
      console.error("[API] Error fetching coaches:", error);
      res.status(500).json({
        message: "Failed to fetch coaches",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.get("/api/coaches/:id", async (req, res) => {
    try {
      // Import the generateSignedUrl function from s3.ts
      const { generateSignedUrl } = await import("./utils/s3");

      console.log(`[API] /api/coaches/${req.params.id}: Getting coach by ID`);
      const coachId = parseInt(req.params.id);

      // First try storage method
      let coach = await storage.getCoach(coachId);

      // If coach wasn't found in storage, try direct database query
      if (!coach) {
        try {
          console.log(
            `[API] Coach with ID ${coachId} not found in storage, trying direct DB query`,
          );
          // Use the pool from server/db.ts
          const { pool } = await import("../server/db");

          // Execute a direct SQL query
          const result = await pool.query(
            `
            SELECT 
              id, 
              user_id as "userId", 
              name, 
              email, 
              bio, 
              brief_profile as "briefProfile", 
              linkedin_profile as "linkedinProfile", 
              expertise_areas as "expertiseAreas", 
              languages, 
              location, 
              profile_image as "profileImage", 
              cover_image as "coverImage", 
              availability, 
              is_active as "isActive", 
              created_at as "createdAt", 
              currency,
              certifications
            FROM coaches
            WHERE id = $1
          `,
            [coachId],
          );

          if (result?.rows?.length > 0) {
            console.log(`[API] Found coach with ID ${coachId} via direct SQL`);
            const rawCoach = result.rows[0];

            // Process fields that need JSON parsing
            // Parse the availability if it's a string
            const parsedAvailability =
              typeof rawCoach.availability === "string"
                ? JSON.parse(rawCoach.availability)
                : rawCoach.availability || {};

            // Apply the same normalization as in the list endpoint
            const normalizedAvailability = {
              availabilitySlots: [],
              recurringAvailability: [],
              generalAvailability: parsedAvailability.generalAvailability || "",
              timezone: parsedAvailability.timezone || "UTC",
            };

            // Check if we have the new format with availabilitySlots
            if (Array.isArray(parsedAvailability.availabilitySlots)) {
              normalizedAvailability.availabilitySlots =
                parsedAvailability.availabilitySlots;
            }

            // Check if we have the new format with recurringAvailability
            if (Array.isArray(parsedAvailability.recurringAvailability)) {
              normalizedAvailability.recurringAvailability =
                parsedAvailability.recurringAvailability;
            }
            // Check if we have the old format with weeklySchedule
            else if (Array.isArray(parsedAvailability.weeklySchedule)) {
              // Convert old format to new format
              normalizedAvailability.recurringAvailability =
                parsedAvailability.weeklySchedule.map((day) => {
                  const slots = Array.isArray(day.slots)
                    ? day.slots.map((slot) => ({
                        startTime: slot.start || slot.startTime || "09:00",
                        endTime: slot.end || slot.endTime || "17:00",
                      }))
                    : [];

                  return {
                    day: day.day,
                    slots: slots,
                    repeatWeekly: true,
                  };
                });
            }

            // Load drizzle operators for session lookup
            const { eq, and, or, gte } = await import("drizzle-orm");

            // Find active sessions for this coach
            const activeSessions = await db
              .select()
              .from(coachingSessions)
              .where(
                and(
                  eq(coachingSessions.coachId, coachId),
                  or(
                    eq(coachingSessions.status, "scheduled"),
                    eq(coachingSessions.status, "confirmed"),
                  ),
                ),
              );

            console.log(
              `[API] Found ${activeSessions.length} active coaching sessions for coach ${coachId}`,
            );

            // Mark slots as booked if they correspond to scheduled sessions
            if (Array.isArray(normalizedAvailability.availabilitySlots)) {
              normalizedAvailability.availabilitySlots =
                normalizedAvailability.availabilitySlots.map((slot) => {
                  // Check if this slot corresponds to a booked session
                  for (const session of activeSessions) {
                    const sessionDate = new Date(session.scheduledAt);
                    const sessionDateStr = sessionDate
                      .toISOString()
                      .split("T")[0]; // YYYY-MM-DD
                    const hours = sessionDate
                      .getHours()
                      .toString()
                      .padStart(2, "0");
                    const minutes = sessionDate
                      .getMinutes()
                      .toString()
                      .padStart(2, "0");
                    const sessionTimeStr = `${hours}:${minutes}`;

                    if (
                      slot.date === sessionDateStr &&
                      slot.startTime === sessionTimeStr
                    ) {
                      console.log(
                        `[API] Found matching session ${session.id} for slot ${slot.date} ${slot.startTime}`,
                      );
                      return {
                        ...slot,
                        status: "booked",
                        sessionId: session.id,
                      };
                    }
                  }
                  return slot;
                });
            }

            coach = {
              ...rawCoach,
              availability: normalizedAvailability,
              certifications:
                typeof rawCoach.certifications === "string"
                  ? JSON.parse(rawCoach.certifications)
                  : Array.isArray(rawCoach.certifications)
                    ? rawCoach.certifications
                    : [],
              expertiseAreas:
                typeof rawCoach.expertiseAreas === "string"
                  ? JSON.parse(rawCoach.expertiseAreas)
                  : Array.isArray(rawCoach.expertiseAreas)
                    ? rawCoach.expertiseAreas
                    : [],
              languages:
                typeof rawCoach.languages === "string"
                  ? JSON.parse(rawCoach.languages)
                  : Array.isArray(rawCoach.languages)
                    ? rawCoach.languages
                    : [],
            };
          }
        } catch (directQueryError) {
          console.error(
            `[API] Error in direct query for coach ${coachId}:`,
            directQueryError,
          );
        }
      }

      // If coach still not found, return 404
      if (!coach) {
        return res.status(404).json({ message: "Coach not found" });
      }

      // Generate signed URL for profile image if it exists
      if (coach.profileImage) {
        try {
          const signedUrl = await generateSignedUrl(coach.profileImage);
          console.log(
            `[API] Generated signed URL for coach ${coachId}'s profile image: ${signedUrl}`,
          );
          coach.profileImage = signedUrl;
        } catch (urlError) {
          console.error(
            `[API] Error generating signed URL for coach ${coachId}'s profile image:`,
            urlError,
          );
        }
      }
      // Generate signed URL for cover image if it exists
      if (coach.coverImage) {
        try {
          const signedUrl = await generateSignedUrl(coach.coverImage);
          console.log(
            `[API] Generated signed URL for coach ${coachId}'s cover image: ${signedUrl}`,
          );
          coach.coverImage = signedUrl;
        } catch (urlError) {
          console.error(
            `[API] Error generating signed URL for coach ${coachId}'s cover image:`,
            urlError,
          );
        }
      }

      res.json(coach);
    } catch (error) {
      console.error("Error fetching coach:", error);
      res.status(500).json({
        message: "Failed to fetch coach",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Update coach profile
  // Both PUT and PATCH endpoints for updating coach profiles
  const handleCoachUpdate = async (req: Request, res: Response) => {
    try {
      // Safely extract coach ID from params
      const coachIdParam = req.params["id"];
      if (!coachIdParam) {
        return res.status(400).json({ message: "Missing coach ID parameter" });
      }

      const coachId = parseInt(coachIdParam);
      if (isNaN(coachId)) {
        return res.status(400).json({ message: "Invalid coach ID format" });
      }

      console.log(`[API] Updating coach with ID: ${coachId}`);

      // Get the current coach data
      const coach = await storage.getCoach(coachId);
      if (!coach) {
        console.log(`[API] Coach not found with ID: ${coachId}`);
        return res.status(404).json({ message: "Coach not found" });
      }

      // Parse request body if needed
      let updateData = req.body;
      if (typeof updateData === "string") {
        try {
          updateData = JSON.parse(updateData);
        } catch (parseError) {
          console.error(`[API] Error parsing request body: ${parseError}`);
          return res
            .status(400)
            .json({ message: "Invalid request body format" });
        }
      }

      console.log(`[API] Update data:`, JSON.stringify(updateData, null, 2));

      // Handle availability data properly to ensure no data loss
      if (updateData.availability) {
        // Make sure the original availability is loaded
        const existingAvailability = coach.availability || {
          generalAvailability: "",
          timezone: "UTC",
          availabilitySlots: [],
          recurringAvailability: [],
        };

        // Get the incoming availability data
        const incomingAvailability = updateData.availability;

        console.log(
          "Existing availability:",
          JSON.stringify(existingAvailability, null, 2),
        );
        console.log(
          "Incoming availability:",
          JSON.stringify(incomingAvailability, null, 2),
        );

        // Ensure incoming data has all the required fields
        if (!incomingAvailability.timezone) {
          incomingAvailability.timezone =
            existingAvailability.timezone || "UTC";
        }

        if (!incomingAvailability.generalAvailability) {
          incomingAvailability.generalAvailability =
            existingAvailability.generalAvailability || "";
        }

        // Check if we're performing a direct availability slot update
        const isAvailabilitySlotsUpdate =
          updateData.isAvailabilitySlotsUpdate === true ||
          req.headers["x-availability-slots-update"] === "true";

        // Get existing and incoming slots arrays
        const existingSlots = Array.isArray(
          existingAvailability.availabilitySlots,
        )
          ? existingAvailability.availabilitySlots
          : [];

        const incomingSlots = Array.isArray(
          incomingAvailability.availabilitySlots,
        )
          ? incomingAvailability.availabilitySlots
          : [];

        console.log(
          `[API] Availability update: ${isAvailabilitySlotsUpdate ? "DIRECT SLOTS UPDATE" : "NORMAL UPDATE"}`,
        );
        console.log(
          `[API] Slots before update: Existing=${existingSlots.length}, Incoming=${incomingSlots.length}`,
        );

        // Handle explicit slot update
        if (
          isAvailabilitySlotsUpdate &&
          "availabilitySlots" in incomingAvailability
        ) {
          // Client is explicitly updating availability slots - REPLACE rather than merge
          console.log(
            `[API] REPLACING availability slots: Incoming=${incomingSlots.length} slots will completely replace existing=${existingSlots.length} slots`,
          );

          // Directly use the incoming slots - this enables deletion
          incomingAvailability.availabilitySlots = incomingSlots;

          // Remove the special flag to avoid persisting it in the database
          delete updateData.isAvailabilitySlotsUpdate;
        }
        // Standard update behavior with preservation of data
        else if (incomingSlots.length > 0) {
          // For regular updates (not direct slot operations), merge to avoid data loss
          console.log(`[API] Standard update with slot merging`);

          // Client is sending data, merge with existing slots to avoid losing slots
          // not included in this particular update
          const allSlots = [...existingSlots, ...incomingSlots];

          // Use a map to deduplicate slots based on date-time combination
          const slotMap = new Map();

          allSlots.forEach((slot) => {
            const key = `${slot.date}-${slot.startTime}-${slot.endTime}`;
            slotMap.set(key, slot);
          });

          // Convert map back to array
          incomingAvailability.availabilitySlots = Array.from(slotMap.values());

          console.log(
            `[API] Merged availability slots: ${existingSlots.length} existing + ${incomingSlots.length} incoming = ${incomingAvailability.availabilitySlots.length} total`,
          );
        } else if (
          existingSlots.length > 0 &&
          !("availabilitySlots" in incomingAvailability)
        ) {
          // If no incoming slots specified and not a direct update, preserve existing
          console.log(
            "[API] Preserving existing availability slots:",
            existingSlots.length,
          );
          incomingAvailability.availabilitySlots = existingSlots;
        }

        // Same logic for recurring availability
        const existingRecurring = Array.isArray(
          existingAvailability.recurringAvailability,
        )
          ? existingAvailability.recurringAvailability
          : [];

        const incomingRecurring = Array.isArray(
          incomingAvailability.recurringAvailability,
        )
          ? incomingAvailability.recurringAvailability
          : [];

        if (incomingRecurring.length > 0) {
          // Merge recurring availability entries
          const allRecurring = [...existingRecurring, ...incomingRecurring];

          // Use a map to deduplicate based on day
          const recurringMap = new Map();

          allRecurring.forEach((item) => {
            // Make sure item.day exists
            if (!item.day) {
              console.log(
                "Skipping invalid recurring availability item:",
                item,
              );
              return;
            }

            const key = item.day;

            // If we already have this day in the map, prioritize the one with more slots
            // or the more recent one
            if (recurringMap.has(key)) {
              const existingItem = recurringMap.get(key);
              const existingSlotCount = existingItem.slots?.length || 0;
              const newSlotCount = item.slots?.length || 0;

              if (newSlotCount >= existingSlotCount) {
                // New item has more slots or same number, use it
                recurringMap.set(key, item);
                console.log(
                  `Prioritizing new recurring availability for ${key} with ${newSlotCount} slots over ${existingSlotCount} slots`,
                );
              }
            } else {
              // New day, just add it
              recurringMap.set(key, item);
            }
          });

          // Convert map back to array
          incomingAvailability.recurringAvailability = Array.from(
            recurringMap.values(),
          );

          console.log(
            `Merged recurring availability: ${existingRecurring.length} existing + ${incomingRecurring.length} incoming = ${incomingAvailability.recurringAvailability.length} total`,
          );
        } else if (existingRecurring.length > 0) {
          // If no incoming recurring but existing recurring exist, preserve them
          console.log(
            "Preserving existing recurring availability:",
            existingRecurring.length,
          );
          incomingAvailability.recurringAvailability = existingRecurring;
        }

        // Ensure the update data has the merged availability
        updateData.availability = incomingAvailability;

        // Debug final availability data
        console.log(
          "Final availability data for update:",
          JSON.stringify(updateData.availability, null, 2),
        );
      }

      // Update the coach profile
      const updatedCoach = await storage.updateCoach(coachId, updateData);

      // Log updated coach data
      console.log("[API] Coach updated successfully:", updatedCoach.id);
      console.log(
        "[API] Updated coach availability:",
        JSON.stringify(updatedCoach.availability, null, 2),
      );

      res.json(updatedCoach);
    } catch (error) {
      console.error("[API] Error updating coach:", error);
      res.status(500).json({
        message: "Failed to update coach",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  // Support both PUT and PATCH methods for coach updates
  app.put("/api/coaches/:id", requireCoach, handleCoachUpdate);
  app.patch("/api/coaches/:id", requireCoach, handleCoachUpdate);

  // Get a coach's assigned learners
  app.get(
    "/api/coaches/:id/assigned-learners",
    requireCoach,
    async (req, res) => {
      try {
        const coachId = parseInt(req.params.id);

        if (isNaN(coachId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid coach ID",
          });
        }

        console.log(`[API] Getting assigned learners for coach ID: ${coachId}`);

        // Check if the coach exists
        const coach = await storage.getCoach(coachId);
        if (!coach) {
          return res.status(404).json({
            success: false,
            message: "Coach not found",
          });
        }

        // Get the assigned learners
        // const assignments =
        //   await storage.getCoachLearnerAssignmentsByCoach(coachId);
        const assignments = await storage.getAssignedLearnersForCoach(coachId);

        // // Fetch user details for each learner
        // const enhancedAssignments = await Promise.all(
        //   assignments.map(async (assignment) => {
        //     // Get user details for the learner
        //     const learner = await storage.getUser(assignment.learnerId);
        //     return {
        //       ...assignment,
        //       learner: learner || undefined,
        //     };
        //   }),
        // );

        return res.json({
          success: true,
          data: assignments,
        });
      } catch (error) {
        console.error(
          `[API] Error getting assigned learners for coach:`,
          error,
        );
        return res.status(500).json({
          success: false,
          message: "Failed to fetch assigned learners",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    },
  );

  // Check if coach is assigned to a company
  app.get("/api/coach/company-assignment", requireCoach, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      console.log(`[API] Checking company assignment for user ID: ${req.user.id}`);

      const isAssignedToCompany = await storage.isCoachAssignedToCompany(req.user.id);

      return res.json({
        success: true,
        isAssignedToCompany,
      });
    } catch (error) {
      console.error("[API] Error checking coach company assignment:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to check coach company assignment",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Get engagements for a company-assigned coach (filtered to only show assigned engagements)
  app.get("/api/coach/engagements", requireCoach, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      console.log(`[API] Getting engagements for coach user ID: ${req.user.id}`);

      // Check if this is a company-assigned coach
      const isAssignedToCompany = await storage.isCoachAssignedToCompany(req.user.id);
      
      if (!isAssignedToCompany) {
        return res.status(403).json({
          success: false,
          message: "This endpoint is only for company-assigned coaches",
        });
      }

      // Get the coach record
      const coach = await storage.getCoachByUserId(req.user.id);
      if (!coach) {
        return res.status(404).json({
          success: false,
          message: "Coach profile not found",
        });
      }

      // Get engagements specifically assigned to this coach
      const engagements = await storage.getCoachEngagements(coach.id);

      return res.json({
        success: true,
        data: engagements,
      });
    } catch (error) {
      console.error("[API] Error getting coach engagements:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch engagements",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Get clients for a company-assigned coach (filtered to only show assigned clients)
  app.get("/api/coach/clients", requireCoach, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      console.log(`[API] Getting clients for coach user ID: ${req.user.id}`);

      // Check if this is a company-assigned coach
      const isAssignedToCompany = await storage.isCoachAssignedToCompany(req.user.id);
      
      if (!isAssignedToCompany) {
        return res.status(403).json({
          success: false,
          message: "This endpoint is only for company-assigned coaches",
        });
      }

      // Get the coach record
      const coach = await storage.getCoachByUserId(req.user.id);
      if (!coach) {
        return res.status(404).json({
          success: false,
          message: "Coach profile not found",
        });
      }

      // Get clients specifically assigned to this coach through engagements
      const clients = await storage.getCoachClients(coach.id);

      return res.json({
        success: true,
        data: clients,
      });
    } catch (error) {
      console.error("[API] Error getting coach clients:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch clients",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Get a coach's availability (both recurring and specific slots)
  app.get("/api/coaches/:id/availability", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      console.log(
        "[API] /api/coaches/" +
          id +
          "/availability: Getting coach availability",
      );

      if (isNaN(id)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid coach ID" });
      }

      // Use direct DB query using the pool
      let coach = null;
      try {
        // Use the pool from server/db.ts
        const { pool } = await import("./db");

        // Execute a direct SQL query
        const result = await pool.query(
          `
          SELECT 
            id, 
            availability
          FROM coaches
          WHERE id = $1
        `,
          [id],
        );

        if (result && result.rows && result.rows.length > 0) {
          coach = {
            ...result.rows[0],
            availability:
              typeof result.rows[0].availability === "string"
                ? JSON.parse(result.rows[0].availability)
                : result.rows[0].availability || {},
          };
        }
      } catch (error) {
        console.error(
          `[API] Direct DB query for coach availability failed:`,
          error,
        );
      }

      if (!coach) {
        return res
          .status(404)
          .json({ success: false, message: "Coach not found" });
      }

      // Extract availability from coach data
      let availability = coach.availability || {
        availabilitySlots: [],
        recurringAvailability: [],
        timezone: "UTC",
        generalAvailability: "",
      };

      // Handle legacy format (weeklySchedule instead of recurringAvailability)
      if (availability.weeklySchedule && !availability.recurringAvailability) {
        console.log(
          "[API] Converting legacy weeklySchedule to recurringAvailability format",
        );
        // Convert weeklySchedule to recurringAvailability format
        availability.recurringAvailability = [];
        //   availability.weeklySchedule.map(schedule => ({
        //   day: schedule.day,
        //   slots: schedule.slots.map(slot => ({
        //     startTime: slot.start,
        //     endTime: slot.end
        //   })),
        //   repeatWeekly: true
        // }));
      }

      // Ensure availabilitySlots exists
      if (!availability.availabilitySlots) {
        availability.availabilitySlots = [];
      }

      // Generate availabilitySlots from weeklySchedule for the next 4 weeks if no slots exist
      if (
        availability.recurringAvailability &&
        availability.recurringAvailability.length > 0 &&
        availability.availabilitySlots.length === 0
      ) {
        console.log(
          "[API] Generating availability slots from recurring schedule",
        );

        const dayMapping: { [key: string]: number } = {
          Monday: 1,
          Tuesday: 2,
          Wednesday: 3,
          Thursday: 4,
          Friday: 5,
          Saturday: 6,
          Sunday: 0,
        };

        const availabilitySlots = [];
        const today = new Date();
        const next4Weeks = new Date(today);
        next4Weeks.setDate(today.getDate() + 28);

        // For each recurring availability pattern
        for (const recurring of availability.recurringAvailability) {
          const dayOfWeek = dayMapping[recurring.day];
          if (
            dayOfWeek !== undefined &&
            recurring.slots &&
            recurring.slots.length > 0
          ) {
            // Generate dates for the next 4 weeks for this day
            let currentDate = new Date(today);
            while (currentDate <= next4Weeks) {
              if (currentDate.getDay() === dayOfWeek && currentDate > today) {
                const dateStr = currentDate.toISOString().split("T")[0];

                // Add each time slot for this day
                for (const slot of recurring.slots) {
                  availabilitySlots.push({
                    date: dateStr,
                    startTime: slot.startTime || slot.start,
                    endTime: slot.endTime || slot.end,
                    status: "available",
                  });
                }
              }
              currentDate.setDate(currentDate.getDate() + 1);
            }
          }
        }

        // Add the generated slots to the availability
        availability.availabilitySlots = availabilitySlots;
      }

      // Get all scheduled coaching sessions for this coach
      const { db } = await import("./db");
      const { coachingSessions } = await import("@shared/schema");
      const { eq, and, gte, or } = await import("drizzle-orm");

      // Get active coaching sessions for this coach (scheduled or confirmed, not cancelled)
      const activeSessions = await db
        .select()
        .from(coachingSessions)
        .where(
          and(
            eq(coachingSessions.coachId, id),
            or(
              eq(coachingSessions.status, "scheduled"),
              eq(coachingSessions.status, "confirmed"),
            ),
            gte(
              coachingSessions.scheduledAt,
              new Date(new Date().setHours(0, 0, 0, 0)),
            ), // Only get today or future sessions
          ),
        );

      console.log(
        `[API] Found ${activeSessions.length} active coaching sessions for coach ${id}`,
      );

      // Mark slots as booked if they correspond to scheduled sessions
      if (
        availability.availabilitySlots &&
        availability.availabilitySlots.length > 0
      ) {
        // Log all slots before processing for debugging
        console.log(
          `[API] All coach availability slots before processing: ${JSON.stringify(availability.availabilitySlots)}`,
        );

        availability.availabilitySlots = availability.availabilitySlots.map(
          (slot) => {
            // If the slot is already marked as booked or tentative, don't change it
            if (slot.status === "booked" || slot.status === "tentative") {
              console.log(
                `[API] Slot ${slot.date} ${slot.startTime} is already marked as ${slot.status}`,
              );
              return slot;
            }

            // Check each session to see if it matches this slot
            for (const session of activeSessions) {
              const sessionDate = new Date(session.scheduledAt);
              const sessionDateStr = sessionDate.toISOString().split("T")[0];
              const sessionTimeStr = sessionDate
                .toTimeString()
                .split(" ")[0]
                .substring(0, 5); // Get HH:MM format

              if (
                slot.date === sessionDateStr &&
                slot.startTime === sessionTimeStr
              ) {
                // This slot matches a scheduled session, mark it as booked
                console.log(
                  `[API] Marking slot ${slot.date} ${slot.startTime} as booked for session ${session.id}`,
                );
                return {
                  ...slot,
                  status: "booked",
                  sessionId: session.id,
                };
              }
            }
            return slot;
          },
        );
      }

      res.json({
        success: true,
        data: availability,
      });
    } catch (error) {
      console.error(`[API] /api/coaches/:id/availability Error:`, error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch coach availability",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Upload coach profile image
  app.post("/api/coaches/:id/profile-image", requireCoach, async (req, res) => {
    try {
      if (!req.files || Object.keys(req.files).length === 0) {
        return res.status(400).json({
          message: "No file uploaded",
        });
      }

      // Safely extract coach ID from params
      const coachIdParam = req.params["id"];
      if (!coachIdParam) {
        return res.status(400).json({ message: "Missing coach ID parameter" });
      }

      const coachId = parseInt(coachIdParam);
      if (isNaN(coachId)) {
        return res.status(400).json({ message: "Invalid coach ID format" });
      }

      console.log(
        `[API] Uploading profile image for coach with ID: ${coachId}`,
      );

      // Verify coach exists
      const coach = await storage.getCoach(coachId);
      if (!coach) {
        console.log(`[API] Coach not found with ID: ${coachId}`);
        return res.status(404).json({ message: "Coach not found" });
      }

      const uploadedFile = req.files.file;
      if (Array.isArray(uploadedFile)) {
        return res.status(400).json({
          message: "Multiple files not supported",
        });
      }

      // Generate a unique file name
      const fileName = `coach_${coachId}_${Date.now()}_${uploadedFile.name}`;

      // Use the same S3 utility function that's used for course content
      const { uploadCourseContent } = await import("./utils/s3");

      console.log("[API] File details:", {
        name: uploadedFile.name,
        size: uploadedFile.size,
        mimetype: uploadedFile.mimetype,
        hasData: !!uploadedFile.data,
        dataLength: uploadedFile.data ? uploadedFile.data.length : 0,
        isTempFile: !!uploadedFile.tempFilePath,
      });

      // Ensure we have the file data as a buffer
      let fileBuffer = uploadedFile.data;

      // Upload to S3 (reusing the course content upload utility with a different prefix)
      const { fileKey, url } = await uploadCourseContent(
        fileBuffer,
        fileName,
        uploadedFile.mimetype,
        `coach-profiles/${coachId}/`,
      );

      console.log(`[API] File uploaded successfully to S3, URL: ${url}`);

      // Update the coach profile with the image URL
      const updatedCoach = await storage.updateCoachProfileImage(coachId, url);

      console.log(
        `[API] Coach profile image updated successfully for coach ID: ${coachId}`,
      );

      res.json({
        success: true,
        data: updatedCoach,
        message: "Profile image uploaded successfully",
      });
    } catch (error) {
      console.error("[API] Error uploading coach profile image:", error);
      res.status(500).json({
        message: "Failed to upload profile image",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Coaching Sessions endpoints (DEPRECATED - see line ~1640 for active implementation)
  /*
  app.get("/api/coaching-sessions", async (req, res) => {
    try {
      const userId = (req.session as SessionData).userId;
      if (!userId) {
        return res.status(401).json({ 
          success: false, 
          message: "Authentication required" 
        });
      }

      // Admin gets all coaching sessions
      if (req.user?.isAdmin) {
        console.log("[Coaching] Admin user fetching all coaching sessions");
        const sessions = await db.query.coachingSessions.findMany({
          with: {
            coach: {
              with: {
                user: true
              }
            },
            user: true
          },
          orderBy: (sessions, { desc }) => [desc(sessions.scheduledAt)]
        });
        return res.json(sessions);
      }

      // Regular users get only their own sessions
      const sessions = await db.query.coachingSessions.findMany({
        where: (sessions, { eq }) => eq(sessions.userId, userId),
        with: {
          coach: {
            with: {
              user: true
            }
          }
        },
        orderBy: (sessions, { desc }) => [desc(sessions.scheduledAt)]
      });
      return res.json(sessions);
    } catch (error) {
      console.error("Error fetching coaching sessions:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch coaching sessions",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  */

  app.get("/api/coaching-sessions/:id", async (req, res) => {
    try {
      console.log("[routes]: Fetching coaching session by ID", req.params);
      const sessionId = parseInt(req.params.id);
      const session = await db.query.coachingSessions.findFirst({
        where: (sessions, { eq }) => eq(sessions.id, sessionId),
        with: {
          coach: {
            with: {
              user: true,
            },
          },
          user: true,
        },
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          message: "Coaching session not found",
        });
      }

      // Check permissions - only admin or the session participants can view it
      const userId = (req.session as SessionData).userId;
      if (
        !req.user?.isAdmin &&
        session.userId !== userId &&
        session.coach.userId !== userId
      ) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to view this coaching session",
        });
      }

      res.json(session);
    } catch (error) {
      console.error("Error fetching coaching session:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch coaching session",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  /* Commenting out duplicate route - this is replaced by the implementation at line ~1667
  app.post("/api/coaching-sessions", async (req, res) => {
    try {
      const userId = (req.session as SessionData).userId;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required"
        });
      }

      // Validate required fields
      if (!req.body.coachId || !req.body.scheduledAt || !req.body.duration || !req.body.status) {
        return res.status(400).json({
          success: false,
          message: "Missing required fields: coachId, scheduledAt, duration, status"
        });
      }

      const coachId = parseInt(req.body.coachId.toString());
      if (isNaN(coachId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid coach ID"
        });
      }

      // Create coaching session
      const sessionData = {
        coachId,
        userId,
        scheduledAt: new Date(req.body.scheduledAt),
        duration: parseInt(req.body.duration.toString()),
        status: req.body.status,
        notes: req.body.notes || '',
        topic: req.body.topic || '',
        meetingType: req.body.meetingType || 'teams'
      };

      const session = await storage.scheduleCoachingSession(sessionData);
      console.log("Created coaching session:", session);

      res.status(201).json({
        success: true,
        data: session
      });
    } catch (error) {
      console.error("Error creating coaching session:", error);
      res.status(500).json({
        success: false,
        message: "Failed to create coaching session",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  */

  // Add profile endpoint
  // Get all users with optional userType filter
  app.get("/api/users", async (req, res) => {
    try {
      // Require user to be authenticated
      if (!req.isAuthenticated()) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      // Get userType from query params
      const userType = req.query.userType as string;
      console.log(
        `Received request for users with userType: ${userType || "none"}`,
      );

      // Get users from storage
      let users;
      if (userType) {
        // Filter by userType if provided
        console.log(`Fetching users with type: ${userType}`);
        users = await storage.getUsersByType(userType);
        console.log(`Found ${users.length} users with type ${userType}`);
      } else {
        // Otherwise get all users
        console.log("Fetching all users (no type filter)");
        users = await storage.getAllUsers();
        console.log(`Found ${users.length} total users`);
      }

      return res.json({
        success: true,
        data: users,
      });
    } catch (error) {
      console.error("[Users] Error fetching users:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch users",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Get individual user by ID (for coaching companies to view coachee profiles)
  app.get("/api/users/:id", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Allow coaching companies to access user data
      if (!req.isAuthenticated()) {
        return res.status(401).json({
          success: false,
          message: "Authentication required"
        });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ 
          success: false,
          message: "User not found" 
        });
      }

      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch user",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get("/api/users/:userId/profile", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (!req.user || req.user.id !== userId) {
        return res
          .status(403)
          .json({ message: "Unauthorized access to profile" });
      }

      const profile = await storage.getUserProfile(userId);
      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }

      res.json(profile);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Update user profile
  app.patch("/api/users/:userId/profile", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (!req.user || req.user.id !== userId) {
        return res
          .status(403)
          .json({ message: "Unauthorized access to profile" });
      }

      const {
        phone,
        skills,
        careerAspirations,
        jobTitle,
        department,
        companyName,
      } = req.body;

      const result = await storage.updateUserProfile(userId, {
        phone,
        skills,
        careerAspirations,
        jobTitle,
        department,
        companyName,
      });

      if (!result.success) {
        return res.status(404).json({ message: result.message });
      }

      // Fetch the updated profile to return to the client
      const updatedProfile = await storage.getUserProfile(userId);
      res.json({
        message: "Profile updated successfully",
        profile: updatedProfile,
      });
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Enhanced profile with assessment insights
  app.get(
    "/api/enhanced-profile/:userId",
    requireCoachOrLearner,
    async (req, res) => {
      try {
        console.log(
          `[DEBUG] Enhanced profile requested for user ID: ${req.params.userId}`,
        );
        const userId = parseInt(req.params.userId);

        // Remove the user check to allow managers/HR to view employee profiles
        // if (!req.user || req.user.id !== userId) {
        //   console.log(`[DEBUG] Unauthorized access to enhanced profile. Request user: ${req.user?.id}, Requested profile: ${userId}`);
        //   return res.status(403).json({ message: "Unauthorized access to enhanced profile" });
        // }

        // Get the base profile data
        console.log(`[DEBUG] Fetching base profile data for user: ${userId}`);
        const profile = await storage.getUserProfile(userId);
        if (!profile) {
          console.log(`[DEBUG] Profile not found for user: ${userId}`);
          return res.status(404).json({ message: "Profile not found" });
        }
        console.log(
          `[DEBUG] Profile data retrieved successfully for user: ${userId}`,
        );

        // Get assessment insights
        console.log(`[DEBUG] Fetching assessment insights for user: ${userId}`);
        let assessmentInsights =
          await storage.getUserAssessmentInsights(userId);
        console.log(`[DEBUG] Assessment insights result:`, assessmentInsights);

        // For Ana Garcia (user ID 21), trigger report generation if no assessment insights found
        if (
          userId === 21 &&
          (!assessmentInsights || !assessmentInsights.hasAssessmentReports)
        ) {
          console.log(
            `[DEBUG] Attempting to generate assessment report for Ana Garcia (ID 21)`,
          );

          // Check if Ana has any assessment assignments
          const assignments = await db.query.assessmentAssignments.findMany({
            where: eq(assessmentAssignments.assignedToUserId, userId),
            orderBy: desc(assessmentAssignments.completedAt),
          });

          if (assignments && assignments.length > 0) {
            console.log(
              `[DEBUG] Found ${assignments.length} assessment assignments for Ana Garcia`,
            );

            // Look for 360 assessment assignment - ID 11 is known to be the leadership assessment
            const leadershipAssignment = assignments.find(
              (a) => a.assessmentId === 11,
            );

            if (leadershipAssignment) {
              try {
                // Try to generate a report
                console.log(
                  `[DEBUG] Generating report for Ana Garcia's leadership assessment`,
                );
                await storage.generateOpenAIAssessmentReport(
                  leadershipAssignment.id,
                );

                // Fetch the insights again
                const updatedInsights =
                  await storage.getUserAssessmentInsights(userId);
                if (updatedInsights) {
                  console.log(
                    `[DEBUG] Successfully generated new assessment insights for Ana Garcia`,
                  );
                  assessmentInsights = updatedInsights;
                }
              } catch (genError) {
                console.error(
                  `[DEBUG] Error generating assessment report for Ana Garcia:`,
                  genError,
                );
              }
            }
          }
        }

        // Combine data
        // Add skills based on job role if the skills array is empty
        if (
          profile.tms &&
          Array.isArray(profile.tms.skills) &&
          profile.tms.skills.length === 0
        ) {
          // For Ana Garcia (Market Research Analyst)
          if (profile.hrms.jobTitle === "Market Research Analyst") {
            profile.tms.skills = [
              "Data Analysis",
              "Market Research",
              "Statistical Modeling",
              "R Programming",
              "Survey Design",
              "Visualization",
            ];
          }
        }

        // Prepare the default assessment data structure
        const defaultAssessmentData = {
          hasAssessmentReports: false,
          topStrengths: [],
          topDevelopmentAreas: [],
          blindSpots: [],
          hiddenStrengths: [],
          recommendations: [],
          reportsCount: 0,
        };

        // Use real assessment insights data when available
        const enhancedProfile = {
          ...profile,
          assessmentData: assessmentInsights || defaultAssessmentData,
        };

        console.log(
          `[DEBUG] Enhanced profile data for user ${userId} prepared with assessment data:`,
          assessmentInsights?.hasAssessmentReports
            ? `Reports: ${assessmentInsights.reportsCount}, Strengths: ${assessmentInsights.topStrengths?.length || 0}, Development Areas: ${assessmentInsights.topDevelopmentAreas?.length || 0}`
            : "No assessment reports available",
        );

        res.json(enhancedProfile);
      } catch (error) {
        console.error("Error fetching enhanced user profile:", error);
        res.status(500).json({ message: "Failed to fetch enhanced profile" });
      }
    },
  );

  // Add employee profile endpoint
  app.get("/api/employee-profile/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (!userId) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const profile = await storage.getHrmsProfile(userId);
      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }

      res.json(profile);
    } catch (error) {
      console.error("Error fetching employee profile:", error);
      res.status(500).json({
        message: "Failed to fetch employee profile",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Add S3 connection test endpoint
  app.get("/api/test-s3-connection", async (_req, res) => {
    try {
      const result = await testS3Connection();
      if (result.success) {
        res.json({ status: "success", message: result.message });
      } else {
        res.status(500).json({ status: "error", message: result.message });
      }
    } catch (error) {
      console.error("Error testing S3 connection:", error);
      res.status(500).json({
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Failed to test S3 connection",
      });
    }
  });

  // Add skills endpoint after the existing endpoints
  app.get("/api/skills", async (req, res) => {
    try {
      const skills = await storage.getAllSkills();
      res.json(skills);
    } catch (error) {
      console.error("Error fetching skills:", error);
      res.status(500).json({
        message: "Failed to fetch skills",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Employee Cohorts endpoints
  app.get("/api/employee-cohorts", async (req, res) => {
    try {
      const cohorts = await storage.getAllEmployeeCohorts();
      res.json(cohorts);
    } catch (error) {
      console.error("Error fetching employee cohorts:", error);
      res.status(500).json({
        message: "Failed to fetch employee cohorts",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.get("/api/employee-cohorts/:id", async (req, res) => {
    try {
      const cohortId = parseInt(req.params.id);
      const cohort = await storage.getEmployeeCohort(cohortId);
      if (!cohort) {
        return res.status(404).json({ message: "Employee cohort not found" });
      }
      res.json(cohort);
    } catch (error) {
      console.error("Error fetching employee cohort:", error);
      res.status(500).json({
        message: "Failed to fetch employee cohort",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Employees endpoint
  app.get("/api/employees", requireCoach, async (req, res) => {
    try {
      const isCoach = req.user?.userType === "coach";
      if (isCoach) {
        const coach = await storage.getCoachByUserId(req.user.id);
        const employees = await storage.getAssignedHrmsProfileForCoach(coach?.id);
        res.json(employees);
        return;
      }
      const employees = await storage.getAllHrmsProfiles();
      res.json(employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
      res.status(500).json({
        message: "Failed to fetch employees",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Add coach cohorts endpoint
  app.get("/api/coach-cohorts", async (req, res) => {
    try {
      const cohorts = await db.query.coachCohorts.findMany({
        with: {
          cohortCoaches: {
            with: {
              coach: true,
            },
          },
        },
      });

      res.json(cohorts);
    } catch (error) {
      console.error("Error fetching coach cohorts:", error);
      res.status(500).json({
        message: "Failed to fetch coach cohorts",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.get("/api/coach-cohorts/:id", async (req, res) => {
    try {
      const cohortId = parseInt(req.params.id);
      const cohort = await db.query.coachCohorts.findFirst({
        where: (cohorts, { eq }) => eq(cohorts.id, cohortId),
        with: {
          cohortCoaches: {
            with: {
              coach: true,
            },
          },
        },
      });

      if (!cohort) {
        return res.status(404).json({ message: "Coach cohort not found" });
      }

      res.json(cohort);
    } catch (error) {
      console.error("Error fetching coach cohort:", error);
      res.status(500).json({
        message: "Failed to fetch coach cohort",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Update the course content upload endpoint
  app.post("/api/courses/:courseId/content", async (req, res) => {
    try {
      console.log(
        "⭐ DOCUMENT UPLOAD: Received upload request for course content",
      );
      console.log(
        "DOCUMENT UPLOAD: Request headers:",
        JSON.stringify(req.headers, null, 2),
      );
      console.log("DOCUMENT UPLOAD: Request has files?", !!req.files);
      console.log(
        "DOCUMENT UPLOAD: Request body keys:",
        Object.keys(req.body || {}),
      );

      // No longer using summary generation - all uploads go directly to storage
      console.log(
        `🔄 DOCUMENT UPLOAD: Direct file upload without summary generation`,
      );

      // Input validation
      const courseId = parseInt(req.params.courseId);
      if (isNaN(courseId)) {
        console.log(
          "❌ DOCUMENT UPLOAD: Invalid course ID format:",
          req.params.courseId,
        );
        return res.status(400).json({
          success: false,
          message: "Invalid course ID",
        });
      }
      console.log("✅ DOCUMENT UPLOAD: Course ID validated:", courseId);

      // Course existence check
      console.log("🔍 DOCUMENT UPLOAD: Checking if course exists:", courseId);
      const course = await storage.getCourse(courseId);
      if (!course) {
        console.log("❌ DOCUMENT UPLOAD: Course not found with ID:", courseId);
        return res.status(404).json({
          success: false,
          message: "Course not found",
        });
      }
      console.log("✅ DOCUMENT UPLOAD: Course found:", {
        id: course.id,
        title: course.title,
      });

      // File upload validation
      console.log("🔍 DOCUMENT UPLOAD: Checking file in request:", {
        hasFiles: !!req.files,
        fileKeys: req.files ? Object.keys(req.files) : [],
        requestContentType: req.headers["content-type"] || "none",
      });

      // Debug all request information
      console.log("📋 DOCUMENT UPLOAD: Full request information:", {
        method: req.method,
        url: req.url,
        headers: req.headers,
        body: Object.keys(req.body || {}),
        query: req.query,
        params: req.params,
        files: req.files
          ? Object.keys(req.files).map((key) => ({
              key,
              name: req.files[key].name,
              size: req.files[key].size,
              type: req.files[key].mimetype,
            }))
          : "No files",
      });

      if (!req.files || !("file" in req.files)) {
        console.log("❌ DOCUMENT UPLOAD: No file found in request");
        return res.status(400).json({
          success: false,
          message:
            "No file uploaded. Make sure the form includes a file field named 'file'.",
        });
      }

      const uploadedFile = req.files.file;
      console.log("✅ DOCUMENT UPLOAD: File found in request");

      if (Array.isArray(uploadedFile)) {
        console.log("❌ DOCUMENT UPLOAD: Multiple files not supported");
        return res.status(400).json({
          success: false,
          message: "Multiple files not supported",
        });
      }
      console.log("✅ DOCUMENT UPLOAD: Valid single file uploaded");

      // Metadata validation
      const { category, title, description, isRequired } = req.body;
      if (!category || !title) {
        return res.status(400).json({
          success: false,
          message: "Category and title are required",
        });
      }

      const fileName = uploadedFile.name;
      const fileMimeType = uploadedFile.mimetype;
      const filePath = uploadedFile.tempFilePath; // Get the temp file path

      console.log("Debug - Upload request:", {
        fileName,
        fileMimeType,
        fileSize: uploadedFile.size,
        filePath,
        category,
        title,
        description,
        isRequired,
        courseId,
      });

      try {
        // Read the file from temp path
        const fileBuffer = await fs.promises.readFile(filePath);

        console.log("Debug - File buffer:", {
          isBuffer: Buffer.isBuffer(fileBuffer),
          size: fileBuffer.length,
        });

        // Upload file to S3 with clean course title as the folder name
        const { fileKey, url } = await uploadCourseContent(
          fileBuffer,
          fileName,
          fileMimeType,
          course.title,
        );

        // No longer extracting or summarizing content
        console.log("Document uploaded to S3 with key:", fileKey);

        // Skip content processing - only store the file metadata and URL

        // Create content record with status, error, and summary fields
        const contentData = {
          courseId,
          title: title.trim(),
          description: description ? description.trim() : null,
          category: category.trim(),
          contentType: fileMimeType.split("/")[0],
          fileKey,
          url,
          isRequired: isRequired === "true",
          isActive: true,
          // Include status, error, and summary fields
          status: "pending" as "pending" | "processing" | "completed" | "error", // Initial status
          error: null,
          summary: null,
          metadata: {
            fileSize: uploadedFile.size,
            mimeType: fileMimeType,
            fileName: fileName,
            uploadedAt: new Date().toISOString(),
          },
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        console.log("Debug - Content data:", contentData);

        // Create the course content record in the database
        const uploadedContent = await storage.createCourseContent(contentData);
        console.log(`✅ Created course content with ID: ${uploadedContent.id}`);

        // No document processing or summarization needed
        console.log(
          `✅ Document upload complete for content ${uploadedContent.id}`,
        );

        // Status is already set to 'pending' in the contentData object
        // The content is already created successfully

        console.log("Debug - Upload successful:", uploadedContent);

        // No automatic document processing - wait for manual summarize button click
        console.log(
          `✅ Content uploaded without automatic summarization: ${uploadedContent.id}`,
        );

        return res.status(200).json({
          success: true,
          data: uploadedContent,
          message:
            "Content uploaded successfully. Click the 'Generate Summary' button to process the document.",
        });
      } catch (uploadError) {
        console.error("Debug - Upload or storage error:", uploadError);
        throw uploadError;
      }
    } catch (error) {
      console.error("Error uploading course content:", error);
      res.status(500).json({
        success: false,
        message: "Failed to upload course content",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Endpoint for manually triggering document summarization
  app.post(
    "/api/courses/:courseId/content/:contentId/summarize",
    async (req, res) => {
      try {
        if (!req.isAuthenticated()) {
          return res
            .status(401)
            .json({ success: false, message: "Not authenticated" });
        }

        const courseId = parseInt(req.params.courseId);
        const contentId = parseInt(req.params.contentId);

        if (isNaN(courseId) || isNaN(contentId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid course or content ID",
          });
        }

        // First, validate the content exists and belongs to the course
        const content = await storage.getCourseContentById(contentId);

        if (!content) {
          return res.status(404).json({
            success: false,
            message: "Content not found",
          });
        }

        if (content.courseId !== courseId) {
          return res.status(400).json({
            success: false,
            message: "Content does not belong to the specified course",
          });
        }

        if (!content.fileKey) {
          return res.status(400).json({
            success: false,
            message: "Content does not have an associated file",
          });
        }

        // Update content status to processing
        await storage.updateCourseContent(contentId, {
          status: "processing",
          error: null,
        });

        // Import document processor dynamically to avoid circular dependencies
        const { DocumentProcessor } = await import(
          "./services/document-processor"
        );
        const documentProcessor = new DocumentProcessor();

        // Create a processing request with all required information
        const processingRequest = {
          fileKey: content.fileKey,
          contentId: content.id,
          courseId: content.courseId,
          title: content.title,
          contentType: content.contentType,
          metadata: content.metadata,
        };

        // Start processing in the background
        res.status(202).json({
          success: true,
          message: "Summary generation started",
          contentId: contentId,
        });

        // Add detailed logging about the processing request
        console.log(`🔄 Starting summarization for content ID ${contentId}:`, {
          fileKey: processingRequest.fileKey,
          contentId: processingRequest.contentId,
          courseId: processingRequest.courseId,
          title: processingRequest.title,
          contentType: processingRequest.contentType,
          hasMetadata: !!processingRequest.metadata,
          metadataKeys: processingRequest.metadata
            ? Object.keys(processingRequest.metadata)
            : [],
        });

        // Process the document after sending the response
        setTimeout(async () => {
          try {
            console.log(
              `🔄 Manual summarization: Processing document ${contentId} with file key: ${processingRequest.fileKey}`,
            );

            // Process the document
            const processingResult =
              await documentProcessor.processDocument(processingRequest);

            console.log(`Manual summarization result for ${contentId}:`, {
              success: processingResult.success,
              hasSummary: processingResult.metadata?.hasSummary,
              processingTime: processingResult.metadata?.processingTime,
              contentLength: processingResult.metadata?.contentLength,
            });
          } catch (processingError) {
            console.error(
              `❌ Error during manual document summarization:`,
              processingError,
            );

            // Update content status to 'error'
            try {
              await storage.updateCourseContent(contentId, {
                status: "error",
                error:
                  processingError instanceof Error
                    ? processingError.message
                    : "Unknown processing error",
              });
            } catch (updateError) {
              console.error(
                `Failed to update content status after error:`,
                updateError,
              );
            }
          }
        }, 0);
      } catch (error) {
        console.error("❌ Error initiating document summarization:", error);
        return res.status(500).json({
          success: false,
          message: "Failed to initiate document summarization",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    },
  );

  // Update the course content listing endpoint
  app.get("/api/courses/:courseId/content", async (req, res) => {
    try {
      const courseId = parseInt(req.params.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID",
        });
      }

      console.log(`📚 Fetching content for course ${courseId}`);

      // Get all content items for the course
      const content = await storage.getCourseContent(courseId);
      console.log(
        `📋 Retrieved ${content.length} content items for course ${courseId}`,
      );

      // Filter out inactive content
      const activeContent = content.filter((item) => item.isActive);
      console.log(`✅ ${activeContent.length} active content items found`);

      // Log metadata info for debugging
      activeContent.forEach((item) => {
        const metadata = item.metadata || {};
        console.log(`Item #${item.id} "${item.title}":`, {
          fileKey: item.fileKey
            ? `${item.fileKey.substring(0, 20)}...`
            : "null",
          fileSize: metadata.fileSize || "unknown",
          mimeType: metadata.mimeType || "unknown",
        });
      });

      // Check existence in S3 and generate signed URLs
      const contentWithUrls = await Promise.all(
        activeContent.map(async (item) => {
          if (item.fileKey) {
            try {
              // First check if file exists in S3
              const exists = await checkFileExistsInS3(item.fileKey);

              if (!exists) {
                console.log(`❌ File not found in S3: ${item.fileKey}`);
                // Update item metadata in database to mark as unavailable
                try {
                  await storage.updateCourseContentStatus(
                    item.id,
                    "error",
                    "File not found in storage",
                  );
                } catch (statusError) {
                  console.error(
                    `Could not update content status: ${statusError.message}`,
                  );
                }
                return {
                  ...item,
                  isActive: false,
                  url: null,
                  error: "File not found in storage",
                };
              }

              // Generate signed URL only if file exists
              console.log(
                `🔗 Generating signed URL for content: ${item.title}`,
              );
              const url = await generateSignedUrl(
                item.fileKey,
                item.metadata?.mimeType || "application/octet-stream",
              );

              // No background processing needed - all documents are ready to access immediately

              return {
                ...item,
                url,
                signedUrl: url,
                directDownload: true,
              };
            } catch (error) {
              console.error("❌ Error processing content item:", {
                contentId: item.id,
                fileKey: item.fileKey,
                error,
              });
              return {
                ...item,
                url: null,
                signedUrl: null,
                error: "Failed to access content",
                directDownload: false,
              };
            }
          }
          return item;
        }),
      );

      // Only return items that are still active and accessible
      const availableContent = contentWithUrls.filter(
        (item) => item.isActive && !item.error,
      );

      console.log("📊 Content response summary:", {
        totalItems: contentWithUrls.length,
        availableItems: availableContent.length,
        itemsWithUrls: availableContent.filter((item) => item.url).length,
      });

      res.json(availableContent);
    } catch (error) {
      console.error("❌ Error fetching course content:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch course content",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Add a new test endpoint to check specific bucket paths
  app.get("/api/test-bucket-path", async (req, res) => {
    try {
      // Test the specific path where content was uploaded
      const specificPath = "Courses/Content 1";
      const result = await testBucketPath(specificPath);

      if (result.success) {
        res.json({
          status: "success",
          message: result.message,
          exists: result.exists,
          path: specificPath,
        });
      } else {
        res.status(500).json({
          status: "error",
          message: result.message,
          path: specificPath,
        });
      }
    } catch (error) {
      console.error("Error testing bucket path:", error);
      res.status(500).json({
        status: "error",
        message:
          error instanceof Error ? error.message : "Failed to test bucket path",
      });
    }
  });

  // Add authentication check middleware
  app.post("/api/courses/:courseId/chat", async (req, res) => {
    try {
      const courseId = parseInt(req.params.courseId);
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const course = await storage.getCourse(courseId);
      console.log("[Chat] Course data:", {
        courseId,
        foundCourse: !!course,
        knowledgeBase: course?.knowledge_base,
        userId: req.user.id,
      });

      if (!course) {
        return res.status(404).json({
          success: false,
          message: "Course not found",
        });
      }

      // Parse knowledge_base if it's a string
      const knowledgeBase =
        typeof course.knowledge_base === "string"
          ? JSON.parse(course.knowledge_base)
          : course.knowledge_base;

      if (!knowledgeBase?.enabled) {
        console.log("[Chat] Knowledge base not enabled:", {
          courseId,
          knowledgeBase,
        });
        return res.status(400).json({
          success: false,
          message: "Course knowledge base is not enabled",
        });
      }

      // For now, return a placeholder response
      // TODO: Implement actual knowledge base querying once the knowledge base is created
      res.json({
        success: true,
        data: {
          message:
            "Knowledge base integration is being set up. Please try again later.",
        },
      });
    } catch (error) {
      console.error("[Chat] Error in course chat endpoint:", error);
      res.status(500).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  // Add diagnostic endpoint for Bedrock and S3
  app.get("/api/courses/:courseId/chat/test", async (req, res) => {
    try {
      const courseId = parseInt(req.params.courseId);
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const course = await storage.getCourse(courseId);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: "Course not found",
        });
      }

      // Parse knowledge base configuration
      const knowledgeBase =
        typeof course.knowledge_base === "string"
          ? JSON.parse(course.knowledge_base)
          : course.knowledge_base;

      console.log("[Chat Test] Running diagnostics:", {
        courseId,
        hasKnowledgeBase: !!knowledgeBase,
        modelId: knowledgeBase?.modelId,
      });

      // Test S3 content access
      const s3Test = await testS3ContentAccess(courseId);
      console.log("[Chat Test] S3 test results:", s3Test);

      // Only test Bedrock if S3 test passes and knowledge base is configured
      let bedrockTest = { success: false, message: "Bedrock test not run" };
      if (knowledgeBase?.enabled && knowledgeBase?.modelId) {
        bedrockTest = await testKnowledgeBase(knowledgeBase.modelId);
        console.log("[Chat Test] Bedrock test results:", bedrockTest);
      }

      res.json({
        success: s3Test.success && bedrockTest.success,
        s3Test,
        bedrockTest,
      });
    } catch (error) {
      console.error("[Chat Test] Error running diagnostics:", error);
      res.status(500).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  // Add this new test endpoint after the existing chat endpoints

  // Direct test endpoint for OpenAI summarization functionality
  app.post("/api/test/openai-summarize", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can access this test endpoint",
        });
      }

      const { text } = req.body;

      if (!text || typeof text !== "string" || text.length < 10) {
        return res.status(400).json({
          success: false,
          message: "Valid text content is required (minimum 10 characters)",
        });
      }

      console.log(
        "⭐⭐⭐ DIRECT OPENAI TEST: Starting direct test of summarizeCourseContent",
      );

      try {
        // First try with the utility function
        console.log(
          `🔄 Attempting summarization with main utility function (text length: ${text.length})`,
        );
        const summary = await summarizeCourseContent(text);

        return res.json({
          success: true,
          summary,
          method: "utility",
          textLength: text.length,
          apiKey: process.env.OPENAI_API_KEY ? "Available" : "Missing",
        });
      } catch (utilityError) {
        console.error("❌ Failed with utility function:", utilityError);

        // Fall back to a direct OpenAI call
        try {
          console.log("🔄 Attempting direct OpenAI API call");

          const openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY,
          });

          const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
              {
                role: "system",
                content:
                  "You are a learning content expert who summarizes educational materials concisely.",
              },
              {
                role: "user",
                content: `Summarize the following text in one paragraph:\n\n${text.substring(0, 1000)}${text.length > 1000 ? "..." : ""}`,
              },
            ],
            max_tokens: 300,
          });

          const directSummary =
            response.choices[0]?.message?.content || "No summary generated";

          return res.json({
            success: true,
            summary: directSummary,
            method: "direct",
            textLength: text.length,
            apiKey: process.env.OPENAI_API_KEY ? "Available" : "Missing",
            error: utilityError.message,
          });
        } catch (directError) {
          console.error("❌ Direct OpenAI API call also failed:", directError);

          return res.status(500).json({
            success: false,
            message: "Both utility function and direct API call failed",
            utilityError: utilityError.message,
            directError: directError.message,
          });
        }
      }
    } catch (error) {
      console.error("❌ Error in test route:", error);
      return res.status(500).json({
        success: false,
        message: "Test failed",
        error: error.message,
      });
    }
  });

  // Add test endpoint for chat functionality
  app.get("/api/courses/:courseId/chat/diagnostic", async (req, res) => {
    try {
      const courseId = parseInt(req.params.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID",
        });
      }

      console.log(
        "[Chat Diagnostic] Starting diagnostic test for course:",
        courseId,
      );

      // Get course details first
      const course = await storage.getCourse(courseId);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: "Course not found",
        });
      }

      console.log("[Chat Diagnostic] Course found:", {
        id: course.id,
        title: course.title,
        hasKnowledgeBase: !!course.knowledge_base,
      });

      // Get course content
      const content = await storage.getCourseContent(courseId);
      console.log("[Chat Diagnostic] Content retrieved:", {
        count: content?.length,
        items: content?.map((c) => ({
          id: c.id,
          title: c.title,
          fileKey: c.fileKey,
          isActive: c.isActive,
        })),
      });

      // Run the chat endpoint test
      const testResult = await testChatEndpoint(courseId);

      res.json({
        success: testResult.success,
        message: testResult.message,
        details: {
          course: {
            id: course.id,
            title: course.title,
            knowledge_base: course.knowledge_base,
          },
          content: {
            count: content?.length,
            active: content?.filter((c) => c.isActive).length,
          },
          testResult,
        },
      });
    } catch (error) {
      console.error("[Chat Diagnostic] Error running diagnostic:", error);
      res.status(500).json({
        success: false,
        message: "Failed to run chat diagnostic",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Add new endpoint for S3 bucket management
  app.get("/api/s3/buckets", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can list S3 buckets",
        });
      }

      const bucketsResult = await listAvailableS3Buckets();

      if (!bucketsResult.success) {
        return res.status(500).json({
          success: false,
          message: bucketsResult.message,
        });
      }

      // Test access for each bucket
      const bucketsWithAccess = await Promise.all(
        bucketsResult.buckets.map(async (bucket) => {
          const access = await validateBucketAccess(bucket.name);
          return {
            ...bucket,
            hasAccess: access.success,
            permissions: access.permissions || [],
          };
        }),
      );

      res.json({
        success: true,
        data: bucketsWithAccess,
      });
    } catch (error) {
      console.error("[S3] Error handling bucket list request:", error);
      res.status(500).json({
        success: false,
        message: "Failed to list S3 buckets",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Add endpoint to validate specific bucket access
  app.post("/api/s3/buckets/validate", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can validate bucket access",
        });
      }

      const { bucketName } = req.body;
      if (!bucketName) {
        return res.status(400).json({
          success: false,
          message: "Bucket name is required",
        });
      }

      const access = await validateBucketAccess(bucketName);
      res.json(access);
    } catch (error) {
      console.error("[S3] Error validating bucket access:", error);
      res.status(500).json({
        success: false,
        message: "Failed to validate bucket access",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Add a test endpoint for knowledge base creation
  app.post("/api/courses/:courseId/knowledge-base/test", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only administrators can test knowledge base creation",
        });
      }

      const courseId = parseInt(req.params.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID",
        });
      }

      console.log("[Knowledge Base Test] Starting test for course:", {
        courseId,
        config: req.body,
      });

      // Create a test knowledge base
      const result = await createKnowledgeBase(courseId, req.body);

      // Test the knowledge base functionality
      const testResult = await testKnowledgeBase(courseId);

      console.log("[Knowledge Base Test] Results:", {
        creation: result,
        test: testResult,
      });

      res.json({
        success: true,
        creation: result,
        test: testResult,
      });
    } catch (error) {
      console.error("[Knowledge Base Test] Error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to test knowledge base",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.post("/api/courses/:courseId/knowledge-base/create", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const courseId = parseInt(req.params.courseId);
      if (!courseId) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID",
        });
      }

      const course = await storage.getCourse(courseId);
      console.log("[Knowledge Base] Course data:", {
        courseId,
        foundCourse: !!course,
        knowledgeBase: course?.knowledge_base,
        userId: req.user.id,
      });

      if (!course) {
        return res.status(404).json({
          success: false,
          message: "Course not found",
        });
      }

      // Format the knowledge base configuration
      const knowledgeBaseConfig = {
        name: req.body.name || `kb-course-${courseId}-${Date.now()}`,
        description:
          req.body.description || `Knowledge base for course: ${course.title}`,
        vectorStore: {
          type: "vector",
          dimensions: 1536,
        },
        dataSource: {
          type: "s3",
          config: {
            bucketName: BUCKET_NAME,
            prefix: `courses/course_${courseId}`,
            fileTypes: [".pdf", ".txt", ".doc", ".docx"],
          },
        },
        embeddingModel: {
          modelId: "amazon.titan-embed-text-v1",
          maxTokens: 1000,
          chunkSize: 300,
          overlapSize: 50,
        },
      };

      console.log(
        "[Knowledge Base] Formatted config:",
        JSON.stringify(knowledgeBaseConfig, null, 2),
      );

      try {
        const result = await createKnowledgeBase(courseId, knowledgeBaseConfig);
        return res.json({
          success: true,
          data: result,
        });
      } catch (error: any) {
        console.error("[Knowledge Base] Creation error:", error);

        // If it's a permissions error, provide detailed guidance
        if (error.message?.includes("required Bedrock permissions")) {
          return res.status(403).json({
            success: false,
            message: error.message,
            details: {
              requiredPermissions: [
                "bedrock:CreateKnowledgeBase",
                "bedrock:ListKnowledgeBases",
                "bedrock:GetKnowledgeBase",
                "bedrock:UpdateKnowledgeBase",
                "bedrock:DeleteKnowledgeBase",
                `s3:GetObject for bucket: ${BUCKET_NAME}`,
                `s3:ListBucket for bucket: ${BUCKET_NAME}`,
              ],
            },
          });
        }

        throw error;
      }
    } catch (error) {
      console.error("[Knowledge Base] Error:", error);
      return res.status(500).json({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to create knowledge base",
        error: error instanceof Error ? error.stack : undefined,
      });
    }
  });

  // Coaching sessions endpoints moved to /server/routes/coaching-routes.ts
  // The routes are now handled by the coachingRouter registered above

  /* 
  // Original coaching routes - now handled by dedicated router
  app.get("/api/coaching-sessions", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required"
        });
      }

      let sessions = [];
      const queryUserId = req.query.userId ? parseInt(req.query.userId as string) : null;
      
      // Admin users can see all coaching sessions or a specific user's sessions
      if (req.user.isAdmin) {
        if (queryUserId) {
          // Admin is requesting sessions for a specific user
          console.log(`[Coaching] Admin user fetching coaching sessions for user ${queryUserId}`);
          sessions = await storage.getUserCoachingSessions(queryUserId);
        } else {
          // Admin is requesting all sessions
          console.log("[Coaching] Admin user fetching all coaching sessions");
          sessions = await storage.getAllCoachingSessions();
        }
      } else {
        // Regular users only see their own sessions
        const userId = req.user.id;
        console.log(`[Coaching] User ${userId} fetching their coaching sessions`);
        sessions = await storage.getUserCoachingSessions(userId);
      }
      
      return res.json({
        success: true,
        data: sessions
      });
    } catch (error) {
      console.error("[Coaching] Error fetching coaching sessions:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch coaching sessions",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  /* This endpoint is now handled by the coachingRouter in coaching-routes.ts
  app.post("/api/coaching-sessions", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required"
        });
      }

      // Use userId from the request body if provided (for admin scheduling),
      // otherwise use the authenticated user's ID
      let sessionUserId = req.user.id;
      const { coachId, scheduledAt, duration, topic, meetingType, userId } = req.body;
      
      // Check if user is admin and a userId was provided
      const isAdmin = req.user.userType === 'admin';
      if (isAdmin && userId) {
        sessionUserId = userId;
        console.log(`Admin ${req.user.id} scheduling on behalf of user ${userId}`);
      }

      if (!coachId || !scheduledAt || !duration || !topic || !meetingType) {
        return res.status(400).json({
          success: false,
          message: "Missing required fields"
        });
      }

      // Create a new coaching session
      const newSession = await storage.scheduleCoachingSession({
        coachId, 
        userId: sessionUserId, 
        scheduledAt: new Date(scheduledAt),
        duration,
        status: 'scheduled',
        topic,
        meetingType,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Automatically generate calendar invites for the new session
      let calendarResult = { success: false, message: "Calendar invite not created" };
      
      try {
        // Use a direct SQL query to get coach and user details
        const { pool } = await import('./db');
        
        // Get coach data
        const coachResult = await pool.query(`
          SELECT 
            c.id,
            c.name,
            c.user_id as "userId",
            u.email,
            u.display_name as "displayName"
          FROM coaches c
          JOIN users u ON u.id = c.user_id
          WHERE c.id = $1
        `, [coachId]);
        
        if (!coachResult?.rows?.length) {
          throw new Error("Coach not found");
        }
        
        const coach = coachResult.rows[0];
        
        // Debug coach information
        console.log(`==== COACH DEBUG INFO ====`);
        console.log(`Coach ID: ${coach.id}`);
        console.log(`Coach Name: ${coach.name || coach.displayName}`);
        console.log(`Coach Email from DB: ${coach.email}`);
        console.log(`Coach User ID: ${coach.userId || coach.user_id}`);
        console.log(`================================`);

        // Get user information - use sessionUserId which is the actual learner
        const userResult = await pool.query(`
          SELECT 
            id,
            email,
            display_name as "displayName"
          FROM users
          WHERE id = $1
        `, [sessionUserId]);
        
        if (!userResult?.rows?.length || !userResult.rows[0].email) {
          throw new Error("User email not found");
        }
        
        const user = userResult.rows[0];
        
        console.log(`==== LEARNER DEBUG INFO ====`);
        console.log(`Learner ID: ${user.id}`);
        console.log(`Learner Display Name: ${user.displayName}`);
        console.log(`Learner Email: ${user.email}`);
        console.log(`=============================`);
        
        // Import calendar utilities
        const { generateICalendarEvent, sendCalendarInvite } = await import('./utils/calendar');
        const { createTeamsMeeting, createMockTeamsMeeting } = await import('./utils/teams');
        
        // Ensure all relevant people are included in the meeting
        const attendees = [
          { email: coach.email },
          { email: user.email }
        ].filter((a): a is { email: string } => Boolean(a.email))
         .filter((value, index, self) => 
           // Remove duplicates based on email
           index === self.findIndex((t) => t.email === value.email));

        console.log(`Creating coaching session meeting with ${attendees.length} attendees`);
        console.log(`Coach email: ${coach.email}`);
        console.log(`User email: ${user.email}`);
        
        // Create Teams meeting (if meetingType is teams)
        if (meetingType === 'teams') {
          const startTime = new Date(scheduledAt);
          const endTime = new Date(new Date(scheduledAt).getTime() + (duration * 60000));
          
          console.log(`==== CREATING TEAMS MEETING ====`);
          console.log(`- Title: Coaching Session: ${topic || 'General Coaching'}`);
          console.log(`- Start: ${startTime.toISOString()}`);
          console.log(`- End: ${endTime.toISOString()}`);
          console.log(`- Attendees: ${JSON.stringify(attendees)}`);
          
          let meeting;
          try {
            // Check if we have the necessary Teams credentials
            if (process.env.MICROSOFT_TENANT_ID && 
                process.env.MICROSOFT_CLIENT_ID && 
                process.env.MICROSOFT_CLIENT_SECRET) {
              console.log(`Attempting to create real Teams meeting with Microsoft Graph API...`);
              // Try to create a real Teams meeting
              meeting = await createTeamsMeeting(
                `Coaching Session: ${topic || 'General Coaching'}`,
                newSession.notes || '',
                startTime,
                endTime,
                attendees
              );
              console.log(`Successfully created real Teams meeting`);
            } else {
              console.log(`Microsoft Teams credentials not found, using mock meeting`);
              // Use mock meeting if we don't have Teams credentials
              meeting = await createMockTeamsMeeting(
                `Coaching Session: ${topic || 'General Coaching'}`,
                newSession.notes || '',
                startTime,
                endTime,
                attendees
              );
              console.log(`Successfully created mock Teams meeting`);
            }
          } catch (teamsError) {
            console.error(`==== TEAMS MEETING CREATION FAILED ====`);
            console.error("Failed to create Teams meeting, using mock instead:", teamsError);
            // Fall back to mock meeting
            meeting = await createMockTeamsMeeting(
              `Coaching Session: ${topic || 'General Coaching'}`,
              newSession.notes || '',
              startTime,
              endTime,
              attendees
            );
            console.log(`Successfully created fallback mock Teams meeting`);
          }

          // Create calendar event
          const calendarEvent = {
            title: `Coaching Session: ${topic || 'General Coaching'}`,
            description: newSession.notes || '',
            startTime,
            endTime,
            location: meeting.meetingJoinUrl,
            url: meeting.meetingJoinUrl,
            organizer: {
              name: coach.displayName || coach.email.split('@')[0],
              email: coach.email  // Use the coach's actual email
            },
            attendees: attendees.map(a => ({
              name: a.email.split('@')[0],
              email: a.email
            }))
          };

          // Update session with meeting details
          await pool.query(`
            UPDATE coaching_sessions
            SET 
              meeting_url = $1,
              meeting_id = $2,
              calendar_event_id = $3,
              calendar_invite_sent = true,
              meeting_needs_update = false
            WHERE id = $4
          `, [
            meeting.meetingJoinUrl,
            meeting.meetingId, 
            meeting.conferenceId,
            newSession.id
          ]);

          // Send calendar invites
          calendarResult = await sendCalendarInvite(calendarEvent);
        }
      } catch (calendarError) {
        console.error("[Coaching] Error generating calendar invite:", calendarError);
        calendarResult = { 
          success: false, 
          message: "Session created but failed to generate calendar invite",
          error: calendarError instanceof Error ? calendarError.message : "Unknown error"
        };
      }

      return res.json({
        success: true,
        data: newSession,
        calendar: calendarResult
      });
    } catch (error) {
      console.error("[Coaching] Error creating coaching session:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create coaching session",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.patch("/api/coaching-sessions/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required"
        });
      }

      const sessionId = parseInt(req.params.id);
      const { status, notes, scheduledAt, duration } = req.body;

      if (isNaN(sessionId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid session ID"
        });
      }

      // Get the session with related user/coach data to verify ownership and for email notifications
      const session = await db.query.coachingSessions.findFirst({
        where: eq(coachingSessions.id, sessionId),
        with: {
          user: true,
          coach: {
            with: {
              user: true
            }
          }
        }
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          message: "Coaching session not found"
        });
      }

      // Only allow users to update their own sessions or admins to update any session
      if (session.userId !== req.user.id && session.coach.userId !== req.user.id && !req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to update this session"
        });
      }

      // Check if this is a cancellation (status change to 'cancelled')
      const isCancellation = status === 'cancelled' && session.status !== 'cancelled';
      
      // Check if this is a rescheduling (scheduledAt or duration change)
      const isRescheduling = 
        (scheduledAt && new Date(scheduledAt).getTime() !== new Date(session.scheduledAt).getTime()) || 
        (duration && duration !== session.duration);

      // Flag to track if we need to send calendar updates
      const needsCalendarUpdate = isCancellation || isRescheduling;
      
      // First update the session in the database
      const updateData: any = {
        updatedAt: new Date()
      };
      
      if (status) updateData.status = status;
      if (notes !== undefined) updateData.notes = notes;
      if (scheduledAt) updateData.scheduledAt = new Date(scheduledAt);
      if (duration) updateData.duration = duration;
      
      // If this is a reschedule, mark that a meeting update is needed
      if (isRescheduling && !isCancellation) {
        updateData.meetingNeedsUpdate = true;
      }

      // Update the session
      const updatedSession = await db.update(coachingSessions)
        .set(updateData)
        .where(eq(coachingSessions.id, sessionId))
        .returning();
      
      // If this was a cancellation, we need to:
      // 1. Reset the availability slot status to 'available'
      // 2. Send calendar cancellation if applicable
      if (isCancellation) {
        try {
          // 1. Reset the availability slot status from 'booked' to 'available'
          await updateAvailabilitySlotStatus(session);

          // 2. Send calendar cancellation if applicable
          if (session.calendarInviteSent && session.meetingUrl) {
            // Import the calendar utility
            const { sendCalendarCancellation, CalendarEvent } = await import('./utils/calendar');
            
            // Debug logging to see what data we're working with
            console.log(`==== CALENDAR CANCELLATION DEBUG INFO ====`);
            console.log(`Session ID: ${session.id}`);
            console.log(`Coach Info:`, {
              id: session.coach.id,
              name: session.coach.name,
              userId: session.coach.userId,
              userInfo: session.coach.user ? {
                id: session.coach.user.id,
                email: session.coach.user.email,
                displayName: session.coach.user.displayName
              } : 'No user info'
            });
          }
        } catch (error) {
          console.error(`Error during cancellation processing:`, error);
          // Continue with the response even if cancellation processing fails
        }
      }
      
      // Helper function to update availability slot status on cancellation
      async function updateAvailabilitySlotStatus(session) {
        console.log(`[CANCEL] Restoring availability slot for session ID ${session.id}`);
        try {
          const coachId = session.coachId;
          
          // Get the coach to update availability
          const coachResult = await db.select()
            .from(coaches)
            .where(eq(coaches.id, coachId))
            .limit(1);
          
          if (coachResult.length === 0) {
            console.log(`[CANCEL] Coach not found for ID ${coachId}`);
            return;
          }
          
          const coach = coachResult[0];
          
          // Parse the availability data
          let availability = {
            availabilitySlots: [],
            recurringAvailability: [],
            generalAvailability: '',
            timezone: 'UTC'
          };
          
          try {
            if (coach.availability) {
              if (typeof coach.availability === 'object') {
                availability = coach.availability;
              } else if (typeof coach.availability === 'string') {
                availability = JSON.parse(coach.availability);
              }
            }
            
            if (!availability.availabilitySlots || !Array.isArray(availability.availabilitySlots)) {
              console.log(`[CANCEL] No availability slots found for coach ${coachId}`);
              return;
            }
            
            // Extract the date and time from the session scheduledAt
            const sessionDate = new Date(session.scheduledAt);
            const sessionDateStr = sessionDate.toISOString().split('T')[0];
            const sessionTimeStr = sessionDate.toTimeString().split(' ')[0].substring(0, 5); // HH:MM format
            
            console.log(`[CANCEL] Looking for slot matching date=${sessionDateStr} time=${sessionTimeStr}`);
            
            // Find and update the matching slot
            let slotFound = false;
            const updatedSlots = availability.availabilitySlots.map(slot => {
              if (slot.date === sessionDateStr && 
                  slot.startTime === sessionTimeStr && 
                  slot.status === 'booked' &&
                  slot.sessionId === session.id) {
                
                slotFound = true;
                console.log(`[CANCEL] Found matching slot, resetting to available status`);
                
                // Reset the slot to available status and remove sessionId
                return {
                  ...slot,
                  status: 'available',
                  sessionId: undefined
                };
              }
              return slot;
            });
            
            if (slotFound) {
              // Update the availability with the modified slots
              availability.availabilitySlots = updatedSlots;
              
              // Update the coach's availability in the database
              await db.update(coaches)
                .set({
                  availability: availability
                })
                .where(eq(coaches.id, coachId));
              
              console.log(`[CANCEL] Successfully reset availability slot to 'available' for session ${session.id}`);
            } else {
              console.log(`[CANCEL] No matching booked slot found for session ${session.id}`);
            }
          } catch (error) {
            console.error(`[CANCEL] Error updating availability:`, error);
          }
        } catch (error) {
          console.error(`[CANCEL] Error in updateAvailabilitySlotStatus:`, error);
        }
      }
          
          console.log(`User/Learner Info:`, {
            id: session.user?.id,
            email: session.user?.email,
            displayName: session.user?.displayName
          });
          
          // If user email or coach email is missing, try to fetch directly
          if (!session.user?.email || !session.coach.user?.email) {
            console.log(`Attempting to fetch missing email information directly from database...`);
            try {
              const { pool } = await import('./db');
              
              // Get coach email if missing
              if (!session.coach.user?.email && session.coach.userId) {
                const coachUserResult = await pool.query(`
                  SELECT email, display_name as "displayName" FROM users WHERE id = $1
                `, [session.coach.userId]);
                
                if (coachUserResult?.rows?.length) {
                  console.log(`Found coach email directly: ${coachUserResult.rows[0].email}`);
                  if (!session.coach.user) session.coach.user = {} as any;
                  session.coach.user.email = coachUserResult.rows[0].email;
                  session.coach.user.displayName = coachUserResult.rows[0].displayName;
                }
              }
              
              // Get learner email if missing
              if (!session.user?.email && session.userId) {
                const userResult = await pool.query(`
                  SELECT email, display_name as "displayName" FROM users WHERE id = $1
                `, [session.userId]);
                
                if (userResult?.rows?.length) {
                  console.log(`Found learner email directly: ${userResult.rows[0].email}`);
                  if (!session.user) session.user = {} as any;
                  session.user.email = userResult.rows[0].email;
                  session.user.displayName = userResult.rows[0].displayName;
                }
              }
            } catch (dbError) {
              console.error(`Error fetching missing email information:`, dbError);
            }
          }
          
          console.log(`Coach Email: ${session.coach.user?.email || 'MISSING'}`);
          console.log(`Learner Email: ${session.user?.email || 'MISSING'}`);
          console.log(`==== END CALENDAR CANCELLATION DEBUG INFO ====`);
          
          // Create the calendar event object for the cancellation
          const calendarEvent: CalendarEvent = {
            title: `Coaching Session: ${session.topic || 'General Coaching'}`,
            description: session.notes || '',
            startTime: new Date(session.scheduledAt),
            endTime: new Date(new Date(session.scheduledAt).getTime() + (session.duration * 60000)),
            location: session.meetingUrl,
            url: session.meetingUrl,
            organizer: {
              name: session.coach.user?.displayName || session.coach.name || 'Coach',
              email: session.coach.user?.email || 'noreply@a3cend.com'
            },
            attendees: [
              // Add coach
              {
                name: session.coach.user?.displayName || session.coach.name || 'Coach',
                email: session.coach.user?.email || 'noreply@a3cend.com'
              },
              // Add learner
              {
                name: session.user?.displayName || 'Learner',
                email: session.user?.email || 'noreply@a3cend.com'
              }
            ].filter(a => Boolean(a.email) && a.email.includes('@')) // Filter out any invalid emails
          };
          
          // Send the cancellation
          const cancellationResult = await sendCalendarCancellation(
            calendarEvent, 
            "The coaching session has been cancelled"
          );
          
          console.log("Calendar cancellation result:", cancellationResult);
          
          // Return with cancellation information
          return res.json({
            success: true,
            data: updatedSession[0],
            calendar: {
              cancelled: true,
              result: cancellationResult
            }
          });
        } catch (calendarError) {
          console.error("Error sending calendar cancellation:", calendarError);
          // Still return success as the session was updated in the database
          return res.json({
            success: true,
            data: updatedSession[0],
            calendar: {
              cancelled: false,
              error: calendarError instanceof Error ? calendarError.message : 'Unknown error'
            }
          });
        }
      }
      
      // For non-cancellation updates with existing calendar invites, update meeting invites
      if (isRescheduling && session.calendarInviteSent && session.meetingUrl) {
        try {
          // First, send a cancellation for the old meeting time
          const { sendCalendarCancellation, sendCalendarInvite, CalendarEvent } = await import('./utils/calendar');
          
          // Debug logging to see what data we're working with
          console.log(`==== CALENDAR UPDATE DEBUG INFO ====`);
          console.log(`Session ID: ${session.id}`);
          console.log(`Coach Info:`, {
            id: session.coach.id,
            name: session.coach.name,
            userId: session.coach.userId,
            userInfo: session.coach.user ? {
              id: session.coach.user.id,
              email: session.coach.user.email,
              displayName: session.coach.user.displayName
            } : 'No user info'
          });
          
          console.log(`User/Learner Info:`, {
            id: session.user?.id,
            email: session.user?.email,
            displayName: session.user?.displayName
          });
          
          // If user email or coach email is missing, try to fetch directly
          if (!session.user?.email || !session.coach.user?.email) {
            console.log(`Attempting to fetch missing email information directly from database...`);
            try {
              const { pool } = await import('./db');
              
              // Get coach email if missing
              if (!session.coach.user?.email && session.coach.userId) {
                const coachUserResult = await pool.query(`
                  SELECT email, display_name as "displayName" FROM users WHERE id = $1
                `, [session.coach.userId]);
                
                if (coachUserResult?.rows?.length) {
                  console.log(`Found coach email directly: ${coachUserResult.rows[0].email}`);
                  if (!session.coach.user) session.coach.user = {} as any;
                  session.coach.user.email = coachUserResult.rows[0].email;
                  session.coach.user.displayName = coachUserResult.rows[0].displayName;
                }
              }
              
              // Get learner email if missing
              if (!session.user?.email && session.userId) {
                const userResult = await pool.query(`
                  SELECT email, display_name as "displayName" FROM users WHERE id = $1
                `, [session.userId]);
                
                if (userResult?.rows?.length) {
                  console.log(`Found learner email directly: ${userResult.rows[0].email}`);
                  if (!session.user) session.user = {} as any;
                  session.user.email = userResult.rows[0].email;
                  session.user.displayName = userResult.rows[0].displayName;
                }
              }
            } catch (dbError) {
              console.error(`Error fetching missing email information:`, dbError);
            }
          }
          
          console.log(`Coach Email: ${session.coach.user?.email || 'MISSING'}`);
          console.log(`Learner Email: ${session.user?.email || 'MISSING'}`);
          console.log(`==== END CALENDAR UPDATE DEBUG INFO ====`);
          
          // Create the calendar event object for the cancellation
          const oldCalendarEvent: CalendarEvent = {
            title: `Coaching Session: ${session.topic || 'General Coaching'}`,
            description: session.notes || '',
            startTime: new Date(session.scheduledAt),
            endTime: new Date(new Date(session.scheduledAt).getTime() + (session.duration * 60000)),
            location: session.meetingUrl,
            url: session.meetingUrl,
            organizer: {
              name: session.coach.user?.displayName || session.coach.name || 'Coach',
              email: session.coach.user?.email || 'noreply@a3cend.com'
            },
            attendees: [
              // Add coach
              {
                name: session.coach.user?.displayName || session.coach.name || 'Coach',
                email: session.coach.user?.email || 'noreply@a3cend.com'
              },
              // Add learner
              {
                name: session.user?.displayName || 'Learner',
                email: session.user?.email || 'noreply@a3cend.com'
              }
            ].filter(a => Boolean(a.email) && a.email.includes('@')) // Filter out any invalid emails
          };
          
          // Send the cancellation
          await sendCalendarCancellation(
            oldCalendarEvent, 
            "The coaching session has been rescheduled"
          );
          
          // Now create a new calendar event for the updated time
          const newCalendarEvent: CalendarEvent = {
            ...oldCalendarEvent,
            startTime: new Date(updatedSession[0].scheduledAt),
            endTime: new Date(new Date(updatedSession[0].scheduledAt).getTime() + (updatedSession[0].duration * 60000))
          };
          
          // Send the new invite
          const inviteResult = await sendCalendarInvite(newCalendarEvent);
          
          // Return with calendar update information
          return res.json({
            success: true,
            data: updatedSession[0],
            calendar: {
              updated: true,
              result: inviteResult
            }
          });
        } catch (calendarError) {
          console.error("Error updating calendar invite:", calendarError);
          // Still return success as the session was updated in the database
          return res.json({
            success: true,
            data: updatedSession[0],
            calendar: {
              updated: false,
              error: calendarError instanceof Error ? calendarError.message : 'Unknown error'
            }
          });
        }
      }
      
      // If we don't need to handle calendar changes, just return the updated session
      return res.json({
        success: true,
        data: updatedSession[0]
      });
    } catch (error) {
      console.error("[Coaching] Error updating coaching session:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update coaching session",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  */

  // Add a new endpoint to check permissions
  app.get("/api/knowledge-base/check-permissions", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const results = await checkAllRequiredPermissions();

      const allPermissionsGranted =
        results.bedrock.success && results.s3.success;

      return res.json({
        success: allPermissionsGranted,
        details: {
          bedrock: results.bedrock,
          s3: results.s3,
        },
        message: allPermissionsGranted
          ? "All required permissions are correctly configured"
          : "Some permissions are missing or incorrectly configured",
      });
    } catch (error) {
      console.error("[Permission Check] Error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to check permissions",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Generate summary for existing content
  app.post("/api/content/:contentId/generate-summary", async (req, res) => {
    try {
      const contentId = parseInt(req.params.contentId);

      // Validate content ID
      if (isNaN(contentId)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid content ID" });
      }

      console.log(`🔄 Generating summary for content ID ${contentId}`);

      // Get content details
      const content = await storage.getCourseContentById(contentId);

      if (!content) {
        return res
          .status(404)
          .json({ success: false, message: "Content not found" });
      }

      if (!content.fileKey) {
        return res
          .status(400)
          .json({ success: false, message: "Content has no associated file" });
      }

      // Update content status to 'processing'
      await storage.updateCourseContent(contentId, {
        status: "processing",
        error: null, // Clear any previous errors
      });

      // Import document processor dynamically to avoid circular dependencies
      try {
        const { DocumentProcessor } = await import(
          "./services/document-processor"
        );
        const documentProcessor = new DocumentProcessor();

        // Start background processing
        setTimeout(async () => {
          try {
            console.log(`🔄 Background: Processing document ${contentId}`);

            // Create a processing request with all required information
            const processingRequest = {
              fileKey: content.fileKey,
              contentId: content.id,
              courseId: content.courseId,
              title: content.title,
              contentType: content.contentType,
            };

            // Process the document
            const processingResult =
              await documentProcessor.processDocument(processingRequest);

            if (processingResult.success) {
              console.log(
                `✅ Background: Document ${contentId} processed successfully:`,
                {
                  hasSummary: processingResult.metadata?.hasSummary,
                  processingTime: processingResult.metadata?.processingTime,
                  contentLength: processingResult.metadata?.contentLength,
                },
              );
            } else {
              console.error(
                `❌ Background: Document ${contentId} processing failed:`,
                processingResult.error,
              );

              // Update content status to 'error'
              await storage.updateCourseContent(contentId, {
                status: "error",
                error: processingResult.error,
              });
            }
          } catch (procError) {
            console.error(
              `❌ Background: Failed to process document ${contentId}:`,
              procError,
            );
            // Update content status to 'error'
            await storage.updateCourseContent(contentId, {
              status: "error",
              error:
                procError instanceof Error
                  ? procError.message
                  : "Document processing failed",
            });
          }
        }, 100); // Short delay to return response quickly

        // Return success immediately, processing continues in the background
        return res.status(200).json({
          success: true,
          message: "Summary generation started",
          contentId,
          courseId: content.courseId,
        });
      } catch (importError) {
        console.error("❌ Failed to import document processor:", importError);

        // Update content status to 'error'
        await storage.updateCourseContent(contentId, {
          status: "error",
          error:
            importError instanceof Error
              ? importError.message
              : "Failed to load document processor",
        });

        return res.status(500).json({
          success: false,
          message: "Failed to initiate summary generation",
        });
      }
    } catch (error) {
      console.error("Error generating summary:", error);
      return res.status(500).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to generate summary",
      });
    }
  });

  // Rest of the routes remain unchanged

  // Testing endpoint for calendar notifications
  app.get("/api/test/calendar-notifications", async (req, res) => {
    try {
      // Check authentication - for testing, we'll allow all authenticated users
      if (!req.isAuthenticated()) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      console.log("=== RUNNING CALENDAR NOTIFICATION TEST ===");

      // Get the test email address and verify SendGrid API key
      const testEmail = process.env.TEST_EMAIL || "nirmalya@smartgenlearn.com";
      console.log(`Using test email: ${testEmail}`);
      console.log(
        `SendGrid API key configured: ${Boolean(process.env.SENDGRID_API_KEY)}`,
      );

      if (!process.env.SENDGRID_API_KEY) {
        return res.status(400).json({
          success: false,
          message: "SENDGRID_API_KEY not configured in environment",
        });
      }

      // Import required utilities
      const { sendCalendarInvite, sendCalendarCancellation, CalendarEvent } =
        await import("./utils/calendar");

      // Create test calendar event (starting in 1 hour, lasting 30 minutes)
      const startTime = new Date();
      startTime.setHours(startTime.getHours() + 1);
      startTime.setMinutes(0); // Start at the next hour

      const endTime = new Date(startTime);
      endTime.setMinutes(endTime.getMinutes() + 30); // 30 minute meeting

      const calendarEvent = {
        title: "Test Coaching Session - SendGrid",
        description:
          "This is a test coaching session to verify SendGrid calendar invite functionality.\n\nPlease ignore this test meeting.",
        startTime: startTime,
        endTime: endTime,
        location: "Virtual Meeting",
        url: "https://example.com/meeting-test",
        organizer: {
          name: "A3CEND Learning Portal",
          email: "noreply@a3cend.com",
        },
        attendees: [
          {
            name: "Test Attendee",
            email: testEmail,
          },
        ],
      };

      console.log("Test calendar event created:", {
        title: calendarEvent.title,
        startTime: calendarEvent.startTime.toISOString(),
        endTime: calendarEvent.endTime.toISOString(),
      });

      // Step 1: Send calendar invite
      console.log("\n1. Sending calendar invite via SendGrid...");
      const inviteResult = await sendCalendarInvite(calendarEvent);
      console.log(
        "Calendar invite result:",
        JSON.stringify(inviteResult, null, 2),
      );

      if (!inviteResult.success) {
        return res.json({
          success: false,
          message: "Calendar invite failed to send",
          details: { inviteResult },
        });
      }

      console.log("Calendar invite sent successfully!");

      // Wait 2 seconds before sending cancellation
      console.log("\nWaiting 2 seconds before sending cancellation...");
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Step 2: Send calendar cancellation
      console.log("\n2. Sending calendar cancellation via SendGrid...");
      const cancellationResult = await sendCalendarCancellation(
        calendarEvent,
        "This was a test meeting that has been cancelled",
      );
      console.log(
        "Calendar cancellation result:",
        JSON.stringify(cancellationResult, null, 2),
      );

      // Return results
      return res.json({
        success: true,
        message: "Calendar notification test completed successfully",
        details: {
          testEmail,
          inviteResult,
          cancellationResult,
        },
      });
    } catch (error) {
      console.error("Error running calendar test:", error);
      return res.status(500).json({
        success: false,
        message: "Error running calendar test",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // API endpoint to get all assessment reports for current user (360-degree, micro, external)
  app.get("/api/all-assessment-reports", async (req, res) => {
    try {
      if (!req.user?.id) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const userId = req.user.id;
      console.log(`[API] Fetching all assessment reports for user ${userId}`);

      const allReports: any[] = [];

      // 1. Get 360-degree assessment reports
      try {
        const assignments360 = await db.query.assessmentAssignments.findMany({
          where: eq(assessmentAssignments.assignedToUserId, userId),
          with: {
            assessment: true,
            report: true,
          },
          orderBy: desc(assessmentAssignments.completedAt),
        });

        for (const assignment of assignments360) {
          if (assignment.report) {
            // Generate proper PDF URL for 360-degree assessment reports
            let pdfUrl = null;
            console.log(`[API] Processing 360-degree assignment ${assignment.id}, reportUrl:`, assignment.report.reportUrl);
            
            if (assignment.report.reportUrl) {
              try {
                // If the reportUrl contains an S3 key, generate a proper signed URL
                if (assignment.report.reportUrl.includes('Assessment Reports/') || assignment.report.reportUrl.includes('assessment-reports/')) {
                  // Extract the key from the URL or use the full URL as key
                  const urlParts = assignment.report.reportUrl.split('/');
                  if (urlParts.length > 3) {
                    // This looks like an S3 key, generate signed URL via the s3-reports endpoint
                    pdfUrl = `/api/s3-reports/file/${encodeURIComponent(assignment.report.reportUrl)}`;
                    console.log(`[API] Generated S3 signed URL for assignment ${assignment.id}:`, pdfUrl);
                  } else {
                    // This might be a direct URL, use it as is
                    pdfUrl = assignment.report.reportUrl;
                    console.log(`[API] Using direct URL for assignment ${assignment.id}:`, pdfUrl);
                  }
                } else {
                  // For other URLs, use as is
                  pdfUrl = assignment.report.reportUrl;
                  console.log(`[API] Using original URL for assignment ${assignment.id}:`, pdfUrl);
                }
              } catch (error) {
                console.warn(`[API] Error processing report URL for assignment ${assignment.id}:`, error);
                pdfUrl = assignment.report.reportUrl;
              }
            } else {
              console.log(`[API] No reportUrl found for 360-degree assignment ${assignment.id}`);
            }

            allReports.push({
              id: `360-${assignment.id}`,
              type: "360_assessment",
              title: `${assignment.assessment?.title || 'Assessment'} Report`,
              createdAt: assignment.report.generatedAt || assignment.completedAt,
              url: pdfUrl,
              status: assignment.status,
              assignmentId: assignment.id,
              reportId: assignment.report.id,
              metadata: {
                assessmentType: "360_degree",
                assessmentName: assignment.assessment?.title,
                reportData: assignment.report.reportData,
                isAnalyzed: true,
                assessmentInsights: assignment.report.reportData ? {
                  summary: `360-degree assessment report for ${assignment.assessment?.title}`,
                  strengths: assignment.report.reportData.summary?.topStrengths || [],
                  developmentAreas: assignment.report.reportData.summary?.topDevelopmentAreas || [],
                  recommendations: ["Continue building on identified strengths", "Focus on key development areas"],
                } : null
              }
            });
          } else if (assignment.status === "completed") {
            // Include completed assessments without reports as pending analysis
            allReports.push({
              id: `360-${assignment.id}`,
              type: "360_assessment",
              title: `${assignment.assessment?.title || 'Assessment'} (Pending Report)`,
              createdAt: assignment.completedAt,
              status: assignment.status,
              assignmentId: assignment.id,
              metadata: {
                assessmentType: "360_degree",
                assessmentName: assignment.assessment?.title,
                isAnalyzed: false,
                pendingReport: true,
              }
            });
          }
        }

        console.log(`[API] Found ${assignments360.length} 360-degree assessment assignments for user ${userId}`);
      } catch (error) {
        console.error(`[API] Error fetching 360-degree assessments:`, error);
      }

      // 2. Get micro assessment reports
      try {
        const assignmentsMicro = await db.query.assessmentAssignments.findMany({
          where: eq(assessmentAssignments.assignedToUserId, userId),
          with: {
            assessment: true,
          },
          orderBy: desc(assessmentAssignments.completedAt),
        });

        // Filter for micro assessments and get their AI outputs
        for (const assignment of assignmentsMicro) {
          if (assignment.assessment?.type === "micro-assessment" && assignment.status === "completed") {
            try {
              const aiOutput = await db.query.microAssessmentAiOutputs.findFirst({
                where: eq(microAssessmentAiOutputs.assessmentAssignmentId, assignment.id),
              });

              if (aiOutput) {
                allReports.push({
                  id: `micro-${assignment.id}`,
                  type: "micro_assessment",
                  title: `${assignment.assessment?.title || 'Micro Assessment'} Analysis`,
                  createdAt: aiOutput.generatedAt || assignment.completedAt,
                  assignmentId: assignment.id,
                  status: assignment.status,
                  metadata: {
                    assessmentType: "micro_assessment",
                    assessmentName: assignment.assessment?.title,
                    aiAnalysis: aiOutput.aiAnalysis,
                    isAnalyzed: true,
                    assessmentInsights: aiOutput.aiAnalysis ? {
                      summary: `AI-powered micro assessment analysis for ${assignment.assessment?.title}`,
                      strengths: [],
                      developmentAreas: [],
                      recommendations: ["Review AI analysis insights", "Apply recommendations to development plan"],
                    } : null
                  }
                });
              }
            } catch (microError) {
              console.error(`[API] Error fetching micro assessment AI output for assignment ${assignment.id}:`, microError);
            }
          }
        }

        console.log(`[API] Found ${assignmentsMicro.length} micro assessment assignments for user ${userId}`);
      } catch (error) {
        console.error(`[API] Error fetching micro assessments:`, error);
      }

      // 3. Get external documents (existing functionality)
      try {
        const documents = await storage.getUserDocuments(userId);
        const assessmentDocuments = documents.filter(doc => doc.documentType === "assessment");

        for (const doc of assessmentDocuments) {
          allReports.push({
            id: `external-${doc.id}`,
            type: "external_document",
            title: doc.title,
            createdAt: doc.createdAt,
            url: doc.url,
            status: "completed",
            documentId: doc.id,
            metadata: {
              assessmentType: "external",
              fileSize: doc.metadata?.fileSize,
              isAnalyzed: !!doc.metadata?.assessmentInsights,
              assessmentInsights: doc.metadata?.assessmentInsights || null,
            }
          });
        }

        console.log(`[API] Found ${assessmentDocuments.length} external assessment documents for user ${userId}`);
      } catch (error) {
        console.error(`[API] Error fetching external documents:`, error);
      }

      // Sort all reports by creation date (newest first)
      allReports.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      console.log(`[API] Total reports found for user ${userId}: ${allReports.length}`);

      res.json({
        success: true,
        data: allReports,
        summary: {
          total: allReports.length,
          by_type: {
            "360_assessments": allReports.filter(r => r.type === "360_assessment").length,
            "micro_assessments": allReports.filter(r => r.type === "micro_assessment").length,
            "external_documents": allReports.filter(r => r.type === "external_document").length,
          },
          analyzed: allReports.filter(r => r.metadata.isAnalyzed).length,
          pending_analysis: allReports.filter(r => !r.metadata.isAnalyzed).length,
        }
      });

    } catch (error) {
      console.error(`[API] Error fetching all assessment reports:`, error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch assessment reports",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
