/**
 * Central URL helper utility
 * This module provides a unified way to determine the application's base URL
 * for emails, links and other external communications.
 */

import { Request } from "express";
import {
  REPLIT_DOMAINS,
  REPLIT_SLUG,
  REPLIT_OWNER,
  IS_REPLIT,
} from "../replit-vars";

/**
 * Get the application's base URL, preferring in order:
 * 1. BASE_URL environment variable (if set)
 * 2. Request headers (x-forwarded-proto and host)
 * 3. Replit workspace URL (workspace.[owner].[slug].repl.co format)
 * 4. Other Replit deployment URL formats
 * 5. Localhost fallback
 */
export function getBaseUrl(req?: Request): string {
  // Log detection attempt
  console.log("[URL Helper] Detecting base URL for application");
  if (process.env.NODE_ENV === "development" && process.env.DEV_URL) { 
    return process.env.DEV_URL!;
  }
  // 1. First check if BASE_URL is explicitly configured in environment variables
  if (process.env.BASE_URL && !process.env.BASE_URL.includes("localhost")) {
    console.log(
      `[URL Helper] Using BASE_URL from environment: ${process.env.BASE_URL}`,
    );
    return process.env.BASE_URL;
  }
  // 2. Try to extract from the request object (most accurate for the current request)
  if (req && req.headers) {
    const protocol = req.headers["x-forwarded-proto"] || req.protocol || "http";
    const host = req.headers["x-forwarded-host"] || req.headers.host;

    if (host) {
      const urlFromRequest = `${protocol}://${host}`;
      console.log(
        `[URL Helper] Detected base URL from request: ${urlFromRequest}`,
      );
      return urlFromRequest;
    }
  }

  // 3. For Replit environments
  if (IS_REPLIT) {
    // 3.1. For Replit deployments, prioritize .replit.app domains over workspace URLs
    if (REPLIT_SLUG && REPLIT_OWNER) {
      // Format for deployed Replit apps
      const deployedAppUrl = `https://${REPLIT_SLUG}.${REPLIT_OWNER}.replit.app`;
      console.log(
        `[URL Helper] Using Replit deployment URL: ${deployedAppUrl}`,
      );
      return deployedAppUrl;
    }

    // 3.2. Check for official Replit deployment URL
    if (process.env.REPLIT_DEPLOYMENT_URL) {
      console.log(
        `[URL Helper] Using REPLIT_DEPLOYMENT_URL: ${process.env.REPLIT_DEPLOYMENT_URL}`,
      );
      return process.env.REPLIT_DEPLOYMENT_URL;
    }

    // 3.3. Use REPLIT_DOMAINS from our helper if available
    if (REPLIT_DOMAINS && REPLIT_DOMAINS.length > 0) {
      const url = `https://${REPLIT_DOMAINS[0]}`;
      console.log(`[URL Helper] Using Replit domain: ${url}`);
      return url;
    }

    // 3.4. Check for REPLIT_APP_DOMAIN which might be set for deployments
    if (process.env.REPLIT_APP_DOMAIN) {
      const url = `https://${process.env.REPLIT_APP_DOMAIN}`;
      console.log(`[URL Helper] Using REPLIT_APP_DOMAIN: ${url}`);
      return url;
    }

    // 3.5. Check for REPLIT_DOMAINS environment variable (comma-separated list)
    if (process.env.REPLIT_DOMAINS) {
      const domains = process.env.REPLIT_DOMAINS.split(",");
      if (domains.length > 0) {
        const url = `https://${domains[0]}`;
        console.log(
          `[URL Helper] Using domain from REPLIT_DOMAINS env var: ${url}`,
        );
        return url;
      }
    }

    // 3.6. Traditional Replit URL with slug and owner (if not already used above)
    if (REPLIT_SLUG && REPLIT_OWNER) {
      // For Replit deployments, this becomes a .replit.app URL
      const url = `https://${REPLIT_SLUG}.${REPLIT_OWNER}.replit.app`;
      console.log(
        `[URL Helper] Constructed Replit URL from slug/owner: ${url}`,
      );
      return url;
    }

    // 3.7. Last attempt to extract from REPLIT_DB_URL if available
    if (process.env.REPLIT_DB_URL) {
      const match = process.env.REPLIT_DB_URL.match(/^https?:\/\/([^\/]+)/);
      if (match) {
        // Replace kv.replit.com with replit.app for the actual URL
        const domain = match[1].replace("kv.replit.com", "replit.app");
        const url = `https://${domain}`;
        console.log(`[URL Helper] Extracted URL from REPLIT_DB_URL: ${url}`);
        return url;
      }
    }
  }

  // 4. For custom/user-defined domains
  if (process.env.CUSTOM_DOMAIN) {
    const protocol = process.env.CUSTOM_DOMAIN.startsWith("http")
      ? ""
      : "https://";
    const url = `${protocol}${process.env.CUSTOM_DOMAIN}`;
    console.log(`[URL Helper] Using CUSTOM_DOMAIN: ${url}`);
    return url;
  }

  // 5. Fallback to localhost with appropriate port
  const port = process.env.PORT || 3000;
  const fallbackUrl = `http://localhost:${port}`;
  console.log(`[URL Helper] Falling back to localhost: ${fallbackUrl}`);
  return fallbackUrl;
}

/**
 * Create a complete application URL by joining the base URL with a path
 */
export function createAppUrl(path: string, req?: Request): string {
  const baseUrl = getBaseUrl(req);
  // Ensure path starts with / and baseUrl doesn't end with /
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const normalizedBaseUrl = baseUrl.endsWith("/")
    ? baseUrl.substring(0, baseUrl.length - 1)
    : baseUrl;

  return `${normalizedBaseUrl}${normalizedPath}`;
}

/**
 * Create a reset password URL
 */
export function createResetPasswordUrl(
  username: string,
  token: string,
  req?: Request,
): string {
  return createAppUrl(
    `/reset-password?username=${encodeURIComponent(username)}&token=${encodeURIComponent(token)}`,
    req,
  );
}

/**
 * Create a login URL
 */
export function createLoginUrl(req?: Request): string {
  return createAppUrl("/auth", req);
}

/**
 * Create a 360 assessment respondent URL
 */
export function createRespondentUrl(token: string, req?: Request): string {
  return createAppUrl(`/respond/${encodeURIComponent(token)}`, req);
}
export function convertDevUrltoProdUrl(url?: string): string | undefined {
  return url?.includes(process.env.DEV_URL!)
    ? url?.replace(process.env.DEV_URL!, process.env.BASE_URL!)
    : url?.includes(process.env.DEV_HTTP_URL!)
      ? url?.replace(process.env.DEV_HTTP_URL!, process.env.BASE_URL!)
      : url;
}
