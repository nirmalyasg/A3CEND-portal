import { Express, Request, Response } from "express";
import { db, pool } from "../db";
import { courseContent as courseContentTable } from "@shared/schema";
import { eq, sql, like, and } from "drizzle-orm";

export function registerContentRoutes(app: Express) {
  // Search course content
  app.get('/api/course-content/search', async (req: Request, res: Response) => {
    try {
      // @ts-ignore - User is added by authentication middleware
      console.log('Content search auth check:', { 
        hasUser: !!req.user, 
        userId: req.user?.id,
        sessionID: req.sessionID,
        isAuthenticated: req.isAuthenticated ? req.isAuthenticated() : false
      });
      
      // Temporarily disable auth check for debugging
      // if (!req.user) {
      //   return res.status(401).json({ success: false, message: "Unauthorized" });
      // }
      
      const { query, courseId } = req.query;
      
      console.log(`Searching course content with query: ${query}, courseId: ${courseId}`);
      
      let queryResult;
      
      if (courseId) {
        // Get all content for a specific course
        const courseIdNum = parseInt(courseId as string, 10);
        if (isNaN(courseIdNum)) {
          return res.status(400).json({ 
            success: false, 
            message: "Invalid course ID" 
          });
        }
        
        queryResult = await db.execute(sql`
          SELECT * FROM course_content
          WHERE course_id = ${courseIdNum}
          ORDER BY created_at DESC
          LIMIT 20
        `);
      } else if (query && typeof query === 'string') {
        // Search for content matching the query
        queryResult = await db.execute(sql`
          SELECT * FROM course_content
          WHERE title ILIKE ${`%${query}%`} OR description ILIKE ${`%${query}%`}
          ORDER BY created_at DESC
          LIMIT 20
        `);
      } else {
        // Get recent content
        queryResult = await db.execute(sql`
          SELECT * FROM course_content
          ORDER BY created_at DESC
          LIMIT 20
        `);
      }
      
      // Format results
      const formattedResults = queryResult.rows.map(row => ({
        id: row.id,
        courseId: row.course_id,
        title: row.title,
        description: row.description,
        contentType: row.content_type,
        url: row.url,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));
      
      return res.json({
        success: true,
        data: formattedResults
      });
    } catch (error) {
      console.error("Error searching course content:", error);
      return res.status(500).json({ 
        success: false, 
        message: "Failed to search course content" 
      });
    }
  });
}