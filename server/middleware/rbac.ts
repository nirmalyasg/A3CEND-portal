import { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { 
  permissions, 
  systemRoles, 
  rolePermissions, 
  userRoles, 
  companyAdmins,
  coachingCompanies,
  users 
} from "@shared/schema";
import { eq, and, isNull, or, inArray } from "drizzle-orm";

declare global {
  namespace Express {
    interface Request {
      userPermissions?: string[];
      userRoles?: { roleId: number; roleName: string; scope: string; companyId?: number }[];
      companyScope?: number | null;
      isSuperAdmin?: boolean;
      isCompanyAdmin?: boolean;
      adminLevel?: string;
    }
  }
}

export async function getUserPermissions(userId: number, companyId?: number): Promise<string[]> {
  const permissionCodes: Set<string> = new Set();
  
  const userRoleRecords = await db
    .select({
      roleId: userRoles.roleId,
      companyId: userRoles.companyId,
      roleName: systemRoles.name,
      scope: systemRoles.scope,
    })
    .from(userRoles)
    .innerJoin(systemRoles, eq(userRoles.roleId, systemRoles.id))
    .where(
      and(
        eq(userRoles.userId, userId),
        eq(userRoles.isActive, true),
        or(
          isNull(userRoles.expiresAt),
          // Expiry check would go here with sql`expires_at > NOW()`
        ),
        companyId 
          ? or(isNull(userRoles.companyId), eq(userRoles.companyId, companyId))
          : undefined
      )
    );

  if (userRoleRecords.length === 0) {
    return [];
  }

  const roleIds = userRoleRecords.map(r => r.roleId);
  
  const rolePermissionRecords = await db
    .select({
      permissionCode: rolePermissions.permissionCode,
    })
    .from(rolePermissions)
    .where(inArray(rolePermissions.roleId, roleIds));

  rolePermissionRecords.forEach(rp => {
    permissionCodes.add(rp.permissionCode);
  });

  return Array.from(permissionCodes);
}

export async function checkIsSuperAdmin(userId: number): Promise<boolean> {
  const superAdminRoles = await db
    .select()
    .from(userRoles)
    .innerJoin(systemRoles, eq(userRoles.roleId, systemRoles.id))
    .where(
      and(
        eq(userRoles.userId, userId),
        eq(userRoles.isActive, true),
        eq(systemRoles.scope, "global"),
        eq(systemRoles.name, "super_admin")
      )
    );

  return superAdminRoles.length > 0;
}

export async function checkIsCompanyAdmin(userId: number, companyId: number): Promise<{ isAdmin: boolean; adminLevel?: string }> {
  const companyAdminRecord = await db
    .select()
    .from(companyAdmins)
    .where(
      and(
        eq(companyAdmins.userId, userId),
        eq(companyAdmins.companyId, companyId)
      )
    );

  if (companyAdminRecord.length > 0) {
    return { isAdmin: true, adminLevel: companyAdminRecord[0].adminLevel };
  }

  return { isAdmin: false };
}

export async function resolveCompanyScope(req: Request): Promise<number | null> {
  const user = req.user;
  if (!user) return null;

  if (user.userType === "coaching_company") {
    const company = await db
      .select()
      .from(coachingCompanies)
      .where(eq(coachingCompanies.userId, user.id))
      .limit(1);
    
    return company.length > 0 ? company[0].id : null;
  }

  const companyAdmin = await db
    .select()
    .from(companyAdmins)
    .where(eq(companyAdmins.userId, user.id))
    .limit(1);

  if (companyAdmin.length > 0) {
    return companyAdmin[0].companyId;
  }

  return null;
}

export function requireSuperAdmin() {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const isSuperAdmin = await checkIsSuperAdmin(req.user.id);
    
    if (!isSuperAdmin) {
      if (req.user.userType !== "admin" || !req.user.isAdmin) {
        return res.status(403).json({ success: false, message: "Super admin access required" });
      }
    }

    req.isSuperAdmin = true;
    next();
  };
}

export function requireCompanyAdmin() {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const companyId = await resolveCompanyScope(req);
    
    if (!companyId) {
      return res.status(403).json({ success: false, message: "Company admin access required" });
    }

    const { isAdmin, adminLevel } = await checkIsCompanyAdmin(req.user.id, companyId);
    
    if (!isAdmin && req.user.userType !== "coaching_company") {
      const isSuperAdmin = await checkIsSuperAdmin(req.user.id);
      if (!isSuperAdmin) {
        return res.status(403).json({ success: false, message: "Company admin access required" });
      }
      req.isSuperAdmin = true;
    }

    req.isCompanyAdmin = true;
    req.adminLevel = adminLevel;
    req.companyScope = companyId;
    next();
  };
}

export function requirePermission(...requiredPermissions: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const isSuperAdmin = await checkIsSuperAdmin(req.user.id);
    if (isSuperAdmin || req.user.isAdmin) {
      req.isSuperAdmin = true;
      return next();
    }

    const companyId = await resolveCompanyScope(req);
    const userPerms = await getUserPermissions(req.user.id, companyId || undefined);

    req.userPermissions = userPerms;
    req.companyScope = companyId;

    const hasAllPermissions = requiredPermissions.every(perm => 
      userPerms.includes(perm) || userPerms.includes("*")
    );

    if (!hasAllPermissions) {
      return res.status(403).json({ 
        success: false, 
        message: "Insufficient permissions",
        required: requiredPermissions,
        available: userPerms
      });
    }

    next();
  };
}

export function requireAnyPermission(...requiredPermissions: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const isSuperAdmin = await checkIsSuperAdmin(req.user.id);
    if (isSuperAdmin || req.user.isAdmin) {
      req.isSuperAdmin = true;
      return next();
    }

    const companyId = await resolveCompanyScope(req);
    const userPerms = await getUserPermissions(req.user.id, companyId || undefined);

    req.userPermissions = userPerms;
    req.companyScope = companyId;

    const hasAnyPermission = requiredPermissions.some(perm => 
      userPerms.includes(perm) || userPerms.includes("*")
    );

    if (!hasAnyPermission) {
      return res.status(403).json({ 
        success: false, 
        message: "Insufficient permissions",
        required: requiredPermissions,
        available: userPerms
      });
    }

    next();
  };
}

export function injectCompanyScope() {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.user) {
      req.companyScope = await resolveCompanyScope(req);
    }
    next();
  };
}

export const loadUserRoles = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return next();
  }

  try {
    const companyId = await resolveCompanyScope(req);
    const userPerms = await getUserPermissions(req.user.id, companyId || undefined);
    const isSuperAdmin = await checkIsSuperAdmin(req.user.id);

    const roleRecords = await db
      .select({
        roleId: userRoles.roleId,
        roleName: systemRoles.name,
        scope: systemRoles.scope,
        companyId: userRoles.companyId,
      })
      .from(userRoles)
      .innerJoin(systemRoles, eq(userRoles.roleId, systemRoles.id))
      .where(
        and(
          eq(userRoles.userId, req.user.id),
          eq(userRoles.isActive, true)
        )
      );

    req.userPermissions = userPerms;
    req.userRoles = roleRecords;
    req.companyScope = companyId;
    req.isSuperAdmin = isSuperAdmin;

    if (companyId) {
      const { isAdmin, adminLevel } = await checkIsCompanyAdmin(req.user.id, companyId);
      req.isCompanyAdmin = isAdmin;
      req.adminLevel = adminLevel;
    }

    next();
  } catch (error) {
    console.error("Error loading user roles:", error);
    next();
  }
};
