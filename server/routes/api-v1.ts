// =====================================================================
// Public integration API (mounted at /api/v1)
//
// All routes use the productConnections API key middleware. Integrators
// (e.g. Integrated Learning) hold an x-api-key scoped to a single
// coaching company; reads and writes are filtered to that companyId.
//
// Surface matches the integration spec documented on the connection
// page and consumed by IL's api/services/a3cend-client.service.ts.
// =====================================================================
import { Router } from "express";
import { db } from "../db";
import {
  users,
  skillCatalog,
  learnerSkillProfile,
} from "@shared/schema";
import { eq, and, asc } from "drizzle-orm";
import { authenticateApiKey } from "../middleware/api-key-auth";
import { processSkillEvent } from "../services/skill-event";

export const apiV1Router = Router();
apiV1Router.use(authenticateApiKey);

// ── POST /skills/events ─────────────────────────────────────────────
// Writeback ingest. Accepts camelCase per the integration spec; maps
// to the same processSkillEvent the /api/skills-core/events handler
// uses so EMA logic and composite recalculation stay in one place.
apiV1Router.post("/skills/events", async (req, res) => {
  try {
    const { userId, skillId, sourceProduct, sourceId, score, evidence } = req.body ?? {};
    const numericUserId = Number(userId);
    const numericSkillId = Number(skillId);
    const numericScore = Number(score);
    if (!Number.isFinite(numericUserId) || !Number.isFinite(numericSkillId) || !Number.isFinite(numericScore)) {
      return res.status(400).json({ error: "userId, skillId, and score are required and must be numeric" });
    }
    const result = await processSkillEvent({
      userId: numericUserId,
      skillId: numericSkillId,
      companyId: req.orgId,
      sourceProduct: typeof sourceProduct === "string" && sourceProduct.length > 0
        ? sourceProduct
        : (req.sourceProduct ?? "unknown"),
      sourceId: sourceId != null ? String(sourceId) : undefined,
      score: numericScore,
      evidence,
    });
    return res.status(201).json({ data: result });
  } catch (err) {
    console.error("[api/v1] /skills/events failed:", err);
    return res.status(500).json({ error: "Failed to process skill event" });
  }
});

// ── GET /learners/resolve?email=X ───────────────────────────────────
// Email → A3 user_id mapping. Integrators don't know A3's internal id
// and need this to call /skills/events. 404 signals "not yet
// provisioned in A3" — IL treats that as a skip, not an error.
apiV1Router.get("/learners/resolve", async (req, res) => {
  try {
    const raw = req.query.email;
    const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    if (!email) return res.status(400).json({ error: "email query parameter required" });

    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) return res.status(404).json({ error: "User not found" });

    // displayName is the only name field on the users table; split on
    // the first whitespace for a best-effort first/last so the response
    // matches the shape integrators have already coded against.
    let firstName: string | null = null;
    let lastName: string | null = null;
    if (user.displayName) {
      const trimmed = user.displayName.trim();
      const splitAt = trimmed.indexOf(" ");
      if (splitAt === -1) {
        firstName = trimmed || null;
      } else {
        firstName = trimmed.slice(0, splitAt) || null;
        lastName = trimmed.slice(splitAt + 1).trim() || null;
      }
    }

    return res.json({
      data: {
        id: user.id,
        email: user.email,
        firstName,
        lastName,
        companyId: req.orgId ?? null,
      },
    });
  } catch (err) {
    console.error("[api/v1] /learners/resolve failed:", err);
    return res.status(500).json({ error: "Failed to resolve learner" });
  }
});

// ── GET /skills/ratings/:userId ─────────────────────────────────────
// Per-user skill profile, scoped to the API key's companyId. Returns
// the EMA-cached practice/assessment ratings (plus the other source
// columns and composite) so integrators can show the writeback result
// back to admins without re-aggregating session data on their side.
apiV1Router.get("/skills/ratings/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId, 10);
    if (!Number.isFinite(userId)) return res.status(400).json({ error: "Invalid userId" });

    const conditions = [eq(learnerSkillProfile.userId, userId)];
    if (req.orgId != null) {
      conditions.push(eq(learnerSkillProfile.companyId, req.orgId));
    }

    const rows = await db
      .select({
        skillId: skillCatalog.id,
        skillName: skillCatalog.name,
        domain: skillCatalog.domain,
        category: skillCatalog.category,
        selfRating: learnerSkillProfile.selfRating,
        managerRating: learnerSkillProfile.managerRating,
        peerRating: learnerSkillProfile.peerRating,
        clientRating: learnerSkillProfile.clientRating,
        practiceRating: learnerSkillProfile.practiceRating,
        assessmentRating: learnerSkillProfile.assessmentRating,
        courseRating: learnerSkillProfile.courseRating,
        compositeScore: learnerSkillProfile.compositeScore,
        totalDataPoints: learnerSkillProfile.totalDataPoints,
        updatedAt: learnerSkillProfile.updatedAt,
      })
      .from(learnerSkillProfile)
      .innerJoin(skillCatalog, eq(learnerSkillProfile.skillId, skillCatalog.id))
      .where(and(...conditions))
      .orderBy(asc(skillCatalog.domain), asc(skillCatalog.name));

    return res.json({ data: rows });
  } catch (err) {
    console.error("[api/v1] /skills/ratings/:userId failed:", err);
    return res.status(500).json({ error: "Failed to fetch skill ratings" });
  }
});
