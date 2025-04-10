/**
 * Helper module to extract Replit-specific environment variables
 * Used by various utilities to detect Replit environment
 */

// Get Replit domain information from environment variables
export const REPLIT_SLUG = process.env.REPL_SLUG;
export const REPLIT_OWNER = process.env.REPL_OWNER;
export const REPLIT_ID = process.env.REPL_ID;

// Extract domain information for Replit environment
let domains: string[] = [];

// Try to determine if we're running on Replit
if (REPLIT_SLUG && REPLIT_OWNER) {
  // Add the standard replit.dev domain 
  domains.push(`${REPLIT_SLUG}.${REPLIT_OWNER}.repl.co`);
  
  // If REPLIT_DB_URL is available, try to extract domain info
  const dbUrl = process.env.REPLIT_DB_URL;
  if (dbUrl) {
    const match = dbUrl.match(/^https?:\/\/([^\/]+)/);
    if (match) {
      const domain = match[1].replace('kv.replit.com', 'replit.app');
      if (!domains.includes(domain)) {
        domains.push(domain);
      }
    }
  }
}

// Check for custom domains in environment variables
const customDomain = process.env.CUSTOM_DOMAIN;
if (customDomain) {
  domains.push(customDomain);
}

// Make available for other modules
export const REPLIT_DOMAINS = domains.length > 0 ? domains : undefined;

// Check if we're running in Replit environment
export const IS_REPLIT = Boolean(REPLIT_SLUG || REPLIT_OWNER || process.env.REPLIT_DB_URL);

// Console log for debugging
if (IS_REPLIT) {
  console.log(`[Replit] Running in Replit environment. Available domains:`, REPLIT_DOMAINS);
}