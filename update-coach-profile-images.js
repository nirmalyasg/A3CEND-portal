/**
 * Script to update coach profile images using existing uploaded images
 * This will assign profile images to coaches from the attached_assets folder
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './server/db.js';
import { coaches } from './shared/schema.js';
import { eq } from 'drizzle-orm';

// Define the path to our image assets
const ASSETS_DIR = './attached_assets';

// List of candidate profile images we can use
const PROFILE_IMAGES = [
  'Logo horizontal_1739053922623.png',
  'ambitious-businessman.jpg',
  'DeWatermark.ai_1730784164803.png',
  'DeWatermark.ai_1730784304205.png',
  '4.png',
  '5.png',
  '7.png',
];

async function getCoaches() {
  try {
    const allCoaches = await db.select().from(coaches);
    console.log(`Found ${allCoaches.length} coaches in the database.`);
    return allCoaches;
  } catch (error) {
    console.error('Error fetching coaches:', error);
    return [];
  }
}

async function updateCoachProfileImage(coachId, imageUrl) {
  try {
    console.log(`Updating coach ${coachId} with profile image: ${imageUrl}`);
    
    await db
      .update(coaches)
      .set({ profileImage: imageUrl })
      .where(eq(coaches.id, coachId));
      
    console.log(`Successfully updated coach ${coachId}`);
    return true;
  } catch (error) {
    console.error(`Error updating coach ${coachId}:`, error);
    return false;
  }
}

async function updateCoachProfileImages() {
  try {
    console.log('Starting coach profile image update process...');
    
    // Get all coaches
    const allCoaches = await getCoaches();
    if (allCoaches.length === 0) {
      console.log('No coaches found to update.');
      return;
    }
    
    // Check which images exist in the assets folder
    const validImages = [];
    for (const image of PROFILE_IMAGES) {
      const imagePath = path.join(ASSETS_DIR, image);
      if (fs.existsSync(imagePath)) {
        validImages.push(image);
        console.log(`Found valid image: ${image}`);
      }
    }
    
    if (validImages.length === 0) {
      console.log('No valid images found in assets directory.');
      return;
    }
    
    // Create public URLs for the images
    // When using the file on Replit, URLs will be in the form of:
    // https://[repl-name].[username].repl.co/attached_assets/[image]
    const baseUrl = process.env.REPLIT_SLUG 
      ? `https://${process.env.REPLIT_SLUG}.${process.env.REPL_OWNER}.repl.co` 
      : 'https://learning-catalyst.replit.app';
      
    const imageUrls = validImages.map(image => `${baseUrl}/attached_assets/${image}`);
    console.log('Available image URLs:', imageUrls);
    
    // Update each coach with a random image
    for (const coach of allCoaches) {
      const randomIndex = Math.floor(Math.random() * imageUrls.length);
      const imageUrl = imageUrls[randomIndex];
      
      // Skip if the coach already has a profile image
      if (coach.profileImage) {
        console.log(`Coach ${coach.id} (${coach.name}) already has a profile image: ${coach.profileImage}`);
        continue;
      }
      
      await updateCoachProfileImage(coach.id, imageUrl);
    }
    
    console.log('Coach profile image update process completed.');
  } catch (error) {
    console.error('Error updating coach profile images:', error);
  }
}

// Run the script
updateCoachProfileImages()
  .then(() => console.log('Script execution completed.'))
  .catch(error => console.error('Script execution failed:', error))
  .finally(() => process.exit(0));