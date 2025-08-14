import express from "express";
import { storage } from "../storage";
import { requireAuth } from "../middleware/auth";

const router = express.Router();

// Get all available learning components
router.get("/", requireAuth, async (req: express.Request, res: express.Response) => {
  try {
    // Fetch all learning components from the database
    const courses = await storage.getAllCourses();
    const webinars = await storage.getAllWebinars();
    const assessments = await storage.getAllAssessments();
    
    const learningComponents = {
      courses: courses.map(c => ({ 
        id: c.id, 
        title: c.title, 
        description: c.description, 
        duration: c.duration,
        type: 'course'
      })),
      webinars: webinars.map(w => ({ 
        id: w.id, 
        title: w.title, 
        description: w.description, 
        duration: w.duration,
        type: 'webinar'
      })),
      assessments: assessments.map(a => ({ 
        id: a.id, 
        title: a.title, 
        description: a.description,
        type: 'assessment'
      })),
      coachingTopics: [
        'Leadership Development',
        'Communication Skills', 
        'Time Management',
        'Delegation',
        'Team Building',
        'Strategic Thinking',
        'Emotional Intelligence',
        'Conflict Resolution',
        'Change Management',
        'Performance Management'
      ]
    };

    res.json({
      success: true,
      data: learningComponents
    });
  } catch (error) {
    console.error("Error fetching learning components:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch learning components"
    });
  }
});

export default router;