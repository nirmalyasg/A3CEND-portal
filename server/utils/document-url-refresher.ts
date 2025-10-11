import { generateSignedUrl } from "./s3";

export interface DocumentWithUrl {
  id?: number;
  url?: string | null;
  fileKey?: string | null;
  [key: string]: any;
}

/**
 * Refreshes expired S3 URLs for a single document
 */
// export async function refreshDocumentUrl<T extends DocumentWithUrl>(
//   document: T
// ): Promise<T> {
//   if (!document) return document;

//   try {
//     // If document has a fileKey, use it to generate fresh URL
//     if (document.fileKey) {
//       console.log(`Refreshing URL for document ${document.id} using fileKey: ${document.fileKey}`);
//       const freshUrl = await generateSignedUrl(document.fileKey, "application/pdf");
//       return { ...document, url: freshUrl };
//     }
    
//     // If no fileKey but has URL, try to extract S3 key from the URL
//     if (document.url) {
//       try {
//         const urlObj = new URL(document.url);
//         // Extract key from S3 URL path
//         const pathParts = urlObj.pathname.split('/');
//         if (pathParts.length > 1) {
//           const s3Key = pathParts.slice(1).join('/').split('?')[0]; // Remove query params
//           console.log(`Extracted S3 key from URL for document ${document.id}: ${s3Key}`);
          
//           const freshUrl = await generateSignedUrl(s3Key, "application/pdf");
//           return { ...document, url: freshUrl };
//         }
//       } catch (urlError) {
//         console.error(`Error extracting S3 key from URL for document ${document.id}:`, urlError);
//       }
//     }
    
//     // Return unchanged if no S3 key could be determined
//     return document;
//   } catch (error) {
//     console.error(`Error refreshing URL for document ${document.id}:`, error);
//     // Return original document if URL refresh fails
//     return document;
//   }
// }

export async function refreshDocumentUrl<T extends DocumentWithUrl>(document: T): Promise<T> {
  if (!document) return document;

  try {
    if (document.fileKey) {
      console.log(`Refreshing URL${document.id ? ` for document ${document.id}` : ""} using fileKey: ${document.fileKey}`);
      const freshUrl = await generateSignedUrl(document.fileKey, "application/pdf");
      return { ...document, url: freshUrl };
    }

    if (document.url) {
      try {
        const urlObj = new URL(document.url);
        const pathParts = urlObj.pathname.split('/');
        if (pathParts.length > 1) {
          const s3Key = pathParts.slice(1).join('/').split('?')[0];
          console.log(`Extracted S3 key${document.id ? ` for document ${document.id}` : ""}: ${s3Key}`);

          const freshUrl = await generateSignedUrl(s3Key, "application/pdf");
          return { ...document, url: freshUrl };
        }
      } catch (urlError) {
        console.error(`Error extracting S3 key${document.id ? ` for document ${document.id}` : ""}:`, urlError);
      }
    }

    return document;
  } catch (error) {
    console.error(`Error refreshing URL${document.id ? ` for document ${document.id}` : ""}:`, error);
    return document;
  }
}


/**
 * Refreshes expired S3 URLs for an array of documents
 */
export async function refreshDocumentUrls<T extends DocumentWithUrl>(
  documents: T[]
): Promise<T[]> {
  if (!documents || documents.length === 0) return documents;

  console.log(`Refreshing URLs for ${documents.length} documents`);

  // Process all documents in parallel for better performance
  const refreshPromises = documents.map(doc => refreshDocumentUrl(doc));
  const refreshedDocuments = await Promise.all(refreshPromises);

  console.log(`Successfully refreshed URLs for ${refreshedDocuments.length} documents`);
  return refreshedDocuments;
}

/**
 * Checks if a URL appears to be an expired S3 URL
 */
export function isExpiredS3Url(url: string): boolean {
  try {
    if (!url) return false;
    
    const urlObj = new URL(url);
    
    // Check if it's an S3 URL
    if (!urlObj.hostname.includes('s3') && !urlObj.hostname.includes('amazonaws.com')) {
      return false;
    }
    
    // Check for expiration parameters
    const expires = urlObj.searchParams.get('X-Amz-Expires') || urlObj.searchParams.get('Expires');
    if (expires) {
      // If there's an expiration time, consider it potentially expired
      // (We refresh proactively to avoid edge cases)
      return true;
    }
    
    return false;
  } catch {
    return false;
  }
}