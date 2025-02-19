import { Request, Response, NextFunction } from 'express';

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  // For now, allow all requests
  // TODO: Implement proper authentication
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  // For now, allow all requests
  // TODO: Implement proper admin authentication
  next();
}
