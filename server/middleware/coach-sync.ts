/**
 * Middleware to ensure coach entries are synchronized with user table
 * Automatically creates a coach entry when a user's type is set to 'coach'
 */

import { NextFunction, Request, Response } from 'express';
import { storage } from '../storage';
import { db } from '../db';
import { coaches } from '@shared/schema';
import { eq } from 'drizzle-orm';

/**
 * Middleware to automatically create a coach entry when a user's type is updated to 'coach'
 * This should be used in routes that update a user's type.
 */
export async function syncCoachEntry(req: Request, res: Response, next: NextFunction) {
  // Store the original response methods
  const originalJson = res.json;
  const originalSend = res.send;
  
  // Check if this is a user update operation that changes user_type to 'coach'
  let isCoachUpdate = false;
  let userId: number | null = null;
  
  // HTTP method that might update user type
  if (['PUT', 'PATCH', 'POST'].includes(req.method)) {
    // If this is a registration or user update that sets the user_type to 'coach'
    if (req.body && req.body.user_type === 'coach') {
      isCoachUpdate = true;
      // For new user registration, the ID will be known after user creation
      // For existing user updates, the ID might be in params or body
      userId = req.params.id ? parseInt(req.params.id) : (req.body.id || null);
    }
  }
  
  // Override json method to intercept the response
  res.json = function(data: any) {
    // If this was a coach update and the operation was successful
    if (isCoachUpdate && data && (data.success !== false)) {
      // For user registration, get the user ID from the response
      if (!userId && data.id) {
        userId = data.id;
      } else if (!userId && data.user && data.user.id) {
        userId = data.user.id;
      }
      
      // If we have a user ID, create/update the coach entry asynchronously
      if (userId) {
        (async () => {
          try {
            // Check if a coach entry already exists for this user
            const existingCoach = await db.query.coaches.findFirst({
              where: eq(coaches.userId, userId!)
            });
            
            if (!existingCoach) {
              // Get the user details to create a proper coach entry
              const user = await storage.getUser(userId!);
              
              if (user) {
                console.log(`[Coach Sync] Creating coach entry for user ${userId}`);
                
                // Create default coach entry
                await storage.createCoach({
                  userId: user.id,
                  name: user.displayName || user.username,
                  email: user.email,
                  bio: `Coach profile for ${user.displayName || user.username}`,
                  location: "Remote",
                  expertiseAreas: ["Coaching", "Professional Development"],
                  languages: ["English"],
                  certifications: [],
                  isActive: true,
                  availability: {
                    availabilitySlots: [],
                    recurringAvailability: [],
                    generalAvailability: "Available upon request",
                    timezone: "UTC"
                  }
                });
                
                console.log(`[Coach Sync] Successfully created coach entry for user ${userId}`);
              } else {
                console.error(`[Coach Sync] Could not find user ${userId} to create coach entry`);
              }
            } else {
              console.log(`[Coach Sync] Coach entry already exists for user ${userId}`);
            }
          } catch (error) {
            console.error(`[Coach Sync] Error creating coach entry:`, error);
          }
        })().catch(err => {
          console.error(`[Coach Sync] Unhandled error in async operation:`, err);
        });
      }
    }
    
    // Call the original json method
    return originalJson.call(res, data);
  };
  
  // Override send method to handle raw responses
  res.send = function(body: any) {
    // Call the original send method
    return originalSend.call(res, body);
  };
  
  // Continue to the next middleware
  next();
}