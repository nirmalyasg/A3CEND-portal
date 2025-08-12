import { Request, Response, NextFunction } from "express";
import { storage } from "../storage";

// Extend Express Request type to include user property
declare global {
  namespace Express {
    interface User {
      id: number;
      username: string;
      email: string;
      isAdmin: boolean;
      userType?: string;
      coachingCompanyId?: number;
      [key: string]: any;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  console.log("[Auth] Checking authentication for path:", req.path);

  // Check if authenticated
  if (!req.isAuthenticated()) {
    console.log(
      "[Auth] Authentication failed - isAuthenticated() returned false",
    );
    return res.status(401).json({
      success: false,
      message: "Authentication required - not authenticated",
    });
  }

  // Check if user object exists
  if (!req.user) {
    console.log("[Auth] Authentication failed - no user object available");
    return res.status(401).json({
      success: false,
      message: "Authentication required - no user",
    });
  }

  console.log(
    `[Auth] User authenticated successfully: ${req.user.id} (${req.user.username})`,
  );
  next();
}
export function requireCurrentUser(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  console.log("[Auth] Checking authentication for path:", req.path);

  // Check if authenticated
  if (!req.isAuthenticated()) {
    console.log(
      "[Auth] Authentication failed - isAuthenticated() returned false",
    );
    return res.status(401).json({
      success: false,
      message: "Authentication required - not authenticated",
    });
  }

  // Check if user object exists
  if (!req.user) {
    console.log("[Auth] Authentication failed - no user object available");
    return res.status(401).json({
      success: false,
      message: "Authentication required - no user",
    });
  }
  let paramsUserId = req.params?.id || req.params?.userId ;
  if (paramsUserId) {
    paramsUserId = parseInt(paramsUserId);
    if (req?.user?.id !== paramsUserId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }
  }

  console.log(
    `[Auth] User authenticated successfully: ${req.user.id} (${req.user.username})`,
  );
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated() || !req.user || !req.user.isAdmin) {
    return res.status(403).json({
      success: false,
      message: "Admin privileges required",
    });
  }
  next();
}

export async function requireCoach(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Check if user is admin (admins can access all)
    if (req.user.isAdmin) {
      return next();
    }

    // Check if user has coach userType
    if (req.user.userType === "coach") {
      return next();
    }

    // Fallback check - see if there's a coach record with this userId
    const coach = await storage.getCoachByUserId(req.user.id);
    if (coach) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "Access denied. Coach permissions required.",
    });
  } catch (error) {
    console.error("[Auth] Error in requireCoach middleware:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while verifying coach access",
    });
  }
}
export async function requireCoachOrLearner(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Check if user is admin (admins can access all)
    if (req.user.isAdmin) {
      return next();
    }

    // Check if user has coach userType
    if (req.user.userType === "coach") {
      return next();
    }
    // Check if user has learner userType
    if (req.user.userType === "learner") {
      return next();
    }

    // Fallback check - see if there's a coach record with this userId
    const coach = await storage.getCoachByUserId(req.user.id);
    if (coach) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "Access denied. Coach permissions required.",
    });
  } catch (error) {
    console.error("[Auth] Error in requireCoach middleware:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while verifying coach access",
    });
  }
}

export async function requireCoachingCompany(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    console.log(`[Auth] Checking coaching company access for path: ${req.path}`);
    console.log(`[Auth] Session authenticated: ${req.isAuthenticated()}`);
    console.log(`[Auth] User object exists: ${!!req.user}`);
    console.log(`[Auth] User ID: ${req.user?.id || 'N/A'}`);
    console.log(`[Auth] User type: ${req.user?.userType || 'N/A'}`);

    if (!req.isAuthenticated() || !req.user) {
      console.log("[Auth] Authentication failed - session invalid or user missing");
      return res.status(401).json({
        success: false,
        message: "Authentication required",
        debug: { 
          isAuthenticated: req.isAuthenticated(), 
          hasUser: !!req.user,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Check if user is admin (admins can access all)
    if (req.user.isAdmin) {
      console.log("[Auth] Admin access granted");
      return next();
    }

    // Check if user has coaching_company userType
    if (req.user.userType === "coaching_company") {
      console.log("[Auth] Coaching company access granted via userType");
      return next();
    }

    // Fallback check - see if there's a coaching company record with this userId
    const company = await storage.getCoachingCompanyByUserId(req.user.id);
    if (company) {
      console.log(`[Auth] Coaching company access granted via company record: ${company.companyName}`);
      return next();
    }

    console.log("[Auth] Access denied - user is not associated with any coaching company");
    return res.status(403).json({
      success: false,
      message: "Access denied. Coaching company permissions required.",
      debug: { 
        userId: req.user.id,
        userType: req.user.userType,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("[Auth] Error in requireCoachingCompany middleware:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while verifying coaching company access",
      debug: { error: error instanceof Error ? error.message : 'Unknown error' }
    });
  }
}

export async function requireCoachOrCoachingCompany(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Check if user is admin (admins can access all)
    if (req.user.isAdmin) {
      return next();
    }

    // Check if user has coach userType
    if (req.user.userType === "coach") {
      return next();
    }

    // Check if user has coaching_company userType
    if (req.user.userType === "coaching_company") {
      return next();
    }

    // Fallback check - see if there's a coach record with this userId
    const coach = await storage.getCoachByUserId(req.user.id);
    if (coach) {
      return next();
    }

    // Fallback check - see if there's a coaching company record with this userId
    const company = await storage.getCoachingCompanyByUserId(req.user.id);
    if (company) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "Access denied. Coach or coaching company permissions required.",
    });
  } catch (error) {
    console.error("[Auth] Error in requireCoachOrCoachingCompany middleware:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while verifying access",
    });
  }
}

export async function requireCoachingCompanyAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Check if user is admin (admins can access all)
    if (req.user.isAdmin) {
      // For admins, we still need to set a coaching company ID
      // You could modify this logic based on your admin needs
      return next();
    }

    // Check if user has coaching_company userType
    if (req.user.userType === "coaching_company") {
      // Get the coaching company record to set the ID
      const company = await storage.getCoachingCompanyByUserId(req.user.id);
      if (company) {
        req.user.coachingCompanyId = company.id;
        return next();
      }
    }

    // Fallback check - see if there's a coaching company record with this userId
    const company = await storage.getCoachingCompanyByUserId(req.user.id);
    if (company) {
      req.user.coachingCompanyId = company.id;
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "Access denied. Coaching company permissions required.",
    });
  } catch (error) {
    console.error("[Auth] Error in requireCoachingCompanyAuth middleware:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while verifying coaching company access",
    });
  }
}
