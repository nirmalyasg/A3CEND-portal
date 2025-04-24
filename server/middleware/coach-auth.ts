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
    return res.status(401).json({ 
      success: false,
      message: "Authentication required" 
    });
  }

  // Check if req.user exists
  if (!req.user) {
    console.log("[Admin Auth] req.user is missing or undefined");
    console.log("[Admin Auth] Session data:", req.session);
    return res.status(401).json({ 
      success: false,
      message: "User data missing from session" 
    });
  }

  const user = req.user as { id: number; userType?: string; isAdmin?: boolean };
  
  // Log full user object for debugging
  console.log(`[Admin Auth] User data for admin check:`, JSON.stringify(user));
  
  // Check if user is an admin - note that isAdmin might be string 'true' in some older sessions
  if (user.isAdmin === true || String(user.isAdmin) === 'true' || user.userType === 'admin') {
    console.log(`[Admin Auth] Admin user ${user.id} accessing protected route: ${req.path}`);
    return next();
  }
  
  // Extra check to verify database status
  try {
    // Directly check database for admin status in case req.user is stale
    const dbUser = await storage.getUser(user.id);
    console.log(`[Admin Auth] Database user data:`, JSON.stringify(dbUser));
    
    if (dbUser && (dbUser.isAdmin === true || String(dbUser.isAdmin) === 'true' || dbUser.userType === 'admin')) {
      console.log(`[Admin Auth] User ${user.id} confirmed as admin from database`);
      // Update session data
      req.user.isAdmin = true;
      return next();
    }
  } catch (error) {
    console.error(`[Admin Auth] Error verifying admin status:`, error);
  }
  
  console.log(`[Admin Auth] User ${user.id} denied access to admin route: ${req.path}`);
  return res.status(403).json({ 
    success: false,
    message: "You do not have permission to access this resource",
    details: "Admin privileges required"
  });
}