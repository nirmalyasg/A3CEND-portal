// AWS and S3 configuration
export const BUCKET_NAME = process.env.S3_BUCKET_NAME?.split('/')[0] || 'a3cend-kb';
export const AWS_REGION = process.env.AWS_REGION || 'us-east-1';
export const AWS_ROLE_ARN = process.env.AWS_ROLE_ARN;

if (!AWS_ROLE_ARN) {
  console.warn("Warning: AWS_ROLE_ARN is not set. Knowledge base creation will fail.");
}

// Application URL configuration
// This determines the base URL for links in emails and other external communications
export function getAppBaseUrl(): string {
  // First check if BASE_URL is explicitly configured
  if (process.env.BASE_URL) {
    return process.env.BASE_URL;
  }
  
  // Check if we're in a Replit environment with a domain
  if (process.env.REPL_ID) {
    // Get the Replit domain from environment variables
    if (process.env.REPLIT_DEPLOYMENT_URL) {
      return process.env.REPLIT_DEPLOYMENT_URL;
    }
    
    // Use REPLIT_DOMAINS as the primary source of truth for Replit domains
    if (process.env.REPLIT_DOMAINS) {
      return `https://${process.env.REPLIT_DOMAINS}`;
    }
    
    // Use REPLIT_DEV_DOMAIN as backup
    if (process.env.REPLIT_DEV_DOMAIN) {
      return `https://${process.env.REPLIT_DEV_DOMAIN}`;
    }
    
    // Legacy: Try to use REPLIT_SLUG for workspace URL
    if (process.env.REPLIT_SLUG) {
      return `https://${process.env.REPLIT_SLUG}.repl.co`;
    }
    
    // If we reach here, we're in a Replit environment but can't determine the URL
    console.warn("Warning: Unable to determine Replit URL from environment variables. Using fallback URL.");
    return 'https://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk.replit.dev';
  }
  
  // Default to localhost with port 5000 (our server port)
  return 'http://localhost:5000';
}

// Get the current app's base URL
export const APP_BASE_URL = getAppBaseUrl();

// AWS Bedrock Models
export const BEDROCK_MODELS = [
  "anthropic.claude-v2",
  "anthropic.claude-v1",
  "amazon.titan-text-express-v1",
  "amazon.titan-text-lite-v1",
  "cohere.command-text-v14",
  "ai21.j2-ultra-v1"
] as const;