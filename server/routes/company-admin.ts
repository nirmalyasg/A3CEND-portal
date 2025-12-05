import { Router } from "express";
import { db } from "../db";
import { requireAuth } from "../middleware/auth";
import { requireCompanyAdmin, injectCompanyScope } from "../middleware/rbac";
import {
  companyAdmins,
  companySettings,
  companyInvitations,
  userSessions,
  sessionEvents,
  apiUsageLogs,
  featureUsage,
  pageViews,
  companyUsageRollup,
  featureFlags,
  featureFlagControls,
  coachingCompanies,
  users,
  auditLogs,
  userRoles,
  systemRoles,
} from "@shared/schema";
import { eq, and, desc, sql, gte, count, inArray } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";

export const companyAdminRouter = Router();

companyAdminRouter.use(requireAuth);
companyAdminRouter.use(injectCompanyScope());

// =====================
// Company Profile
// =====================

companyAdminRouter.get("/profile", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const [company] = await db
      .select()
      .from(coachingCompanies)
      .where(eq(coachingCompanies.id, companyId));

    if (!company) {
      return res.status(404).json({ success: false, message: "Company not found" });
    }

    const [settings] = await db
      .select()
      .from(companySettings)
      .where(eq(companySettings.companyId, companyId));

    return res.json({ success: true, data: { company, settings } });
  } catch (error) {
    console.error("Error fetching company profile:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch company profile" });
  }
});

companyAdminRouter.put("/profile", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const { companyName, email, phone, website, description } = req.body;

    const [updated] = await db
      .update(coachingCompanies)
      .set({ companyName, email, updatedAt: new Date() })
      .where(eq(coachingCompanies.id, companyId))
      .returning();

    await logCompanyAudit(req, "company.updated", "company", companyId);

    return res.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating company profile:", error);
    return res.status(500).json({ success: false, message: "Failed to update company profile" });
  }
});

// =====================
// Company Settings
// =====================

companyAdminRouter.get("/settings", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    let [settings] = await db
      .select()
      .from(companySettings)
      .where(eq(companySettings.companyId, companyId));

    if (!settings) {
      [settings] = await db
        .insert(companySettings)
        .values({ companyId })
        .returning();
    }

    return res.json({ success: true, data: settings });
  } catch (error) {
    console.error("Error fetching company settings:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch company settings" });
  }
});

companyAdminRouter.put("/settings", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const { timezone, locale, dateFormat, branding, notifications } = req.body;

    const [existing] = await db
      .select()
      .from(companySettings)
      .where(eq(companySettings.companyId, companyId));

    let settings;
    if (!existing) {
      [settings] = await db
        .insert(companySettings)
        .values({ companyId, timezone, locale, dateFormat, branding, notifications })
        .returning();
    } else {
      [settings] = await db
        .update(companySettings)
        .set({ timezone, locale, dateFormat, branding, notifications, updatedAt: new Date() })
        .where(eq(companySettings.companyId, companyId))
        .returning();
    }

    await logCompanyAudit(req, "company_settings.updated", "company_settings", settings.id);

    return res.json({ success: true, data: settings });
  } catch (error) {
    console.error("Error updating company settings:", error);
    return res.status(500).json({ success: false, message: "Failed to update company settings" });
  }
});

// =====================
// Members Management
// =====================

companyAdminRouter.get("/members", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const admins = await db
      .select({
        id: companyAdmins.id,
        userId: companyAdmins.userId,
        isOwner: companyAdmins.isOwner,
        adminLevel: companyAdmins.adminLevel,
        createdAt: companyAdmins.createdAt,
        userName: users.displayName,
        userEmail: users.email,
        profileImage: users.profileImage,
      })
      .from(companyAdmins)
      .innerJoin(users, eq(companyAdmins.userId, users.id))
      .where(eq(companyAdmins.companyId, companyId));

    const roleAssignments = await db
      .select({
        id: userRoles.id,
        userId: userRoles.userId,
        roleId: userRoles.roleId,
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
      .innerJoin(users, eq(userRoles.userId, users.id))
      .where(eq(userRoles.companyId, companyId));

    return res.json({ success: true, data: { admins, roleAssignments } });
  } catch (error) {
    console.error("Error fetching members:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch members" });
  }
});

companyAdminRouter.post("/members/admin", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    if (req.adminLevel !== "owner" && !req.isSuperAdmin) {
      return res.status(403).json({ success: false, message: "Only owners can add admins" });
    }

    const { userId, adminLevel } = req.body;

    if (!userId || !adminLevel) {
      return res.status(400).json({ success: false, message: "userId and adminLevel are required" });
    }

    const [admin] = await db
      .insert(companyAdmins)
      .values({ companyId, userId, adminLevel, isOwner: adminLevel === "owner" })
      .onConflictDoUpdate({
        target: [companyAdmins.companyId, companyAdmins.userId],
        set: { adminLevel, isOwner: adminLevel === "owner", updatedAt: new Date() },
      })
      .returning();

    await logCompanyAudit(req, "member.admin_added", "company_admin", admin.id);

    return res.status(201).json({ success: true, data: admin });
  } catch (error) {
    console.error("Error adding admin:", error);
    return res.status(500).json({ success: false, message: "Failed to add admin" });
  }
});

companyAdminRouter.delete("/members/admin/:userId", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    if (req.adminLevel !== "owner" && !req.isSuperAdmin) {
      return res.status(403).json({ success: false, message: "Only owners can remove admins" });
    }

    const { userId } = req.params;

    if (Number(userId) === req.user?.id) {
      return res.status(400).json({ success: false, message: "Cannot remove yourself" });
    }

    await db
      .delete(companyAdmins)
      .where(
        and(
          eq(companyAdmins.companyId, companyId),
          eq(companyAdmins.userId, Number(userId))
        )
      );

    await logCompanyAudit(req, "member.admin_removed", "company_admin", Number(userId));

    return res.json({ success: true, message: "Admin removed" });
  } catch (error) {
    console.error("Error removing admin:", error);
    return res.status(500).json({ success: false, message: "Failed to remove admin" });
  }
});

// =====================
// Invitations
// =====================

companyAdminRouter.get("/invitations", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const invitations = await db
      .select({
        id: companyInvitations.id,
        email: companyInvitations.email,
        status: companyInvitations.status,
        expiresAt: companyInvitations.expiresAt,
        createdAt: companyInvitations.createdAt,
        acceptedAt: companyInvitations.acceptedAt,
        metadata: companyInvitations.metadata,
        inviterName: users.displayName,
        roleName: systemRoles.name,
      })
      .from(companyInvitations)
      .innerJoin(users, eq(companyInvitations.invitedBy, users.id))
      .leftJoin(systemRoles, eq(companyInvitations.roleId, systemRoles.id))
      .where(eq(companyInvitations.companyId, companyId))
      .orderBy(desc(companyInvitations.createdAt));

    return res.json({ success: true, data: invitations });
  } catch (error) {
    console.error("Error fetching invitations:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch invitations" });
  }
});

companyAdminRouter.post("/invitations", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const { email, roleId, message, department, title } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const [invitation] = await db
      .insert(companyInvitations)
      .values({
        companyId,
        email,
        roleId,
        invitedBy: req.user!.id,
        token,
        expiresAt,
        metadata: { message, department, title },
      })
      .returning();

    await logCompanyAudit(req, "invitation.sent", "company_invitation", invitation.id);

    return res.status(201).json({ success: true, data: invitation });
  } catch (error) {
    console.error("Error creating invitation:", error);
    return res.status(500).json({ success: false, message: "Failed to create invitation" });
  }
});

companyAdminRouter.delete("/invitations/:id", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const { id } = req.params;

    await db
      .update(companyInvitations)
      .set({ status: "revoked" })
      .where(
        and(
          eq(companyInvitations.id, Number(id)),
          eq(companyInvitations.companyId, companyId)
        )
      );

    await logCompanyAudit(req, "invitation.revoked", "company_invitation", Number(id));

    return res.json({ success: true, message: "Invitation revoked" });
  } catch (error) {
    console.error("Error revoking invitation:", error);
    return res.status(500).json({ success: false, message: "Failed to revoke invitation" });
  }
});

// =====================
// Sessions Management
// =====================

companyAdminRouter.get("/sessions", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const { isActive } = req.query;
    const limit = Number(req.query.limit) || 50;
    const offset = Number(req.query.offset) || 0;

    const conditions = [eq(userSessions.companyId, companyId)];
    if (isActive !== undefined) {
      conditions.push(eq(userSessions.isActive, isActive === "true"));
    }

    const sessions = await db
      .select({
        id: userSessions.id,
        userId: userSessions.userId,
        ipAddress: userSessions.ipAddress,
        deviceType: userSessions.deviceType,
        browser: userSessions.browser,
        os: userSessions.os,
        location: userSessions.location,
        isActive: userSessions.isActive,
        lastSeenAt: userSessions.lastSeenAt,
        createdAt: userSessions.createdAt,
        userName: users.displayName,
        userEmail: users.email,
      })
      .from(userSessions)
      .innerJoin(users, eq(userSessions.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(userSessions.lastSeenAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: count() })
      .from(userSessions)
      .where(and(...conditions));

    return res.json({ success: true, data: sessions, total });
  } catch (error) {
    console.error("Error fetching sessions:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch sessions" });
  }
});

companyAdminRouter.post("/sessions/:id/revoke", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const { id } = req.params;
    const { reason } = req.body;

    const [session] = await db
      .select()
      .from(userSessions)
      .where(
        and(
          eq(userSessions.id, Number(id)),
          eq(userSessions.companyId, companyId)
        )
      );

    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    await db
      .update(userSessions)
      .set({
        isActive: false,
        revokedAt: new Date(),
        revokedBy: req.user?.id,
        revokeReason: reason || "Revoked by company admin",
      })
      .where(eq(userSessions.id, Number(id)));

    await db.insert(sessionEvents).values({
      sessionId: Number(id),
      userId: session.userId,
      eventType: "force_logout",
      metadata: { reason, performedBy: req.user?.id },
    });

    await logCompanyAudit(req, "session.revoked", "session", Number(id));

    return res.json({ success: true, message: "Session revoked" });
  } catch (error) {
    console.error("Error revoking session:", error);
    return res.status(500).json({ success: false, message: "Failed to revoke session" });
  }
});

// =====================
// Feature Flags (View Only)
// =====================

companyAdminRouter.get("/features", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const flags = await db.select().from(featureFlags);

    const controls = await db
      .select()
      .from(featureFlagControls)
      .where(eq(featureFlagControls.companyId, companyId));

    const effectiveFlags = flags.map((flag) => {
      const control = controls.find((c) => c.featureFlagId === flag.id);
      return {
        ...flag,
        isEnabled: control?.isEnabled ?? flag.isEnabled,
        hasOverride: !!control,
      };
    });

    return res.json({ success: true, data: effectiveFlags });
  } catch (error) {
    console.error("Error fetching features:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch features" });
  }
});

// =====================
// Company Analytics
// =====================

companyAdminRouter.get("/analytics/overview", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [activeSessions] = await db
      .select({ count: count() })
      .from(userSessions)
      .where(
        and(
          eq(userSessions.companyId, companyId),
          eq(userSessions.isActive, true)
        )
      );

    const [recentLogins] = await db
      .select({ count: count() })
      .from(sessionEvents)
      .innerJoin(userSessions, eq(sessionEvents.sessionId, userSessions.id))
      .where(
        and(
          eq(userSessions.companyId, companyId),
          eq(sessionEvents.eventType, "login"),
          gte(sessionEvents.createdAt, sevenDaysAgo)
        )
      );

    const [apiCalls] = await db
      .select({ count: count() })
      .from(apiUsageLogs)
      .where(
        and(
          eq(apiUsageLogs.companyId, companyId),
          gte(apiUsageLogs.createdAt, sevenDaysAgo)
        )
      );

    const [pageViewCount] = await db
      .select({ count: count() })
      .from(pageViews)
      .where(
        and(
          eq(pageViews.companyId, companyId),
          gte(pageViews.createdAt, sevenDaysAgo)
        )
      );

    const topFeatures = await db
      .select({
        featureKey: featureUsage.featureKey,
        totalUsage: sql<number>`SUM(${featureUsage.usageCount})::int`,
      })
      .from(featureUsage)
      .where(
        and(
          eq(featureUsage.companyId, companyId),
          gte(featureUsage.lastUsedAt, thirtyDaysAgo)
        )
      )
      .groupBy(featureUsage.featureKey)
      .orderBy(desc(sql`SUM(${featureUsage.usageCount})`))
      .limit(10);

    const [settings] = await db
      .select()
      .from(companySettings)
      .where(eq(companySettings.companyId, companyId));

    return res.json({
      success: true,
      data: {
        activeSessions: activeSessions.count,
        recentLogins: recentLogins.count,
        apiCallsLast7Days: apiCalls.count,
        pageViewsLast7Days: pageViewCount.count,
        topFeatures,
        usage: {
          currentSeats: settings?.currentSeats || 0,
          seatLimit: settings?.seatLimit || 5,
          storageUsed: settings?.storageUsed || 0,
          storageLimit: settings?.storageLimit || 1000,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch analytics" });
  }
});

companyAdminRouter.get("/analytics/usage", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const days = Number(req.query.days) || 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rollups = await db
      .select()
      .from(companyUsageRollup)
      .where(
        and(
          eq(companyUsageRollup.companyId, companyId),
          gte(companyUsageRollup.periodStart, startDate)
        )
      )
      .orderBy(companyUsageRollup.periodStart);

    const dailyApiUsage = await db
      .select({
        date: sql<string>`DATE(${apiUsageLogs.createdAt})`,
        count: count(),
        avgLatency: sql<number>`AVG(${apiUsageLogs.latencyMs})::int`,
      })
      .from(apiUsageLogs)
      .where(
        and(
          eq(apiUsageLogs.companyId, companyId),
          gte(apiUsageLogs.createdAt, startDate)
        )
      )
      .groupBy(sql`DATE(${apiUsageLogs.createdAt})`)
      .orderBy(sql`DATE(${apiUsageLogs.createdAt})`);

    const dailyPageViews = await db
      .select({
        date: sql<string>`DATE(${pageViews.createdAt})`,
        count: count(),
      })
      .from(pageViews)
      .where(
        and(
          eq(pageViews.companyId, companyId),
          gte(pageViews.createdAt, startDate)
        )
      )
      .groupBy(sql`DATE(${pageViews.createdAt})`)
      .orderBy(sql`DATE(${pageViews.createdAt})`);

    return res.json({
      success: true,
      data: {
        rollups,
        dailyApiUsage,
        dailyPageViews,
      },
    });
  } catch (error) {
    console.error("Error fetching usage analytics:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch usage analytics" });
  }
});

// =====================
// Audit Logs
// =====================

companyAdminRouter.get("/audit-logs", requireCompanyAdmin(), async (req, res) => {
  try {
    const companyId = req.companyScope;
    if (!companyId) {
      return res.status(400).json({ success: false, message: "Company context required" });
    }

    const { action, entityType } = req.query;
    const limit = Number(req.query.limit) || 50;
    const offset = Number(req.query.offset) || 0;

    const conditions = [eq(auditLogs.companyId, companyId)];
    if (action) conditions.push(eq(auditLogs.action, action as string));
    if (entityType) conditions.push(eq(auditLogs.entityType, entityType as string));

    const logs = await db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        severity: auditLogs.severity,
        createdAt: auditLogs.createdAt,
        actorName: users.displayName,
        actorEmail: users.email,
      })
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.actorUserId, users.id))
      .where(and(...conditions))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: count() })
      .from(auditLogs)
      .where(and(...conditions));

    return res.json({ success: true, data: logs, total });
  } catch (error) {
    console.error("Error fetching audit logs:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch audit logs" });
  }
});

// Helper function to log company audit entries
async function logCompanyAudit(
  req: any,
  action: string,
  entityType: string,
  entityId: number | null,
  severity: "info" | "warning" | "critical" = "info"
) {
  try {
    await db.insert(auditLogs).values({
      actorUserId: req.user!.id,
      companyId: req.companyScope,
      action,
      entityType,
      entityId,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
      severity,
    });
  } catch (error) {
    console.error("Error logging audit:", error);
  }
}
