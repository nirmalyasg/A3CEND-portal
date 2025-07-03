/**
 * Coach Calendar API Routes
 * Handles coach calendar integration, availability management, and slot publishing
 */

import express, { Request, Response } from "express";
import { coachCalendarService } from "../../services/coach-calendar-service";
import { db, pool } from "server/db";
import {
  coaches,
  coachAvailabilitySlots,
  coachCalendarSettings,
} from "@shared/schema";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { requireAuth } from "server/middleware/auth";

const coachCalendarRouter = express.Router();

/**
 * Get coach calendar settings
 */
coachCalendarRouter.get(
  "/settings",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      console.log(`[Coach Calendar API] Getting settings for user ${user.id}`);

      // Get coach ID from user
      const coachData = await db
        .select({ id: coaches.id })
        .from(coaches)
        .where(eq(coaches.userId, user.id))
        .limit(1);

     
      if (coachData.length === 0) {
        return res.status(404).json({
          success: false,
          error: "Coach profile not found",
        });
      }

      const settings = await coachCalendarService.getCoachCalendarSettings(
        coachData[0].id,
      );

      res.json({
        success: true,
        data: settings,
      });
    } catch (error) {
      console.error("[Coach Calendar API] Error getting settings:", error);
      res.status(500).json({
        success: false,
        error: "Failed to get calendar settings",
        message: (error as Error).message,
      });
    }
  },
);

/**
 * Update coach calendar settings
 */
coachCalendarRouter.put(
  "/settings",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const settings = req.body;

      // Get coach ID from user
      const coachData = await db
        .select({ id: coaches.id })
        .from(coaches)
        .where(eq(coaches.userId, user.id))
        .limit(1);

      if (coachData.length === 0) {
        return res.status(404).json({
          success: false,
          error: "Coach profile not found",
        });
      }

      const result = await coachCalendarService.upsertCoachCalendarSettings(
        coachData[0].id,
        settings,
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error("[Coach Calendar API] Error updating settings:", error);
      res.status(500).json({
        success: false,
        error: "Failed to update calendar settings",
        message: (error as Error).message,
      });
    }
  },
);

/**
 * Sync coach calendar and detect available slots
 */
coachCalendarRouter.post(
  "/sync",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const provider = req.body?.provider
      // Get coach ID from user
      const coachData = await db
        .select({ id: coaches.id })
        .from(coaches)
        .where(eq(coaches.userId, user.id))
        .limit(1);

      if (coachData.length === 0) {
        return res.status(404).json({
          success: false,
          error: "Coach profile not found",
        });
      }

      console.log(
        `[Coach Calendar API] Starting calendar sync for coach ${coachData[0].id}`,
      );

      const result = await coachCalendarService.syncCoachCalendar(
        coachData[0].id,
        provider
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error("[Coach Calendar API] Error syncing calendar:", error);
      res.status(500).json({
        success: false,
        error: "Failed to sync calendar",
        message: (error as Error).message,
      });
    }
  },
);

/**
 * Get published availability slots
 */
coachCalendarRouter.get(
  "/published-slots",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;

      // Get coach ID from user
      const coachData = await db
        .select({ id: coaches.id })
        .from(coaches)
        .where(eq(coaches.userId, user.id))
        .limit(1);

      if (coachData.length === 0) {
        return res.status(404).json({
          success: false,
          error: "Coach profile not found",
        });
      }

      // Get published slots for the next 30 days
      const now = new Date();
      const futureDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      const publishedSlots = await db
        .select()
        .from(coachAvailabilitySlots)
        .where(
          and(
            eq(coachAvailabilitySlots.coachId, coachData[0].id),
            eq(coachAvailabilitySlots.status, "published"),
            gte(coachAvailabilitySlots.startTime, now),
            lte(coachAvailabilitySlots.startTime, futureDate),
          ),
        )
        .orderBy(coachAvailabilitySlots.startTime);

      // Transform to match expected format
      const formattedSlots = publishedSlots.map((slot) => ({
        date: slot.startTime.toISOString().split("T")[0],
        startTime: slot.startTime.toTimeString().slice(0, 5),
        endTime: slot.endTime.toTimeString().slice(0, 5),
        status: slot.status,
        sessionId: null,
        source: "calendar",
      }));

      res.json({
        success: true,
        data: formattedSlots,
      });
    } catch (error) {
      console.error(
        "[Coach Calendar API] Error getting published slots:",
        error,
      );
      res.status(500).json({
        success: false,
        error: "Failed to get published slots",
        message: (error as Error).message,
      });
    }
  },
);

/**
 * Get available slots (detected but not yet published)
 */
coachCalendarRouter.get(
  "/available-slots",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;

      // Get coach ID from user
      const coachData = await db
        .select({ id: coaches.id })
        .from(coaches)
        .where(eq(coaches.userId, user.id))
        .limit(1);

      if (coachData.length === 0) {
        return res.status(404).json({
          success: false,
          error: "Coach profile not found",
        });
      }

      // Get available slots for the next 30 days
      const now = new Date();
      const futureDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      const availableSlots = await db
        .select()
        .from(coachAvailabilitySlots)
        .where(
          and(
            eq(coachAvailabilitySlots.coachId, coachData[0].id),
            eq(coachAvailabilitySlots.status, "available"),
            gte(coachAvailabilitySlots.startTime, now),
            lte(coachAvailabilitySlots.startTime, futureDate),
          ),
        )
        .orderBy(coachAvailabilitySlots.startTime);

      // Transform to match expected format
      const formattedSlots = availableSlots.map((slot) => ({
        id: slot.id,
        date: slot.startTime.toISOString().split("T")[0],
        startTime: slot.startTime.toTimeString().slice(0, 5),
        endTime: slot.endTime.toTimeString().slice(0, 5),
        status: slot.status,
        slotType: slot.slotType,
        source: "calendar",
        metadata: slot.metadata
      }));

      res.json({
        success: true,
        data: formattedSlots,
      });
    } catch (error) {
      console.error(
        "[Coach Calendar API] Error getting available slots:",
        error,
      );
      res.status(500).json({
        success: false,
        error: "Failed to get available slots",
        message: (error as Error).message,
      });
    }
  },
);

/**
 * Publish availability slots (make them bookable)
 */
coachCalendarRouter.post(
  "/publish-slots",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { slotIds } = req.body;

      if (!Array.isArray(slotIds) || slotIds.length === 0) {
        return res.status(400).json({
          success: false,
          error: "Invalid slot IDs provided",
        });
      }

      // Get coach ID from user
      const coachData = await db
        .select({ id: coaches.id })
        .from(coaches)
        .where(eq(coaches.userId, user.id))
        .limit(1);

      if (coachData.length === 0) {
        return res.status(404).json({
          success: false,
          error: "Coach profile not found",
        });
      }

      // Update slots to published status
      await db
        .update(coachAvailabilitySlots)
        .set({
          status: "published",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(coachAvailabilitySlots.coachId, coachData[0].id),
            sql`${coachAvailabilitySlots.id} IN (${slotIds.join(",")})`,
          ),
        );

      res.json({
        success: true,
        data: { publishedCount: slotIds.length },
      });
    } catch (error) {
      console.error("[Coach Calendar API] Error publishing slots:", error);
      res.status(500).json({
        success: false,
        error: "Failed to publish slots",
        message: (error as Error).message,
      });
    }
  },
);

/**
 * Get availability summary for dashboard
 */
coachCalendarRouter.get(
  "/availability-summary",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;

      // Get coach ID from user
      const coachData = await db
        .select({ id: coaches.id })
        .from(coaches)
        .where(eq(coaches.userId, user.id))
        .limit(1);

      if (coachData.length === 0) {
        return res.status(404).json({
          success: false,
          error: "Coach profile not found",
        });
      }

      const now = new Date();
      const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      // Get counts of different slot types
      const summaryQuery = await db
        .select({
          status: coachAvailabilitySlots.status,
          count: sql<number>`count(*)`,
        })
        .from(coachAvailabilitySlots)
        .where(
          and(
            eq(coachAvailabilitySlots.coachId, coachData[0].id),
            gte(coachAvailabilitySlots.startTime, now),
            lte(coachAvailabilitySlots.startTime, nextWeek),
          ),
        )
        .groupBy(coachAvailabilitySlots.status);

      const summary = summaryQuery.reduce(
        (acc, row) => {
          acc[row.status] = row.count;
          return acc;
        },
        {} as Record<string, number>,
      );

      res.json({
        success: true,
        data: {
          available: summary.available || 0,
          published: summary.published || 0,
          booked: summary.booked || 0,
          total: Object.values(summary).reduce((sum, count) => sum + count, 0),
        },
      });
    } catch (error) {
      console.error(
        "[Coach Calendar API] Error getting availability summary:",
        error,
      );
      res.status(500).json({
        success: false,
        error: "Failed to get availability summary",
        message: (error as Error).message,
      });
    }
  },
);

export default coachCalendarRouter;
