import { Request, Response, NextFunction } from 'express';
import { storage } from '../storage';

// Extend Express Request type to include user property
declare global {
  namespace Express {
    interface User {
      id: number;
      username: string;
      email: string;
      isAdmin: boolean;
      userType?: string;
      [key: string]: any;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated() || !req.user || !req.user.isAdmin) {
    return res.status(403).json({
      success: false,
      message: "Admin privileges required"
    });
  }
  next();
}

export async function requireCoach(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }
    
    // Check if user is admin (admins can access all)
    if (req.user.isAdmin) {
      return next();
    }
    
    // Check if user has coach userType
    if (req.user.userType === 'coach') {
      return next();
    } 
    
    // Fallback check - see if there's a coach record with this userId
    const coach = await storage.getCoachByUserId(req.user.id);
    if (coach) {
      return next();
    }
    
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. Coach permissions required.' 
    });
  } catch (error) {
    console.error('[Auth] Error in requireCoach middleware:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Internal server error while verifying coach access' 
    });
  }
}