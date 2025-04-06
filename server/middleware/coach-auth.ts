import { Request, Response, NextFunction } from "express";
import { storage } from "../storage";

/**
 * Middleware to check if a user is authenticated and is a coach
 * This protects coach-specific routes
 */
export async function requireCoach(req: Request, res: Response, next: NextFunction) {
  // First check if user is authenticated
  if (!req.isAuthenticated()) {
    console.log("[Coach Auth] User not authenticated");
    return res.status(401).json({ message: "Authentication required" });
  }

  const user = req.user as { id: number; userType?: string; isAdmin?: boolean };
  
  // Check if user is an admin (admins have access to coach routes)
  if (user.isAdmin) {
    console.log(`[Coach Auth] Admin user ${user.id} accessing coach route`);
    return next();
  }
  
  // Check if user has 'coach' userType
  if (user.userType === 'coach') {
    console.log(`[Coach Auth] Coach user ${user.id} accessing coach route`);
    return next();
  }
  
  // As a fallback, check if there's a coach record with the user's ID
  try {
    const coach = await storage.getCoachByUserId(user.id);
    if (coach) {
      console.log(`[Coach Auth] Found coach record for user ${user.id}`);
      return next();
    }
  } catch (error) {
    console.error(`[Coach Auth] Error checking coach status: ${error}`);
  }
  
  console.log(`[Coach Auth] User ${user.id} denied access to coach route`);
  return res.status(403).json({ message: "You do not have permission to access this resource" });
}

/**
 * Alternate name for requireCoach middleware to match naming in routes
 */
export const authenticateCoach = requireCoach;

/**
 * Middleware to check if a user is authenticated and is an admin
 * This protects admin-only routes
 */
export async function authenticateAdmin(req: Request, res: Response, next: NextFunction) {
  // First check if user is authenticated
  if (!req.isAuthenticated()) {
    console.log("[Admin Auth] User not authenticated");
    return res.status(401).json({ message: "Authentication required" });
  }

  const user = req.user as { id: number; userType?: string; isAdmin?: boolean };
  
  // Check if user is an admin
  if (user.isAdmin) {
    console.log(`[Admin Auth] Admin user ${user.id} accessing protected route`);
    return next();
  }
  
  console.log(`[Admin Auth] User ${user.id} denied access to admin route`);
  return res.status(403).json({ message: "You do not have permission to access this resource" });
}