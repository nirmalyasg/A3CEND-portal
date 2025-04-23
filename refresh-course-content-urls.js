/**
 * Script to refresh all S3 URLs for course content
 * This will update all course content records with fresh 7-day expiration URLs
 * Run with: npx tsx refresh-course-content-urls.js
 */

// Direct database import rather than going through storage abstraction
import pg from 'pg';
import { generateSignedUrl } from './server/utils/s3.js';

// Create a database connection using the same env var the app uses
const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function refreshCourseContentUrls() {
  console.log('Starting URL refresh for all course content files...');
  
  try {
    // Get all course content with fileKeys
    const contentItems = await pool.query(`
      SELECT id, file_key, title, metadata 
      FROM course_content
      WHERE file_key IS NOT NULL AND file_key != ''
    `);
    
    console.log(`Found ${contentItems.rowCount} content items with file keys to refresh`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const item of contentItems.rows) {
      try {
        // Parse metadata to get the content type
        let metadata;
        try {
          metadata = typeof item.metadata === 'string' ? JSON.parse(item.metadata) : item.metadata;
        } catch (e) {
          console.warn(`Warning: Could not parse metadata for item ${item.id}, using default content type`);
          metadata = {};
        }
        
        const contentType = metadata?.mimeType || 'application/octet-stream';
        console.log(`Generating fresh URL for content ID ${item.id}, file: ${item.file_key}`);
        
        // Generate a fresh 7-day URL for this content
        const freshUrl = await generateSignedUrl(item.file_key, contentType);
        
        // Update the URL in the database
        await pool.query(
          `UPDATE course_content 
           SET url = $1, updated_at = NOW() 
           WHERE id = $2`,
          [freshUrl, item.id]
        );
        
        console.log(`✅ Successfully updated URL for content ID ${item.id}: ${item.title}`);
        successCount++;
      } catch (error) {
        console.error(`❌ Error refreshing URL for content ID ${item.id}: ${error.message}`);
        errorCount++;
      }
    }
    
    console.log(`URL refresh complete. Success: ${successCount}, Errors: ${errorCount}`);
    console.log('Note: URLs are now valid for 7 days (AWS maximum allowed)');
    
  } catch (error) {
    console.error('Error refreshing content URLs:', error);
  } finally {
    // Close the database connection
    await pool.end();
    console.log('Database connection closed');
    
    // Ensure we exit the process when done
    process.exit(0);
  }
}

// Run the function
refreshCourseContentUrls();