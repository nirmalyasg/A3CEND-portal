import { Session } from 'express-session';
import { storage } from '../storage';

export interface SessionData extends Session {
  userId?: number;
  username?: string;
  isAdmin?: boolean;
}

/**
 * Creates a new session for a user
 */
export async function createUserSession(
  session: SessionData,
  userId: number,
  username: string,
  isAdmin: boolean = false
): Promise<void> {
  session.userId = userId;
  session.username = username;
  session.isAdmin = isAdmin;
  await session.save();
}

/**
 * Destroys the current session
 */
export async function destroySession(session: SessionData): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    session.destroy((err) => {
      if (err) reject(err);
      resolve();
    });
  });
}

/**
 * Retrieves the current user from session
 */
export async function getCurrentUser(session: SessionData) {
  if (!session.userId) return null;
  return storage.getUser(session.userId);
}

/**
 * Checks if user is authenticated
 */
export function isAuthenticated(session: SessionData): boolean {
  return !!session.userId;
}

/**
 * Checks if user is an admin
 */
export function isAdmin(session: SessionData): boolean {
  return !!session.isAdmin;
}

/**
 * Middleware to require authentication
 */
export function requireAuth(req: any, res: any, next: any) {
  if (!isAuthenticated(req.session)) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
}

/**
 * Middleware to require admin privileges
 */
export function requireAdmin(req: any, res: any, next: any) {
  if (!isAdmin(req.session)) {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
  next();
}
