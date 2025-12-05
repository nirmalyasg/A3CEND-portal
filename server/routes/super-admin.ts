import { Router } from "express";
import { db } from "../db";
import { requireAuth } from "../middleware/auth";
import { requireSuperAdmin, requirePermission } from "../middleware/rbac";
import {
  permissions,
  systemRoles,
  rolePermissions,
  userRoles,
  userSessions,
  sessionEvents,
  apiUsageLogs,
  featureUsage,
  pageViews,
  platformAnalyticsRollup,
  companyUsageRollup,
  featureFlags,
  featureFlagControls,
  featureFlagAudit,
  companySettings,
  coachingCompanies,
  users,
  auditLogs,
} from "@shared/schema";
import { eq, and, desc, sql, gte, lte, count, isNull, or, inArray } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";

export const superAdminRouter = Router();

superAdminRouter.use(requireAuth);
superAdminRouter.use(requireSuperAdmin());

// =====================
// Permissions Management
// =====================

superAdminRouter.get("/permissions", async (req, res) => {
  try {
    const allPermissions = await db.select().from(permissions).orderBy(permissions.category, permissions.code);
    return res.json({ success: true, data: allPermissions });
  } catch (error) {
    console.error("Error fetching permissions:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch permissions" });
  }
});

superAdminRouter.post("/permissions", async (req, res) => {
  try {
    const { code, name, description, category } = req.body;

    if (!code || !name || !category) {
      return res.status(400).json({ success: false, message: "Code, name, and category are required" });
    }

    const [permission] = await db
      .insert(permissions)
      .values({ code, name, description, category })
      .returning();

    await logAudit(req, "permission.created", "permission", permission.id, null, permission);

    return res.status(201).json({ success: true, data: permission });
  } catch (error) {
    console.error("Error creating permission:", error);
    return res.status(500).json({ success: false, message: "Failed to create permission" });
  }
});

superAdminRouter.delete("/permissions/:code", async (req, res) => {
  try {
    const { code } = req.params;

    const existing = await db.select().from(permissions).where(eq(permissions.code, code)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "Permission not found" });
    }

    await db.delete(permissions).where(eq(permissions.code, code));

    await logAudit(req, "permission.deleted", "permission", existing[0].id, existing[0], null);

    return res.json({ success: true, message: "Permission deleted" });
  } catch (error) {
    console.error("Error deleting permission:", error);
    return res.status(500).json({ success: false, message: "Failed to delete permission" });
  }
});

// =====================
// System Roles Management
// =====================

superAdminRouter.get("/roles", async (req, res) => {
  try {
    const allRoles = await db
      .select()
      .from(systemRoles)
      .orderBy(desc(systemRoles.priority), systemRoles.name);

    const rolesWithPermissions = await Promise.all(
      allRoles.map(async (role) => {
        const perms = await db
          .select({ permissionCode: rolePermissions.permissionCode, constraints: rolePermissions.constraints })
          .from(rolePermissions)
          .where(eq(rolePermissions.roleId, role.id));
        return { ...role, permissions: perms };
      })
    );

    return res.json({ success: true, data: rolesWithPermissions });
  } catch (error) {
    console.error("Error fetching roles:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch roles" });
  }
});

superAdminRouter.post("/roles", async (req, res) => {
  try {
    const { name, description, scope, isSystemRole, priority, permissionCodes } = req.body;

    if (!name || !scope) {
      return res.status(400).json({ success: false, message: "Name and scope are required" });
    }

    const [role] = await db
      .insert(systemRoles)
      .values({ name, description, scope, isSystemRole: isSystemRole || false, priority: priority || 0 })
      .returning();

    if (permissionCodes && permissionCodes.length > 0) {
      await db.insert(rolePermissions).values(
        permissionCodes.map((code: string) => ({ roleId: role.id, permissionCode: code }))
      );
    }

    await logAudit(req, "role.created", "role", role.id, null, role);

    return res.status(201).json({ success: true, data: role });
  } catch (error) {
    console.error("Error creating role:", error);
    return res.status(500).json({ success: false, message: "Failed to create role" });
  }
});

superAdminRouter.put("/roles/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, priority, permissionCodes, isActive } = req.body;

    const existing = await db.select().from(systemRoles).where(eq(systemRoles.id, Number(id))).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "Role not found" });
    }

    if (existing[0].isSystemRole && name !== existing[0].name) {
      return res.status(400).json({ success: false, message: "Cannot rename system roles" });
    }

    const [updated] = await db
      .update(systemRoles)
      .set({ name, description, priority, isActive, updatedAt: new Date() })
      .where(eq(systemRoles.id, Number(id)))
      .returning();

    if (permissionCodes !== undefined) {
      await db.delete(rolePermissions).where(eq(rolePermissions.roleId, Number(id)));
      if (permissionCodes.length > 0) {
        await db.insert(rolePermissions).values(
          permissionCodes.map((code: string) => ({ roleId: Number(id), permissionCode: code }))
        );
      }
    }

    await logAudit(req, "role.updated", "role", Number(id), existing[0], updated);

    return res.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating role:", error);
    return res.status(500).json({ success: false, message: "Failed to update role" });
  }
});

superAdminRouter.delete("/roles/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await db.select().from(systemRoles).where(eq(systemRoles.id, Number(id))).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "Role not found" });
    }

    if (existing[0].isSystemRole) {
      return res.status(400).json({ success: false, message: "Cannot delete system roles" });
    }

    await db.delete(systemRoles).where(eq(systemRoles.id, Number(id)));

    await logAudit(req, "role.deleted", "role", Number(id), existing[0], null);

    return res.json({ success: true, message: "Role deleted" });
  } catch (error) {
    console.error("Error deleting role:", error);
    return res.status(500).json({ success: false, message: "Failed to delete role" });
  }
});

// =====================
// User Role Assignments
// =====================

superAdminRouter.get("/user-roles", async (req, res) => {
  try {
    const { userId, companyId } = req.query;

    let query = db
      .select({
        id: userRoles.id,
        userId: userRoles.userId,
        roleId: userRoles.roleId,
        companyId: userRoles.companyId,
        isActive: userRoles.isActive,
        expiresAt: userRoles.expiresAt,
        createdAt: userRoles.createdAt,
        roleName: systemRoles.name,
        roleScope: systemRoles.scope,
        userName: users.displayName,
        userEmail: users.email,
      })
      .from(userRoles)
      .innerJoin(systemRoles, eq(userRoles.roleId, systemRoles.id))
      .innerJoin(users, eq(userRoles.userId, users.id));

    const conditions = [];
    if (userId) conditions.push(eq(userRoles.userId, Number(userId)));
    if (companyId) conditions.push(eq(userRoles.companyId, Number(companyId)));

    const results = conditions.length > 0
      ? await query.where(and(...conditions))
      : await query;

    return res.json({ success: true, data: results });
  } catch (error) {
    console.error("Error fetching user roles:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch user roles" });
  }
});

superAdminRouter.post("/user-roles", async (req, res) => {
  try {
    const { userId, roleId, companyId, expiresAt } = req.body;

    if (!userId || !roleId) {
      return res.status(400).json({ success: false, message: "userId and roleId are required" });
    }

    const [assignment] = await db
      .insert(userRoles)
      .values({
        userId,
        roleId,
        companyId: companyId || null,
        assignedBy: req.user?.id,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      })
      .onConflictDoUpdate({
        target: [userRoles.userId, userRoles.roleId, userRoles.companyId],
        set: { isActive: true, expiresAt: expiresAt ? new Date(expiresAt) : null, updatedAt: new Date() },
      })
      .returning();

    await logAudit(req, "user_role.assigned", "user_role", assignment.id, null, assignment);

    return res.status(201).json({ success: true, data: assignment });
  } catch (error) {
    console.error("Error assigning role:", error);
    return res.status(500).json({ success: false, message: "Failed to assign role" });
  }
});

superAdminRouter.delete("/user-roles/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await db.select().from(userRoles).where(eq(userRoles.id, Number(id))).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "User role assignment not found" });
    }

    await db.delete(userRoles).where(eq(userRoles.id, Number(id)));

    await logAudit(req, "user_role.removed", "user_role", Number(id), existing[0], null);

    return res.json({ success: true, message: "Role assignment removed" });
  } catch (error) {
    console.error("Error removing role:", error);
    return res.status(500).json({ success: false, message: "Failed to remove role" });
  }
});

// =====================
// Session Management
// =====================

superAdminRouter.get("/sessions", async (req, res) => {
  try {
    const { userId, companyId, isActive } = req.query;
    const limit = Number(req.query.limit) || 100;
    const offset = Number(req.query.offset) || 0;

    let conditions = [];
    if (userId) conditions.push(eq(userSessions.userId, Number(userId)));
    if (companyId) conditions.push(eq(userSessions.companyId, Number(companyId)));
    if (isActive !== undefined) conditions.push(eq(userSessions.isActive, isActive === "true"));

    const sessions = await db
      .select({
        id: userSessions.id,
        userId: userSessions.userId,
        companyId: userSessions.companyId,
        ipAddress: userSessions.ipAddress,
        deviceType: userSessions.deviceType,
        browser: userSessions.browser,
        os: userSessions.os,
        location: userSessions.location,
        isActive: userSessions.isActive,
        lastSeenAt: userSessions.lastSeenAt,
        createdAt: userSessions.createdAt,
        revokedAt: userSessions.revokedAt,
        userName: users.displayName,
        userEmail: users.email,
      })
      .from(userSessions)
      .innerJoin(users, eq(userSessions.userId, users.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(userSessions.lastSeenAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: count() })
      .from(userSessions)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return res.json({ success: true, data: sessions, total });
  } catch (error) {
    console.error("Error fetching sessions:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch sessions" });
  }
});

superAdminRouter.post("/sessions/:id/revoke", async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const session = await db.select().from(userSessions).where(eq(userSessions.id, Number(id))).limit(1);
    if (session.length === 0) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    await db
      .update(userSessions)
      .set({
        isActive: false,
        revokedAt: new Date(),
        revokedBy: req.user?.id,
        revokeReason: reason || "Revoked by admin",
      })
      .where(eq(userSessions.id, Number(id)));

    await db.insert(sessionEvents).values({
      sessionId: Number(id),
      userId: session[0].userId,
      eventType: "force_logout",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
      metadata: { reason, performedBy: req.user?.id },
    });

    await logAudit(req, "session.revoked", "session", Number(id), { isActive: true }, { isActive: false, revokedAt: new Date() });

    return res.json({ success: true, message: "Session revoked" });
  } catch (error) {
    console.error("Error revoking session:", error);
    return res.status(500).json({ success: false, message: "Failed to revoke session" });
  }
});

superAdminRouter.post("/sessions/revoke-user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    const activeSessions = await db
      .select()
      .from(userSessions)
      .where(and(eq(userSessions.userId, Number(userId)), eq(userSessions.isActive, true)));

    await db
      .update(userSessions)
      .set({
        isActive: false,
        revokedAt: new Date(),
        revokedBy: req.user?.id,
        revokeReason: reason || "All sessions revoked by admin",
      })
      .where(and(eq(userSessions.userId, Number(userId)), eq(userSessions.isActive, true)));

    for (const session of activeSessions) {
      await db.insert(sessionEvents).values({
        sessionId: session.id,
        userId: Number(userId),
        eventType: "force_logout",
        metadata: { reason, performedBy: req.user?.id },
      });
    }

    await logAudit(req, "sessions.revoked_all", "user", Number(userId), { activeSessionCount: activeSessions.length }, { activeSessionCount: 0 });

    return res.json({ success: true, message: `Revoked ${activeSessions.length} sessions` });
  } catch (error) {
    console.error("Error revoking user sessions:", error);
    return res.status(500).json({ success: false, message: "Failed to revoke sessions" });
  }
});

// =====================
// Feature Flags Management
// =====================

superAdminRouter.get("/feature-flags", async (req, res) => {
  try {
    const flags = await db.select().from(featureFlags).orderBy(featureFlags.name);

    const flagsWithControls = await Promise.all(
      flags.map(async (flag) => {
        const controls = await db
          .select()
          .from(featureFlagControls)
          .where(eq(featureFlagControls.featureFlagId, flag.id));
        return { ...flag, controls };
      })
    );

    return res.json({ success: true, data: flagsWithControls });
  } catch (error) {
    console.error("Error fetching feature flags:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch feature flags" });
  }
});

superAdminRouter.put("/feature-flags/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { isEnabled, description } = req.body;

    const existing = await db.select().from(featureFlags).where(eq(featureFlags.id, Number(id))).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "Feature flag not found" });
    }

    const [updated] = await db
      .update(featureFlags)
      .set({ isEnabled, description })
      .where(eq(featureFlags.id, Number(id)))
      .returning();

    await db.insert(featureFlagAudit).values({
      featureFlagId: Number(id),
      actorUserId: req.user!.id,
      scopeType: "global",
      changeType: isEnabled !== existing[0].isEnabled ? (isEnabled ? "enabled" : "disabled") : "modified",
      previousValue: { isEnabled: existing[0].isEnabled, description: existing[0].description },
      newValue: { isEnabled, description },
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    return res.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating feature flag:", error);
    return res.status(500).json({ success: false, message: "Failed to update feature flag" });
  }
});

superAdminRouter.post("/feature-flags/:id/company-override", async (req, res) => {
  try {
    const { id } = req.params;
    const { companyId, isEnabled, reason } = req.body;

    if (!companyId) {
      return res.status(400).json({ success: false, message: "companyId is required" });
    }

    const [control] = await db
      .insert(featureFlagControls)
      .values({
        featureFlagId: Number(id),
        companyId,
        isEnabled,
      })
      .onConflictDoUpdate({
        target: [featureFlagControls.featureFlagId, featureFlagControls.companyId],
        set: { isEnabled, updatedAt: new Date() },
      })
      .returning();

    await db.insert(featureFlagAudit).values({
      featureFlagId: Number(id),
      actorUserId: req.user!.id,
      scopeType: "company",
      targetId: companyId,
      changeType: isEnabled ? "enabled" : "disabled",
      newValue: { isEnabled, companyId },
      reason,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    return res.json({ success: true, data: control });
  } catch (error) {
    console.error("Error setting company override:", error);
    return res.status(500).json({ success: false, message: "Failed to set company override" });
  }
});

superAdminRouter.get("/feature-flags/:id/audit", async (req, res) => {
  try {
    const { id } = req.params;
    const limit = Number(req.query.limit) || 50;

    const audit = await db
      .select({
        id: featureFlagAudit.id,
        scopeType: featureFlagAudit.scopeType,
        targetId: featureFlagAudit.targetId,
        changeType: featureFlagAudit.changeType,
        previousValue: featureFlagAudit.previousValue,
        newValue: featureFlagAudit.newValue,
        reason: featureFlagAudit.reason,
        createdAt: featureFlagAudit.createdAt,
        actorName: users.displayName,
        actorEmail: users.email,
      })
      .from(featureFlagAudit)
      .innerJoin(users, eq(featureFlagAudit.actorUserId, users.id))
      .where(eq(featureFlagAudit.featureFlagId, Number(id)))
      .orderBy(desc(featureFlagAudit.createdAt))
      .limit(limit);

    return res.json({ success: true, data: audit });
  } catch (error) {
    console.error("Error fetching feature flag audit:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch audit" });
  }
});

// =====================
// Companies Management
// =====================

superAdminRouter.get("/companies", async (req, res) => {
  try {
    const companies = await db
      .select({
        id: coachingCompanies.id,
        companyName: coachingCompanies.companyName,
        email: coachingCompanies.email,
        createdAt: coachingCompanies.createdAt,
        isActive: coachingCompanies.isActive,
      })
      .from(coachingCompanies)
      .orderBy(desc(coachingCompanies.createdAt));

    const companiesWithSettings = await Promise.all(
      companies.map(async (company) => {
        const settings = await db
          .select()
          .from(companySettings)
          .where(eq(companySettings.companyId, company.id))
          .limit(1);
        return { ...company, settings: settings[0] || null };
      })
    );

    return res.json({ success: true, data: companiesWithSettings });
  } catch (error) {
    console.error("Error fetching companies:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch companies" });
  }
});

superAdminRouter.put("/companies/:id/settings", async (req, res) => {
  try {
    const { id } = req.params;
    const { billingPlan, billingStatus, seatLimit, storageLimit, featureOverrides, security, trialEndsAt } = req.body;

    const existing = await db.select().from(companySettings).where(eq(companySettings.companyId, Number(id))).limit(1);

    if (existing.length === 0) {
      const [created] = await db
        .insert(companySettings)
        .values({
          companyId: Number(id),
          billingPlan,
          billingStatus,
          seatLimit,
          storageLimit,
          featureOverrides,
          security,
          trialEndsAt: trialEndsAt ? new Date(trialEndsAt) : null,
        })
        .returning();

      await logAudit(req, "company_settings.created", "company_settings", created.id, null, created);
      return res.json({ success: true, data: created });
    }

    const [updated] = await db
      .update(companySettings)
      .set({
        billingPlan,
        billingStatus,
        seatLimit,
        storageLimit,
        featureOverrides,
        security,
        trialEndsAt: trialEndsAt ? new Date(trialEndsAt) : null,
        updatedAt: new Date(),
      })
      .where(eq(companySettings.companyId, Number(id)))
      .returning();

    await logAudit(req, "company_settings.updated", "company_settings", updated.id, existing[0], updated);

    return res.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating company settings:", error);
    return res.status(500).json({ success: false, message: "Failed to update company settings" });
  }
});

// =====================
// Platform Analytics
// =====================

superAdminRouter.get("/analytics/overview", async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [totalUsers] = await db.select({ count: count() }).from(users);
    const [totalCompanies] = await db.select({ count: count() }).from(coachingCompanies);
    const [activeSessions] = await db
      .select({ count: count() })
      .from(userSessions)
      .where(eq(userSessions.isActive, true));
    
    const [recentLogins] = await db
      .select({ count: count() })
      .from(sessionEvents)
      .where(and(eq(sessionEvents.eventType, "login"), gte(sessionEvents.createdAt, sevenDaysAgo)));

    const [apiCallsLast7Days] = await db
      .select({ count: count() })
      .from(apiUsageLogs)
      .where(gte(apiUsageLogs.createdAt, sevenDaysAgo));

    const [pageViewsLast7Days] = await db
      .select({ count: count() })
      .from(pageViews)
      .where(gte(pageViews.createdAt, sevenDaysAgo));

    const topFeatures = await db
      .select({
        featureKey: featureUsage.featureKey,
        totalUsage: sql<number>`SUM(${featureUsage.usageCount})::int`,
      })
      .from(featureUsage)
      .where(gte(featureUsage.lastUsedAt, thirtyDaysAgo))
      .groupBy(featureUsage.featureKey)
      .orderBy(desc(sql`SUM(${featureUsage.usageCount})`))
      .limit(10);

    const usersByType = await db
      .select({
        userType: users.userType,
        count: count(),
      })
      .from(users)
      .groupBy(users.userType);

    return res.json({
      success: true,
      data: {
        totalUsers: totalUsers.count,
        totalCompanies: totalCompanies.count,
        activeSessions: activeSessions.count,
        recentLogins: recentLogins.count,
        apiCallsLast7Days: apiCallsLast7Days.count,
        pageViewsLast7Days: pageViewsLast7Days.count,
        topFeatures,
        usersByType,
      },
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch analytics" });
  }
});

superAdminRouter.get("/analytics/api-usage", async (req, res) => {
  try {
    const days = Number(req.query.days) || 7;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const usageByRoute = await db
      .select({
        route: apiUsageLogs.route,
        method: apiUsageLogs.method,
        count: count(),
        avgLatency: sql<number>`AVG(${apiUsageLogs.latencyMs})::int`,
        errorCount: sql<number>`SUM(CASE WHEN ${apiUsageLogs.statusCode} >= 400 THEN 1 ELSE 0 END)::int`,
      })
      .from(apiUsageLogs)
      .where(gte(apiUsageLogs.createdAt, startDate))
      .groupBy(apiUsageLogs.route, apiUsageLogs.method)
      .orderBy(desc(count()))
      .limit(50);

    const usageByDay = await db
      .select({
        date: sql<string>`DATE(${apiUsageLogs.createdAt})`,
        count: count(),
        avgLatency: sql<number>`AVG(${apiUsageLogs.latencyMs})::int`,
        errorCount: sql<number>`SUM(CASE WHEN ${apiUsageLogs.statusCode} >= 400 THEN 1 ELSE 0 END)::int`,
      })
      .from(apiUsageLogs)
      .where(gte(apiUsageLogs.createdAt, startDate))
      .groupBy(sql`DATE(${apiUsageLogs.createdAt})`)
      .orderBy(sql`DATE(${apiUsageLogs.createdAt})`);

    return res.json({ success: true, data: { byRoute: usageByRoute, byDay: usageByDay } });
  } catch (error) {
    console.error("Error fetching API usage:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch API usage" });
  }
});

superAdminRouter.get("/analytics/company/:companyId", async (req, res) => {
  try {
    const { companyId } = req.params;
    const days = Number(req.query.days) || 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rollups = await db
      .select()
      .from(companyUsageRollup)
      .where(
        and(
          eq(companyUsageRollup.companyId, Number(companyId)),
          gte(companyUsageRollup.periodStart, startDate)
        )
      )
      .orderBy(desc(companyUsageRollup.periodStart));

    return res.json({ success: true, data: rollups });
  } catch (error) {
    console.error("Error fetching company analytics:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch company analytics" });
  }
});

// =====================
// Audit Logs
// =====================

superAdminRouter.get("/audit-logs", async (req, res) => {
  try {
    const { action, entityType, userId, companyId, severity } = req.query;
    const limit = Number(req.query.limit) || 100;
    const offset = Number(req.query.offset) || 0;

    const conditions = [];
    if (action) conditions.push(eq(auditLogs.action, action as string));
    if (entityType) conditions.push(eq(auditLogs.entityType, entityType as string));
    if (userId) conditions.push(eq(auditLogs.actorUserId, Number(userId)));
    if (companyId) conditions.push(eq(auditLogs.companyId, Number(companyId)));
    if (severity) conditions.push(eq(auditLogs.severity, severity as string));

    const logs = await db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        previousState: auditLogs.previousState,
        newState: auditLogs.newState,
        diff: auditLogs.diff,
        ipAddress: auditLogs.ipAddress,
        severity: auditLogs.severity,
        createdAt: auditLogs.createdAt,
        actorName: users.displayName,
        actorEmail: users.email,
      })
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.actorUserId, users.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: count() })
      .from(auditLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return res.json({ success: true, data: logs, total });
  } catch (error) {
    console.error("Error fetching audit logs:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch audit logs" });
  }
});

// Helper function to log audit entries
async function logAudit(
  req: Request,
  action: string,
  entityType: string,
  entityId: number | null,
  previousState: any,
  newState: any,
  severity: "info" | "warning" | "critical" = "info"
) {
  try {
    await db.insert(auditLogs).values({
      actorUserId: req.user!.id,
      companyId: req.companyScope || null,
      action,
      entityType,
      entityId,
      previousState,
      newState,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
      severity,
    });
  } catch (error) {
    console.error("Error logging audit:", error);
  }
}

interface Request {
  user?: { id: number };
  companyScope?: number | null;
  ip?: string;
  headers: { [key: string]: string | string[] | undefined };
}
