import { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { productConnections } from "@shared/schema";
import { eq, and } from "drizzle-orm";

declare global {
  namespace Express {
    interface Request {
      orgId?: number;
      sourceProduct?: string;
    }
  }
}

export async function authenticateApiKey(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const key = req.headers["x-api-key"] as string | undefined;
  if (!key) {
    return res.status(401).json({ error: "API key required" });
  }

  const [connection] = await db
    .select()
    .from(productConnections)
    .where(
      and(
        eq(productConnections.apiKey, key),
        eq(productConnections.isActive, true),
      ),
    );

  if (!connection) {
    return res.status(403).json({ error: "Invalid API key" });
  }

  req.orgId = connection.companyId ?? undefined;
  req.sourceProduct = connection.product;
  next();
}
