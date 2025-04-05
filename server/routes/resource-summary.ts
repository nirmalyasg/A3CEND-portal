import { Express, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { getFileContentFromS3 } from "../utils/s3";

/**
 * Registers routes for handling resource summaries
 * This helps the frontend display summaries for resource links
 * - Used in action details page to show summaries of linked course content
 */
export function registerResourceSummaryRoutes(app: Express) {
  // Resource Link Summary API - Get summary for a resource link when it's a course content item
  app.get("/api/resource-summary", async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({
          success: false,
          message: "Authentication required"
        });
      }
      
      const url = req.query.url as string;
      if (!url) {
        return res.status(400).json({
          success: false,
          message: "Missing URL parameter"
        });
      }
      
      console.log(`Fetching summary for resource URL: ${url}`);
      
      // Extract the content ID from the URL if it points to the course content
      let contentId: number | null = null;
      let fileKey: string | null = null;
      
      try {
        // Try to match patterns like /courses/4/content/12 or courses/viewer/4/content/12
        const contentMatch = url.match(/\/courses(?:\/viewer)?\/(\d+)\/content\/(\d+)/);
        if (contentMatch && contentMatch[2]) {
          contentId = parseInt(contentMatch[2], 10);
          console.log(`Matched content ID: ${contentId} from URL: ${url}`);
        }
        
        // If we couldn't match a content ID, try to extract file key from S3 URL
        // Handle multiple URL patterns
        // Pattern 1: https://a3cendkb.s3.eu-north-1.amazonaws.com/courses/folder-name/filename.pdf
        // Pattern 2: https://a3cendkb.s3.eu-north-1.amazonaws.com/a3cendkb/courses/folder-name/filename.pdf
        if (!contentId && url.includes('a3cendkb.s3') && url.includes('amazonaws.com')) {
          
          console.log("Attempting to extract fileKey from S3 URL:", url);
          
          let pathMatch: RegExpMatchArray | null = null;
          
          // Try pattern 1: /courses/...
          pathMatch = url.match(/amazonaws\.com\/courses\/([^?]+)/);
          if (pathMatch && pathMatch[1]) {
            fileKey = `courses/${pathMatch[1].split('?')[0]}`;
            console.log(`Extracted file key (pattern 1): ${fileKey}`);
          } 
          // Try pattern 2: /a3cendkb/courses/...
          else {
            pathMatch = url.match(/amazonaws\.com\/a3cendkb\/courses\/([^?]+)/);
            if (pathMatch && pathMatch[1]) {
              fileKey = `a3cendkb/courses/${pathMatch[1].split('?')[0]}`;
              console.log(`Extracted file key (pattern 2): ${fileKey}`);
            }
          }
          
          // Try an even more generic pattern if the specific ones fail
          if (!fileKey) {
            const genericMatch = url.match(/amazonaws\.com\/([^?]+)/);
            if (genericMatch && genericMatch[1]) {
              fileKey = genericMatch[1].split('?')[0];
              console.log(`Extracted generic file key: ${fileKey}`);
            }
          }
        }
      } catch (error) {
        console.error("Error extracting content ID from URL:", error);
      }
      
      // If we have a file key from S3 URL, try to find the corresponding course content
      if (!contentId && fileKey) {
        try {
          // Find course content by file key
          const sql = `
            SELECT id
            FROM course_content
            WHERE file_key = $1
            LIMIT 1
          `;
          
          // Using parameterized query to avoid SQL injection
          const result = await db.execute({
            text: sql,
            values: [fileKey]
          });
          
          if (result.rows && result.rows.length > 0) {
            const id = result.rows[0].id;
            if (typeof id === 'number') {
              contentId = id;
              console.log(`Found content ID ${contentId} for file key: ${fileKey}`);
            }
          }
        } catch (error) {
          console.error("Error finding content by file key:", error);
        }
      }
      
      // If we couldn't match a content ID, return empty summary
      if (!contentId) {
        return res.json({
          success: true,
          data: {
            isCourseContent: false,
            summary: null,
            title: null,
            contentType: null
          }
        });
      }
      
      // Fetch the content summary from the database
      const contentItem = await storage.getCourseContentById(contentId);
      
      if (!contentItem) {
        return res.json({
          success: true,
          data: {
            isCourseContent: false,
            summary: null,
            title: null,
            contentType: null
          }
        });
      }
      
      // Return the content summary
      return res.json({
        success: true,
        data: {
          isCourseContent: true,
          summary: contentItem.summary,
          title: contentItem.title,
          contentType: contentItem.contentType,
          courseId: contentItem.courseId
        }
      });
      
    } catch (error) {
      console.error("Error getting resource summary:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to get resource summary",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
}