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
      
      try {
        // Try to match patterns like /courses/4/content/12 or courses/viewer/4/content/12
        const contentMatch = url.match(/\/courses(?:\/viewer)?\/(\d+)\/content\/(\d+)/);
        if (contentMatch && contentMatch[2]) {
          contentId = parseInt(contentMatch[2], 10);
          console.log(`Matched content ID: ${contentId} from URL: ${url}`);
        }
      } catch (error) {
        console.error("Error extracting content ID from URL:", error);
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