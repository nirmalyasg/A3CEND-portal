-- Update coaches table structure
ALTER TABLE coaches
  ADD COLUMN email TEXT, -- Add email field
  DROP COLUMN hourly_rate, -- Remove hourly_rate field
  -- Rename and change structure of availability schedule
  RENAME COLUMN availability_schedule TO availability;

-- Update the existing data to create a valid structure
UPDATE coaches
SET email = CONCAT('coach_', id, '@example.com'), -- Default emails
    availability = jsonb_build_object(
      'weeklySchedule', COALESCE(availability_schedule, '[]'::jsonb),
      'generalAvailability', 'Available upon request',
      'preferredMeetingTimes', 'Flexible',
      'timezone', 'UTC'
    );

-- Set email as NOT NULL after populating
ALTER TABLE coaches
  ALTER COLUMN email SET NOT NULL;