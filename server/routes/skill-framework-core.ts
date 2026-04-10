import { Router } from "express";
import { db } from "../db";
import {
  skillCatalog,
  learnerSkillProfile,
  skillEvents,
  skillRequests,
  skillAssessmentInvitations,
  skillAssessmentInvitationResponses,
  roleSkillRequirements,
  contentSkillTags,
  users,
  hrmsProfiles,
} from "@shared/schema";
import { eq, and, ilike, desc, asc, sql, inArray, isNull, or } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { authenticateApiKey } from "../middleware/api-key-auth";
import { processSkillEvent } from "../services/skill-event";
import { calculateComposite } from "../services/composite-score";
import crypto from "crypto";

export const skillFrameworkCoreRouter = Router();

// =====================
// SKILL CATALOG
// =====================

// List/search catalog
skillFrameworkCoreRouter.get("/catalog", requireAuth, async (req, res) => {
  try {
    const { domain, category, search, popular } = req.query;

    let query = db.select().from(skillCatalog).where(eq(skillCatalog.isActive, true)).$dynamic();

    const conditions: any[] = [eq(skillCatalog.isActive, true)];

    if (domain && typeof domain === "string") {
      conditions.push(eq(skillCatalog.domain, domain));
    }
    if (category && typeof category === "string") {
      conditions.push(eq(skillCatalog.category, category));
    }
    if (search && typeof search === "string") {
      conditions.push(ilike(skillCatalog.name, `%${search}%`));
    }
    if (popular === "true") {
      conditions.push(eq(skillCatalog.isPopular, true));
    }

    const results = await db
      .select()
      .from(skillCatalog)
      .where(and(...conditions))
      .orderBy(asc(skillCatalog.domain), asc(skillCatalog.category), asc(skillCatalog.name));

    res.json(results);
  } catch (error) {
    console.error("Error fetching skill catalog:", error);
    res.status(500).json({ error: "Failed to fetch skill catalog" });
  }
});

// Get skill by ID
skillFrameworkCoreRouter.get("/catalog/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid skill ID" });

    const [skill] = await db.select().from(skillCatalog).where(eq(skillCatalog.id, id));
    if (!skill) return res.status(404).json({ error: "Skill not found" });

    res.json(skill);
  } catch (error) {
    console.error("Error fetching skill:", error);
    res.status(500).json({ error: "Failed to fetch skill" });
  }
});

// Create skill (admin)
skillFrameworkCoreRouter.post("/catalog", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, domain, category, subcategory, description, levelGuide, suggestedForRoles, source, isPopular } = req.body;

    if (!name || !domain || !category) {
      return res.status(400).json({ error: "name, domain, and category are required" });
    }

    const [created] = await db.insert(skillCatalog).values({
      name,
      domain,
      category,
      subcategory: subcategory || null,
      description: description || null,
      levelGuide: levelGuide || null,
      suggestedForRoles: suggestedForRoles || null,
      source: source || "system",
      isPopular: isPopular || false,
    }).returning();

    res.status(201).json(created);
  } catch (error) {
    console.error("Error creating skill:", error);
    res.status(500).json({ error: "Failed to create skill" });
  }
});

// Update skill (admin)
skillFrameworkCoreRouter.patch("/catalog/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid skill ID" });

    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    const allowedFields = ["name", "domain", "category", "subcategory", "description", "levelGuide", "suggestedForRoles", "source", "isPopular", "isActive"];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    const [updated] = await db.update(skillCatalog).set(updateData).where(eq(skillCatalog.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Skill not found" });

    res.json(updated);
  } catch (error) {
    console.error("Error updating skill:", error);
    res.status(500).json({ error: "Failed to update skill" });
  }
});

// Soft delete skill (admin)
skillFrameworkCoreRouter.delete("/catalog/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid skill ID" });

    const [updated] = await db
      .update(skillCatalog)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(skillCatalog.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: "Skill not found" });
    res.json({ success: true, message: "Skill deactivated" });
  } catch (error) {
    console.error("Error deleting skill:", error);
    res.status(500).json({ error: "Failed to delete skill" });
  }
});

// Get catalog domains (for filters)
skillFrameworkCoreRouter.get("/catalog-domains", requireAuth, async (_req, res) => {
  try {
    const results = await db
      .selectDistinct({ domain: skillCatalog.domain })
      .from(skillCatalog)
      .where(eq(skillCatalog.isActive, true))
      .orderBy(asc(skillCatalog.domain));

    res.json(results.map((r) => r.domain));
  } catch (error) {
    console.error("Error fetching domains:", error);
    res.status(500).json({ error: "Failed to fetch domains" });
  }
});

// Get categories for a domain (for filters)
skillFrameworkCoreRouter.get("/catalog-categories", requireAuth, async (req, res) => {
  try {
    const { domain } = req.query;
    const conditions: any[] = [eq(skillCatalog.isActive, true)];
    if (domain && typeof domain === "string") {
      conditions.push(eq(skillCatalog.domain, domain));
    }

    const results = await db
      .selectDistinct({ category: skillCatalog.category })
      .from(skillCatalog)
      .where(and(...conditions))
      .orderBy(asc(skillCatalog.category));

    res.json(results.map((r) => r.category));
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// =====================
// SKILL REQUESTS
// =====================

// Create skill request
skillFrameworkCoreRouter.post("/requests", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { skillName, category, justification } = req.body;

    if (!skillName) return res.status(400).json({ error: "skillName is required" });

    // Check no duplicate pending request
    const [existing] = await db
      .select()
      .from(skillRequests)
      .where(
        and(
          eq(skillRequests.userId, userId),
          ilike(skillRequests.requestedSkillName, skillName),
          eq(skillRequests.status, "pending"),
        ),
      );

    if (existing) {
      return res.status(409).json({ error: "You already have a pending request for this skill" });
    }

    // Check skill doesn't already exist in catalog
    const [existingSkill] = await db
      .select()
      .from(skillCatalog)
      .where(and(ilike(skillCatalog.name, skillName), eq(skillCatalog.isActive, true)));

    if (existingSkill) {
      return res.status(409).json({ error: "This skill already exists in the catalog" });
    }

    const [created] = await db.insert(skillRequests).values({
      userId,
      requestedSkillName: skillName,
      suggestedCategory: category || null,
      justification: justification || null,
    }).returning();

    res.status(201).json(created);
  } catch (error) {
    console.error("Error creating skill request:", error);
    res.status(500).json({ error: "Failed to create skill request" });
  }
});

// List pending requests (admin)
skillFrameworkCoreRouter.get("/requests", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const results = await db
      .select({
        request: skillRequests,
        user: { id: users.id, displayName: users.displayName, email: users.email },
      })
      .from(skillRequests)
      .leftJoin(users, eq(skillRequests.userId, users.id))
      .orderBy(desc(skillRequests.createdAt));

    res.json(results);
  } catch (error) {
    console.error("Error fetching skill requests:", error);
    res.status(500).json({ error: "Failed to fetch skill requests" });
  }
});

// Approve/reject request (admin)
skillFrameworkCoreRouter.patch("/requests/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid request ID" });

    const { status } = req.body;
    if (!status || !["approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: 'status must be "approved" or "rejected"' });
    }

    const [request] = await db.select().from(skillRequests).where(eq(skillRequests.id, id));
    if (!request) return res.status(404).json({ error: "Request not found" });
    if (request.status !== "pending") return res.status(409).json({ error: "Request already reviewed" });

    const [updated] = await db
      .update(skillRequests)
      .set({ status, reviewedAt: new Date() })
      .where(eq(skillRequests.id, id))
      .returning();

    // On approve: create skill in catalog + add to requester's profile
    if (status === "approved") {
      const [newSkill] = await db.insert(skillCatalog).values({
        name: request.requestedSkillName,
        domain: "General",
        category: request.suggestedCategory || "General",
        source: "org_custom",
      }).returning();

      await db.insert(learnerSkillProfile).values({
        userId: request.userId,
        skillId: newSkill.id,
        selfRating: 3.0,
        compositeScore: 3.0,
        totalDataPoints: 1,
        lastUpdatedBy: "skill_request_approval",
      });
    }

    res.json(updated);
  } catch (error) {
    console.error("Error reviewing skill request:", error);
    res.status(500).json({ error: "Failed to review skill request" });
  }
});

// =====================
// SKILL EVENTS (external API)
// =====================

skillFrameworkCoreRouter.post("/events", authenticateApiKey, async (req, res) => {
  try {
    const { user_id, skill_id, source_product, source_id, score, evidence } = req.body;

    if (!user_id || !skill_id || !score) {
      return res.status(400).json({ error: "user_id, skill_id, and score are required" });
    }

    const result = await processSkillEvent({
      userId: user_id,
      skillId: skill_id,
      companyId: req.orgId,
      sourceProduct: source_product || req.sourceProduct || "unknown",
      sourceId: source_id,
      score,
      evidence,
    });

    res.status(201).json(result);
  } catch (error) {
    console.error("Error processing skill event:", error);
    res.status(500).json({ error: "Failed to process skill event" });
  }
});

// =====================
// SKILL PROFILE
// =====================

// My skill profile
skillFrameworkCoreRouter.get("/profile", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;

    const profiles = await db
      .select({
        profile: learnerSkillProfile,
        skill: {
          id: skillCatalog.id,
          name: skillCatalog.name,
          domain: skillCatalog.domain,
          category: skillCatalog.category,
          levelGuide: skillCatalog.levelGuide,
        },
      })
      .from(learnerSkillProfile)
      .innerJoin(skillCatalog, eq(learnerSkillProfile.skillId, skillCatalog.id))
      .where(eq(learnerSkillProfile.userId, userId))
      .orderBy(asc(skillCatalog.domain), asc(skillCatalog.name));

    res.json(profiles);
  } catch (error) {
    console.error("Error fetching skill profile:", error);
    res.status(500).json({ error: "Failed to fetch skill profile" });
  }
});

// User skill profile (admin)
skillFrameworkCoreRouter.get("/profile/:userId", requireAuth, requireAdmin, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) return res.status(400).json({ error: "Invalid user ID" });

    const profiles = await db
      .select({
        profile: learnerSkillProfile,
        skill: {
          id: skillCatalog.id,
          name: skillCatalog.name,
          domain: skillCatalog.domain,
          category: skillCatalog.category,
          levelGuide: skillCatalog.levelGuide,
        },
      })
      .from(learnerSkillProfile)
      .innerJoin(skillCatalog, eq(learnerSkillProfile.skillId, skillCatalog.id))
      .where(eq(learnerSkillProfile.userId, userId))
      .orderBy(asc(skillCatalog.domain), asc(skillCatalog.name));

    res.json(profiles);
  } catch (error) {
    console.error("Error fetching user skill profile:", error);
    res.status(500).json({ error: "Failed to fetch user skill profile" });
  }
});

// Skill event history for a user+skill (for trend charts)
skillFrameworkCoreRouter.get("/profile/:userId/history", requireAuth, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) return res.status(400).json({ error: "Invalid user ID" });

    const { skillId, limit: queryLimit } = req.query;
    const conditions: any[] = [eq(skillEvents.userId, userId)];

    if (skillId) {
      const sid = parseInt(skillId as string);
      if (!isNaN(sid)) conditions.push(eq(skillEvents.skillId, sid));
    }

    const maxRows = Math.min(parseInt(queryLimit as string) || 50, 200);

    const events = await db
      .select({
        event: skillEvents,
        skillName: skillCatalog.name,
      })
      .from(skillEvents)
      .innerJoin(skillCatalog, eq(skillEvents.skillId, skillCatalog.id))
      .where(and(...conditions))
      .orderBy(desc(skillEvents.createdAt))
      .limit(maxRows);

    res.json(events);
  } catch (error) {
    console.error("Error fetching skill history:", error);
    res.status(500).json({ error: "Failed to fetch skill history" });
  }
});

// Skill gaps for a user
skillFrameworkCoreRouter.get("/profile/:userId/gaps", requireAuth, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) return res.status(400).json({ error: "Invalid user ID" });

    // Get user's job title from hrmsProfiles to find their role
    const [userProfile] = await db
      .select({ jobTitle: hrmsProfiles.jobTitle })
      .from(hrmsProfiles)
      .where(eq(hrmsProfiles.userId, userId));

    if (!userProfile?.jobTitle) {
      return res.json([]);
    }

    // Get role requirements
    const requirements = await db
      .select({
        skillId: roleSkillRequirements.skillId,
        requiredLevel: roleSkillRequirements.requiredLevel,
        priority: roleSkillRequirements.priority,
        skillName: skillCatalog.name,
        domain: skillCatalog.domain,
        category: skillCatalog.category,
      })
      .from(roleSkillRequirements)
      .innerJoin(skillCatalog, eq(roleSkillRequirements.skillId, skillCatalog.id))
      .where(ilike(roleSkillRequirements.roleName, userProfile.jobTitle));

    if (requirements.length === 0) return res.json([]);

    // Get user's current profile scores for these skills
    const skillIds = requirements.map((r) => r.skillId);
    const profiles = await db
      .select()
      .from(learnerSkillProfile)
      .where(and(eq(learnerSkillProfile.userId, userId), inArray(learnerSkillProfile.skillId, skillIds)));

    const profileMap = new Map(profiles.map((p) => [p.skillId, p]));

    const gaps = requirements
      .map((r) => {
        const profile = profileMap.get(r.skillId);
        const currentScore = profile?.compositeScore ?? 0;
        return {
          skillId: r.skillId,
          skillName: r.skillName,
          domain: r.domain,
          category: r.category,
          requiredLevel: r.requiredLevel,
          compositeScore: currentScore,
          gap: r.requiredLevel - currentScore,
          priority: r.priority,
        };
      })
      .sort((a, b) => b.gap - a.gap);

    res.json(gaps);
  } catch (error) {
    console.error("Error fetching skill gaps:", error);
    res.status(500).json({ error: "Failed to fetch skill gaps" });
  }
});

// Update self-rating
skillFrameworkCoreRouter.patch("/profile/self-rating", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { skillId, rating } = req.body;

    if (!skillId || rating === undefined) {
      return res.status(400).json({ error: "skillId and rating are required" });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: "rating must be between 1 and 5" });
    }

    const result = await processSkillEvent({
      userId,
      skillId,
      sourceProduct: "self",
      score: rating,
    });

    res.json(result);
  } catch (error) {
    console.error("Error updating self-rating:", error);
    res.status(500).json({ error: "Failed to update self-rating" });
  }
});

// Add skill to my profile
skillFrameworkCoreRouter.post("/profile/add-skill", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { skillId } = req.body;

    if (!skillId) return res.status(400).json({ error: "skillId is required" });

    // Check skill exists
    const [skill] = await db.select().from(skillCatalog).where(eq(skillCatalog.id, skillId));
    if (!skill) return res.status(404).json({ error: "Skill not found" });

    // Check not already in profile
    const [existing] = await db
      .select()
      .from(learnerSkillProfile)
      .where(and(eq(learnerSkillProfile.userId, userId), eq(learnerSkillProfile.skillId, skillId)));

    if (existing) return res.status(409).json({ error: "Skill already in your profile" });

    const [created] = await db.insert(learnerSkillProfile).values({
      userId,
      skillId,
      totalDataPoints: 0,
    }).returning();

    res.status(201).json(created);
  } catch (error) {
    console.error("Error adding skill to profile:", error);
    res.status(500).json({ error: "Failed to add skill to profile" });
  }
});

// =====================
// TEAM / ORG VIEWS
// =====================

// Org-wide gap analysis (admin)
skillFrameworkCoreRouter.get("/org/gap-analysis", requireAuth, requireAdmin, async (_req, res) => {
  try {
    // Get all active skills
    const allSkills = await db
      .select()
      .from(skillCatalog)
      .where(eq(skillCatalog.isActive, true));

    // Count total users with profiles
    const totalUsersResult = await db
      .selectDistinct({ userId: learnerSkillProfile.userId })
      .from(learnerSkillProfile);
    const totalUsers = totalUsersResult.length || 1;

    // Get coverage and proficiency per skill
    const skillStats = await db
      .select({
        skillId: learnerSkillProfile.skillId,
        employeeCount: sql<number>`count(distinct ${learnerSkillProfile.userId})`,
        avgProficiency: sql<number>`avg(${learnerSkillProfile.compositeScore})`,
      })
      .from(learnerSkillProfile)
      .where(sql`${learnerSkillProfile.compositeScore} > 0`)
      .groupBy(learnerSkillProfile.skillId);

    const statsMap = new Map(skillStats.map((s) => [s.skillId, s]));

    const analysis = allSkills.map((skill) => {
      const stats = statsMap.get(skill.id);
      const coverage = stats ? (Number(stats.employeeCount) / totalUsers) * 100 : 0;
      const proficiency = stats ? Number(stats.avgProficiency) : 0;

      let quadrant: string;
      if (coverage <= 50 && proficiency <= 2.5) quadrant = "critical";
      else if (coverage > 50 && proficiency <= 2.5) quadrant = "training_needed";
      else if (coverage <= 50 && proficiency > 2.5) quadrant = "hiring_needed";
      else quadrant = "strong";

      return {
        skillId: skill.id,
        skillName: skill.name,
        domain: skill.domain,
        category: skill.category,
        coverage: Math.round(coverage * 10) / 10,
        avgProficiency: Math.round(proficiency * 100) / 100,
        employeeCount: stats ? Number(stats.employeeCount) : 0,
        quadrant,
      };
    });

    res.json(analysis);
  } catch (error) {
    console.error("Error computing gap analysis:", error);
    res.status(500).json({ error: "Failed to compute gap analysis" });
  }
});

// =====================
// ROLE-SKILL REQUIREMENTS
// =====================

// List roles with skill counts
skillFrameworkCoreRouter.get("/roles", requireAuth, async (_req, res) => {
  try {
    const results = await db
      .select({
        roleName: roleSkillRequirements.roleName,
        skillCount: sql<number>`count(*)`,
      })
      .from(roleSkillRequirements)
      .groupBy(roleSkillRequirements.roleName)
      .orderBy(asc(roleSkillRequirements.roleName));

    res.json(results);
  } catch (error) {
    console.error("Error fetching roles:", error);
    res.status(500).json({ error: "Failed to fetch roles" });
  }
});

// Get role skill requirements
skillFrameworkCoreRouter.get("/roles/:roleName", requireAuth, async (req, res) => {
  try {
    const roleName = req.params.roleName;

    const results = await db
      .select({
        requirement: roleSkillRequirements,
        skill: {
          id: skillCatalog.id,
          name: skillCatalog.name,
          domain: skillCatalog.domain,
          category: skillCatalog.category,
        },
      })
      .from(roleSkillRequirements)
      .innerJoin(skillCatalog, eq(roleSkillRequirements.skillId, skillCatalog.id))
      .where(ilike(roleSkillRequirements.roleName, roleName))
      .orderBy(asc(skillCatalog.domain), asc(skillCatalog.name));

    res.json(results);
  } catch (error) {
    console.error("Error fetching role skills:", error);
    res.status(500).json({ error: "Failed to fetch role skills" });
  }
});

// Create/update role skills (admin)
skillFrameworkCoreRouter.post("/roles", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { roleName, skills: roleSkills } = req.body;

    if (!roleName || !Array.isArray(roleSkills)) {
      return res.status(400).json({ error: "roleName and skills array are required" });
    }

    // Delete existing requirements for this role, then insert new ones
    await db.delete(roleSkillRequirements).where(ilike(roleSkillRequirements.roleName, roleName));

    if (roleSkills.length > 0) {
      await db.insert(roleSkillRequirements).values(
        roleSkills.map((s: { skillId: number; requiredLevel: number; priority?: string }) => ({
          roleName,
          skillId: s.skillId,
          requiredLevel: s.requiredLevel,
          priority: s.priority || "important",
        })),
      );
    }

    res.json({ success: true, message: `Role '${roleName}' updated with ${roleSkills.length} skills` });
  } catch (error) {
    console.error("Error updating role skills:", error);
    res.status(500).json({ error: "Failed to update role skills" });
  }
});

// Delete role (admin)
skillFrameworkCoreRouter.delete("/roles/:roleName", requireAuth, requireAdmin, async (req, res) => {
  try {
    const roleName = req.params.roleName;
    await db.delete(roleSkillRequirements).where(ilike(roleSkillRequirements.roleName, roleName));
    res.json({ success: true, message: `Role '${roleName}' deleted` });
  } catch (error) {
    console.error("Error deleting role:", error);
    res.status(500).json({ error: "Failed to delete role" });
  }
});

// =====================
// ASSESSMENT INVITATIONS
// =====================

// Create assessment invitation
skillFrameworkCoreRouter.post("/assessments/invite", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { assessorName, assessorEmail, assessmentType, message } = req.body;

    if (!assessorName || !assessorEmail) {
      return res.status(400).json({ error: "assessorName and assessorEmail are required" });
    }

    if (assessmentType && !["manager", "peer", "client"].includes(assessmentType)) {
      return res.status(400).json({ error: 'assessmentType must be "manager", "peer", or "client"' });
    }

    // Get user's skills to assess (all skills in profile with selfRating)
    const userSkills = await db
      .select()
      .from(learnerSkillProfile)
      .where(and(eq(learnerSkillProfile.userId, userId), sql`${learnerSkillProfile.selfRating} IS NOT NULL`));

    if (userSkills.length === 0) {
      return res.status(400).json({ error: "No rated skills found in your profile. Rate some skills first." });
    }

    const token = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const [created] = await db.insert(skillAssessmentInvitations).values({
      employeeId: userId,
      assessorName,
      assessorEmail,
      assessmentType: assessmentType || "manager",
      assessmentToken: token,
      skillsToAssess: userSkills.map((s) => s.skillId),
      message: message || null,
      expiresAt,
    }).returning();

    res.status(201).json({ ...created, assessmentUrl: `/assessment/take/${token}` });
  } catch (error) {
    console.error("Error creating assessment invitation:", error);
    res.status(500).json({ error: "Failed to create assessment invitation" });
  }
});

// Get assessment by token (public)
skillFrameworkCoreRouter.get("/assessments/take/:token", async (req, res) => {
  try {
    const token = req.params.token;

    const [assessment] = await db
      .select()
      .from(skillAssessmentInvitations)
      .where(eq(skillAssessmentInvitations.assessmentToken, token));

    if (!assessment) return res.status(404).json({ error: "Assessment not found" });
    if (assessment.status === "completed") return res.status(400).json({ error: "Assessment already completed" });
    if (new Date() > assessment.expiresAt) return res.status(400).json({ error: "Assessment has expired" });

    // Get employee name
    const [employee] = await db
      .select({ displayName: users.displayName, email: users.email })
      .from(users)
      .where(eq(users.id, assessment.employeeId));

    // Get skills to assess
    const skillIds = assessment.skillsToAssess as number[];
    const skillsToRate = skillIds.length > 0
      ? await db.select().from(skillCatalog).where(inArray(skillCatalog.id, skillIds))
      : [];

    res.json({
      assessorName: assessment.assessorName,
      assessmentType: assessment.assessmentType,
      employeeName: employee?.displayName || employee?.email || "Unknown",
      skills: skillsToRate,
    });
  } catch (error) {
    console.error("Error fetching assessment:", error);
    res.status(500).json({ error: "Failed to fetch assessment" });
  }
});

// Submit assessment (public)
skillFrameworkCoreRouter.post("/assessments/take/:token/submit", async (req, res) => {
  try {
    const token = req.params.token;
    const { ratings, comments } = req.body;

    if (!ratings || typeof ratings !== "object") {
      return res.status(400).json({ error: "ratings object is required" });
    }

    const [assessment] = await db
      .select()
      .from(skillAssessmentInvitations)
      .where(eq(skillAssessmentInvitations.assessmentToken, token));

    if (!assessment) return res.status(404).json({ error: "Assessment not found" });
    if (assessment.status === "completed") return res.status(400).json({ error: "Assessment already completed" });
    if (new Date() > assessment.expiresAt) return res.status(400).json({ error: "Assessment has expired" });

    // Insert responses and create skill events
    for (const [skillIdStr, rating] of Object.entries(ratings)) {
      const skillId = parseInt(skillIdStr);
      if (isNaN(skillId) || typeof rating !== "number") continue;

      await db.insert(skillAssessmentInvitationResponses).values({
        assessmentId: assessment.id,
        skillId,
        rating,
        comments: comments?.[skillIdStr] || null,
      });

      // Create a skill event for each rated skill
      await processSkillEvent({
        userId: assessment.employeeId,
        skillId,
        sourceProduct: assessment.assessmentType || "manager",
        sourceId: `skill_assessment_${assessment.id}`,
        score: rating,
      });
    }

    // Mark assessment as completed
    await db
      .update(skillAssessmentInvitations)
      .set({ status: "completed", completedAt: new Date() })
      .where(eq(skillAssessmentInvitations.id, assessment.id));

    res.json({ success: true, message: "Assessment submitted successfully" });
  } catch (error) {
    console.error("Error submitting assessment:", error);
    res.status(500).json({ error: "Failed to submit assessment" });
  }
});

// My assessment history
skillFrameworkCoreRouter.get("/assessments/history", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;

    const assessments = await db
      .select()
      .from(skillAssessmentInvitations)
      .where(eq(skillAssessmentInvitations.employeeId, userId))
      .orderBy(desc(skillAssessmentInvitations.createdAt));

    res.json(assessments);
  } catch (error) {
    console.error("Error fetching assessment history:", error);
    res.status(500).json({ error: "Failed to fetch assessment history" });
  }
});

// =====================
// CONTENT-SKILL TAGS
// =====================

// Find content by skill
skillFrameworkCoreRouter.get("/content", requireAuth, async (req, res) => {
  try {
    const { skillId } = req.query;
    if (!skillId) return res.status(400).json({ error: "skillId query param is required" });

    const sid = parseInt(skillId as string);
    if (isNaN(sid)) return res.status(400).json({ error: "Invalid skillId" });

    const tags = await db
      .select()
      .from(contentSkillTags)
      .where(eq(contentSkillTags.skillId, sid))
      .orderBy(desc(contentSkillTags.relevance));

    res.json(tags);
  } catch (error) {
    console.error("Error fetching content by skill:", error);
    res.status(500).json({ error: "Failed to fetch content" });
  }
});

// Tag content to skill (admin or API key)
skillFrameworkCoreRouter.post("/content/tag", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { contentType, contentId, skillId, relevance } = req.body;

    if (!contentType || !contentId || !skillId) {
      return res.status(400).json({ error: "contentType, contentId, and skillId are required" });
    }

    const [created] = await db.insert(contentSkillTags).values({
      contentType,
      contentId,
      skillId,
      relevance: relevance || null,
      autoTagged: false,
    }).returning();

    res.status(201).json(created);
  } catch (error) {
    console.error("Error tagging content:", error);
    res.status(500).json({ error: "Failed to tag content" });
  }
});

// =====================
// RECOMMENDATIONS
// =====================

// Skill-gap-driven recommendations
skillFrameworkCoreRouter.get("/recommendations", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;

    // Get user's job title
    const [userProfile] = await db
      .select({ jobTitle: hrmsProfiles.jobTitle })
      .from(hrmsProfiles)
      .where(eq(hrmsProfiles.userId, userId));

    if (!userProfile?.jobTitle) {
      return res.json([]);
    }

    // Get skill gaps
    const requirements = await db
      .select({
        skillId: roleSkillRequirements.skillId,
        requiredLevel: roleSkillRequirements.requiredLevel,
        skillName: skillCatalog.name,
      })
      .from(roleSkillRequirements)
      .innerJoin(skillCatalog, eq(roleSkillRequirements.skillId, skillCatalog.id))
      .where(ilike(roleSkillRequirements.roleName, userProfile.jobTitle));

    if (requirements.length === 0) return res.json([]);

    const skillIds = requirements.map((r) => r.skillId);
    const profiles = await db
      .select()
      .from(learnerSkillProfile)
      .where(and(eq(learnerSkillProfile.userId, userId), inArray(learnerSkillProfile.skillId, skillIds)));

    const profileMap = new Map(profiles.map((p) => [p.skillId, p]));

    // Top 5 gaps
    const gaps = requirements
      .map((r) => {
        const profile = profileMap.get(r.skillId);
        return {
          skillId: r.skillId,
          skillName: r.skillName,
          currentLevel: profile?.compositeScore ?? 0,
          requiredLevel: r.requiredLevel,
          gap: r.requiredLevel - (profile?.compositeScore ?? 0),
        };
      })
      .filter((g) => g.gap > 0)
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 5);

    // Find tagged content for each gap
    const recommendations = [];
    for (const gap of gaps) {
      const taggedContent = await db
        .select()
        .from(contentSkillTags)
        .where(eq(contentSkillTags.skillId, gap.skillId));

      recommendations.push({
        type: "skill_gap",
        skillName: gap.skillName,
        currentLevel: gap.currentLevel,
        requiredLevel: gap.requiredLevel,
        gap: gap.gap,
        content: taggedContent,
        aiReason: `Your ${gap.skillName} is at ${gap.currentLevel.toFixed(1)}/5, your role requires ${gap.requiredLevel.toFixed(1)}/5`,
      });
    }

    res.json(recommendations);
  } catch (error) {
    console.error("Error fetching recommendations:", error);
    res.status(500).json({ error: "Failed to fetch recommendations" });
  }
});
