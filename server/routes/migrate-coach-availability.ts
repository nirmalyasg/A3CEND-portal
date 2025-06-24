/**
 * Migrate coach availability data from coaches table to the new coach_availability_slots table.
 * This is not used in production, but can be used to migrate data from the old schema to the new one.
 */
import express from "express";

import { db, pool } from "../db";
import {
  coaches,
  calendarCredentials,
  CalendarCredentials,
  coachAvailabilitySlots,
  coachCalendarSettings,
  coachingSessions,
} from "@shared/schema";
import { eq, and, gte, lte, isNull, or, inArray } from "drizzle-orm";
const migrateCoachAvailabilityRouter = express.Router();
// Helper function to combine date and time strings into a proper timestamp
function createTimestamp(dateStr, timeStr, timezone = "UTC") {
  // Validate inputs
  if (!dateStr) {
    throw new Error("Date string is required");
  }
  if (!timeStr) {
    throw new Error("Time string is required");
  }

  // dateStr format: "2025-05-31"
  // timeStr format: "09:00" or "09:00:00"

  // Add seconds if not present
  const timeWithSeconds =
    timeStr.includes(":") && timeStr.split(":").length === 2
      ? `${timeStr}:00`
      : timeStr;

  // Combine date and time
  const datetimeStr = `${dateStr} ${timeWithSeconds}`;

  // Create Date object
  const date = new Date(`${datetimeStr} ${timezone === "UTC" ? "Z" : ""}`);

  // Validate the date
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date/time: ${datetimeStr}`);
  }

  return date;
}

// Function to process and insert availability slots for a single coach
async function processCoachAvailability(coach) {
  try {
    const { id: coachId, availability } = coach;

    if (
      !availability ||
      !availability.availabilitySlots ||
      !Array.isArray(availability.availabilitySlots)
    ) {
      console.log(`No availability slots found for coach ${coachId}`);
      return { success: true, processed: 0 };
    }

    const { timezone = "UTC", availabilitySlots } = availability;
    const slotsToInsert = [];

    // Process each availability slot
    for (const slot of availabilitySlots) {
      try {
        const startTime = createTimestamp(slot.date, slot.startTime, timezone);
        const endTime = createTimestamp(slot.date, slot.endTime, timezone);

        const slotData = {
          coachId: coachId,
          startTime: startTime,
          endTime: endTime,
          status: slot.status || "available",
          slotType: "manual",
          timezone: timezone,
          metadata: {
            calendarProvider: null,
            bufferBefore: 0,
            bufferAfter: 0,
            ...slot,
          },
          sessionId: slot.sessionId || null,
        };

        slotsToInsert.push(slotData);
      } catch (error) {
        console.error(
          `Error processing slot for coach ${coachId}:`,
          error.message,
        );
        console.error("Slot data:", slot);
      }
    }

    if (slotsToInsert.length === 0) {
      return { success: true, processed: 0 };
    }

    // Insert slots with conflict handling (upsert)
    const insertedSlots = [];
    for (const slotData of slotsToInsert) {
      try {
        // Check if slot already exists
        const existingSlot = await db
          .select()
          .from(coachAvailabilitySlots)
          .where(
            and(
              eq(coachAvailabilitySlots.coachId, slotData.coachId),
              eq(coachAvailabilitySlots.startTime, slotData.startTime),
              eq(coachAvailabilitySlots.endTime, slotData.endTime),
            ),
          );

        if (existingSlot.length > 0) {
          // Update existing slot
          const updated = await db
            .update(coachAvailabilitySlots)
            .set({
              status: slotData.status,
              slotType: slotData.slotType,
              timezone: slotData.timezone,
              metadata: slotData.metadata,
              sessionId: slotData.sessionId,
            })
            .where(eq(coachAvailabilitySlots.id, existingSlot[0].id))
            .returning();

          insertedSlots.push(updated[0]);
        } else {
          // Insert new slot
          const inserted = await db
            .insert(coachAvailabilitySlots)
            .values(slotData)
            .returning();

          insertedSlots.push(inserted[0]);
        }
      } catch (error) {
        console.error(
          `Error inserting/updating slot for coach ${coachId}:`,
          error.message,
        );
        console.error("Slot data:", slotData);
      }
    }

    return {
      success: true,
      processed: insertedSlots.length,
      slots: insertedSlots,
    };
  } catch (error) {
    console.error(`Error processing coach ${coach.id}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// API Routes

// Process availability for all active coaches
migrateCoachAvailabilityRouter.post(
  "/process-all-coach-availability",
  async (req, res) => {
    try {
      // Get all active coaches
      const activeCoaches = await db
        .select()
        .from(coaches)
        .where(eq(coaches.isActive, "true")); // Adjust based on your boolean storage

      const results = {
        total: activeCoaches.length,
        processed: 0,
        errors: [],
        success: 0,
      };

      // Process each coach
      for (const coach of activeCoaches) {
        const result = await processCoachAvailability(coach);

        if (result.success) {
          results.success++;
          results.processed += result.processed;
        } else {
          results.errors.push({
            coachId: coach.id,
            error: result.error,
          });
        }
      }

      res.json({
        message: "Processing completed",
        results,
      });
    } catch (error) {
      console.error("Error processing all coaches:", error);
      res.status(500).json({
        error: "Internal server error",
        message: error.message,
      });
    }
  },
);

// Process availability for a specific coach
migrateCoachAvailabilityRouter.post(
  "/process-coach-availability/:coachId",
  async (req, res) => {
    try {
      const { coachId } = req.params;

      // Get the specific coach
      const coach = await db
        .select()
        .from(coaches)
        .where(eq(coaches.id, parseInt(coachId)));

      if (coach.length === 0) {
        return res.status(404).json({
          error: "Coach not found",
        });
      }

      const result = await processCoachAvailability(coach[0]);

      if (result.success) {
        res.json({
          message: "Coach availability processed successfully",
          coachId: coachId,
          processed: result.processed,
          slots: result.slots,
        });
      } else {
        res.status(400).json({
          error: "Error processing coach availability",
          message: result.error,
        });
      }
    } catch (error) {
      console.error("Error processing coach:", error);
      res.status(500).json({
        error: "Internal server error",
        message: error.message,
      });
    }
  },
);

// Get availability slots for a coach
migrateCoachAvailabilityRouter.get(
  "/coach-availability/:coachId",
  async (req, res) => {
    try {
      const { coachId } = req.params;

      const slots = await db
        .select()
        .from(coachAvailabilitySlots)
        .where(eq(coachAvailabilitySlots.coachId, parseInt(coachId)));

      res.json({
        coachId: coachId,
        slots: slots,
      });
    } catch (error) {
      console.error("Error fetching availability:", error);
      res.status(500).json({
        error: "Internal server error",
        message: error.message,
      });
    }
  },
);

// Test endpoint to validate time conversion
migrateCoachAvailabilityRouter.post(
  "/test-time-conversion",
  async (req, res) => {
    try {
      console.log("Request body:", req.body);
      const body = {
        date: "2025-05-31",

        startTime: "09:00",

        endTime: "17:00",

        timezone: "UTC",
      };
      const { date, startTime, endTime, timezone = "UTC" } = body;

      // Validate required fields
      if (!date) {
        return res.status(400).json({
          error: "Missing required field: date",
        });
      }
      if (!startTime) {
        return res.status(400).json({
          error: "Missing required field: startTime",
        });
      }
      if (!endTime) {
        return res.status(400).json({
          error: "Missing required field: endTime",
        });
      }

      const start = createTimestamp(date, startTime, timezone);
      const end = createTimestamp(date, endTime, timezone);

      res.json({
        input: { date, startTime, endTime, timezone },
        output: {
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          startTimeLocal: start.toLocaleString(),
          endTimeLocal: end.toLocaleString(),
        },
      });
    } catch (error) {
      console.error("Time conversion error:", error);
      res.status(400).json({
        error: "Invalid date/time format",
        message: error.message,
        receivedData: req.body,
      });
    }
  },
);

export default migrateCoachAvailabilityRouter;
