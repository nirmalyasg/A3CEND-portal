import { parse } from 'csv-parse/sync';
import fs from 'fs';
import { db } from './server/db';
import { webinars } from './shared/schema';

interface CSVRow {
  id: string;
  title: string;
  slug: string;
  description: string;
  category_id: string;
  audience: string;
  thumbnail_url: string;
  image_url: string;
  is_active: string;
  display_order: string;
  created_at: string;
  updated_at: string;
}

async function importLiveSessions() {
  try {
    // Read the CSV file
    const csvContent = fs.readFileSync('attached_assets/courses_1762507791693.csv', 'utf-8');
    
    // Parse the CSV
    const records: CSVRow[] = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    console.log(`Found ${records.length} records to import`);

    // Get agarcia user to use as presenter for all live sessions
    const presenterUser = await db.query.users.findFirst({
      where: (users, { eq }) => eq(users.username, 'agarcia'),
    });

    if (!presenterUser) {
      console.error('User "agarcia" not found. Please ensure this user exists.');
      process.exit(1);
    }

    console.log(`Using user ${presenterUser.username} (ID: ${presenterUser.id}) as presenter for all live sessions`);

    // Import each record
    for (const record of records) {
      try {
        // Calculate a scheduled date based on display order (spread them out)
        // If no specific date provided in CSV, we'll use a default and mark as "upcoming"
        const displayOrder = parseInt(record.display_order) || 1;
        const scheduledDate = new Date();
        scheduledDate.setDate(scheduledDate.getDate() + displayOrder * 7); // Weekly sessions
        
        // Determine status based on whether we have a real date or using default
        const hasSpecificDate = false; // CSV doesn't have specific dates, so mark as upcoming
        const sessionStatus = hasSpecificDate ? 'scheduled' : 'upcoming';

        await db.insert(webinars).values({
          title: record.title,
          slug: record.slug,
          description: record.description,
          categoryId: record.category_id || null,
          audience: record.audience,
          thumbnailUrl: record.thumbnail_url || null,
          imageUrl: record.image_url || null,
          displayOrder: parseInt(record.display_order) || null,
          skillIds: [], // Empty array, can be updated later
          presenterId: presenterUser.id,
          scheduledAt: scheduledDate,
          duration: 60, // Default 60 minutes
          format: 'live' as const,
          meetingType: 'teams' as const,
          status: sessionStatus,
          isActive: record.is_active === 'true',
        });

        console.log(`✓ Imported: ${record.title}`);
      } catch (error) {
        console.error(`✗ Failed to import ${record.title}:`, error);
      }
    }

    console.log('\nImport completed!');
  } catch (error) {
    console.error('Error during import:', error);
    process.exit(1);
  }
}

importLiveSessions();
