/**
 * Utilities for handling video URLs and embeds
 */

/**
 * Convert standard video URLs to embed-friendly URLs
 * Supports:
 * - YouTube (youtube.com and youtu.be)
 * - Vimeo
 * - General fallback for other platforms
 */
export function getEmbedUrl(url: string): string {
  if (!url) return '';
  
  try {
    // Parse the URL
    const videoUrl = new URL(url);
    const hostname = videoUrl.hostname;
    
    // YouTube
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      const videoId = hostname.includes('youtube.com') 
        ? videoUrl.searchParams.get('v') || '' 
        : videoUrl.pathname.slice(1); // For youtu.be links
        
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
    }
    
    // Vimeo
    if (hostname.includes('vimeo.com')) {
      const vimeoId = videoUrl.pathname.replace(/^\//, '').split('/')[0];
      if (vimeoId) {
        return `https://player.vimeo.com/video/${vimeoId}`;
      }
    }
    
    // Default fallback: return the original URL
    // This will allow other platforms to handle embedding if they support it
    return url;
    
  } catch (error) {
    // If URL parsing fails, return the original URL
    console.error('Error parsing video URL:', error);
    return url;
  }
}

/**
 * Validates if a string is a valid URL
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Checks if the URL is a video URL 
 * This is a simple check based on common video domains
 */
export function isVideoUrl(url: string): boolean {
  if (!isValidUrl(url)) return false;
  
  try {
    const videoUrl = new URL(url);
    const hostname = videoUrl.hostname.toLowerCase();
    
    // List of common video hosting platforms
    return hostname.includes('youtube.com') || 
           hostname.includes('youtu.be') ||
           hostname.includes('vimeo.com') ||
           hostname.includes('wistia.com') ||
           hostname.includes('dailymotion.com');
  } catch (error) {
    return false;
  }
}