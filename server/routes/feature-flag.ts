import { Router } from "express";
import { storage } from "../storage";
import { requireAuth } from "../middleware/auth";
import {
  featureFlags,
  featureFlagControls,
  coachingCompanies,
} from "@shared/schema";
import { sendReportSharedEmailToCoach } from "../utils/email";
import { getBaseUrl } from "../utils/url-helper";
import { openai } from "server/utils/openai-client";
import { db, pool } from "server/db";
import {
  getTableColumns,
  and,
  eq,
  gt,
  not,
  or,
  inArray,
  sql,
  desc,
  isNull,
} from "drizzle-orm";
export const featureFlagRouter = Router();

// Apply authentication middleware to all routes
featureFlagRouter.use(requireAuth);

//need to fetch allowed(by admin) features for a company
featureFlagRouter.get("/", async (req, res) => {
  try {
    const userType = req.user?.userType;
    const { userId, role, companyId } = req.query;
    let flags = await db.select().from(featureFlags);

    if (userType === "coaching_company") {
      const company = await db
        .select()
        .from(coachingCompanies)
        .where(eq(coachingCompanies.userId, req.user.id));

      const flagControls = await db
        .select()
        .from(featureFlagControls)
        .where(eq(featureFlagControls.companyId, company[0]?.id));

      if (flagControls && flagControls?.length) {
        // some flags have company-level overrides
        flags = flags.filter((flag) => {
          const override = flagControls.find(
            (c) => c.featureFlagId === flag.id,
          );
          if (override) {
            return override.isEnabled === true;
          }
          return true;
        });
      }
    }

    // Base query for flags

    // If user context provided, merge with overrides
    if (userId || role || companyId) {
      const controls = await db
        .select()
        .from(featureFlagControls)
        .where(
          or(
            userId ? eq(featureFlagControls.userId, Number(userId)) : undefined,
            role ? eq(featureFlagControls.role, role as string) : undefined,
            companyId
              ? eq(featureFlagControls.companyId, Number(companyId))
              : undefined,
          ).filter(Boolean) as any,
        );

      // Merge base flags with user/company-specific overrides
      flags = flags.map((flag) => {
        const override = controls.find((c) => c.featureFlagId === flag.id);
        return {
          ...flag,
          isEnabled: override?.isEnabled ?? flag.isEnabled,
        };
      });
    }

    return res.json({ success: true, data: flags });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to get feature flags",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

featureFlagRouter.post("/", async (req, res) => {
  try {
    const { name, description, isEnabled } = req.body;

    if (!name) {
      return res
        .status(400)
        .json({ success: false, message: "Name is required" });
    }

    const [flag] = await db
      .insert(featureFlags)
      .values({
        name,
        description,
        isEnabled: !!is_enabled,
      })
      .onConflictDoUpdate({
        target: featureFlags.name,
        set: { description, isEnabled },
      })
      .returning();

    return res.status(201).json({ success: true, data: flag });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to create or update feature flag",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

featureFlagRouter.post("/:id/control", async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, role, companyId, isEnabled } = req.body;

    if (!id)
      return res.status(400).json({ message: "featureFlagId is required" });

    const [control] = await db
      .insert(featureFlagControls)
      .values({
        featureFlagId: Number(id),
        userId,
        role,
        companyId,
        isEnabled,
      })
      .onConflictDoUpdate({
        target: [
          featureFlagControls.featureFlagId,
          featureFlagControls.userId,
          // featureFlagControls.role,
          // featureFlagControls.companyId,
        ],
        set: { userId, role, companyId, isEnabled, updatedAt: new Date() },
      })
      .returning();

    return res.json({ success: true, data: control });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to update feature flag control",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

featureFlagRouter.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await db.delete(featureFlags).where(eq(featureFlags.id, Number(id)));

    return res.json({
      success: true,
      message: "Feature flag deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete feature flag",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

featureFlagRouter.delete("/:id/control", async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, role, companyId } = req.body;

    await db
      .delete(featureFlagControls)
      .where(
        and(
          eq(featureFlagControls.featureFlagId, Number(id)),
          userId ? eq(featureFlagControls.userId, Number(userId)) : undefined,
          role ? eq(featureFlagControls.role, role as string) : undefined,
          companyId
            ? eq(featureFlagControls.companyId, Number(companyId))
            : undefined,
        ).filter(Boolean) as any,
      );

    return res.json({
      success: true,
      message: "Feature flag control deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete feature flag control",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});
