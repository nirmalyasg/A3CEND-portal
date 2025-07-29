import express from 'express';
import { storage } from '../storage';
import { generateCoachingSummary, generateContextualNudges } from '../utils/simple-ai-coach';
import { requireAuth } from '../middleware/auth';

const router = express.Router();

// Get coach dashboard overview with coachee insights
router.get('/coach-dashboard', requireAuth, async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    // Get list of assigned coachees
    const assignedCoachees = await storage.getCoachAssignedCoachees(userId);

    // Build dashboard data with insights for each coachee
    const coacheeInsights = await Promise.all(
      assignedCoachees.map(async (coachee) => {
        const progressData = await storage.getCoacheeProgressData(coachee.id, userId);
        
        if (!progressData) {
          return {
            coacheeId: coachee.id,
            coacheeName: coachee.displayName,
            recentActivity: 0,
            pendingActions: 0,
            urgentNudges: 0,
          };
        }

        // Count pending actions
        const pendingActions = progressData.recentNotes.filter(
          note => note.noteType === 'action' && !note.actionCompleted
        ).length;

        // Count overdue actions (urgent nudges)
        const urgentNudges = progressData.recentNotes.filter(
          note => note.noteType === 'action' && 
          !note.actionCompleted && 
          note.actionDueDate && 
          new Date(note.actionDueDate) < new Date()
        ).length;

        return {
          coacheeId: coachee.id,
          coacheeName: coachee.displayName,
          recentActivity: progressData.recentNotes.length,
          pendingActions,
          urgentNudges,
          upcomingSession: progressData.upcomingSession,
          lastSessionDate: progressData.recentNotes.find(note => note.sessionTopic)?.timestamp,
        };
      })
    );

    const dashboard = {
      coacheeInsights,
      totalCoachees: assignedCoachees.length,
      totalPendingActions: coacheeInsights.reduce((sum, c) => sum + c.pendingActions, 0),
      totalUrgentNudges: coacheeInsights.reduce((sum, c) => sum + c.urgentNudges, 0),
    };

    res.json({ success: true, dashboard });
  } catch (error) {
    console.error('Error getting coach dashboard data:', error);
    res.status(500).json({ success: false, message: 'Failed to get dashboard data' });
  }
});

// Get detailed coaching insights for a specific coachee
router.get('/coaching-insights/:coacheeId', requireAuth, async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const coacheeId = parseInt(req.params.coacheeId);

    if (!userId || !coacheeId) {
      return res.status(400).json({ success: false, message: 'Invalid parameters' });
    }

    // Get coachee progress data
    const progressData = await storage.getCoacheeProgressData(coacheeId, userId);
    
    if (!progressData) {
      return res.status(404).json({ success: false, message: 'Coachee not found or not assigned to coach' });
    }

    // Generate AI insights
    const preSessionSummary = await generateCoachingSummary(progressData);
    const contextualNudges = await generateContextualNudges(progressData);

    // Simple progress analysis based on actual data
    const progressAnalysis = {
      insights: [],
      recommendations: [],
      concerns: [],
    };

    // Add insights based on actual data patterns
    const completedActions = progressData.recentNotes.filter(note => 
      note.noteType === 'action' && note.actionCompleted
    ).length;
    const totalActions = progressData.recentNotes.filter(note => note.noteType === 'action').length;

    if (totalActions > 0) {
      const completionRate = (completedActions / totalActions) * 100;
      if (completionRate > 80) {
        progressAnalysis.insights.push(`${progressData.coacheeName} has an excellent action completion rate of ${Math.round(completionRate)}%`);
      } else if (completionRate < 50) {
        progressAnalysis.concerns.push(`Action completion rate is ${Math.round(completionRate)}% - consider reviewing action clarity and feasibility`);
      }
    }

    if (progressData.learningJourney.enrolledCourses.length > 0) {
      progressAnalysis.insights.push(`Actively engaged in ${progressData.learningJourney.enrolledCourses.length} learning paths`);
    }

    if (progressData.learningJourney.currentGoals.length === 0) {
      progressAnalysis.recommendations.push('Consider setting specific development goals to guide coaching focus');
    }

    if (progressData.recentNotes.length < 3) {
      progressAnalysis.recommendations.push('Increase session frequency to build stronger coaching momentum');
    }

    const insights = {
      coachee: progressData.coacheeName,
      coach: progressData.coachName,
      preSessionSummary,
      contextualNudges,
      progressAnalysis,
      upcomingSession: progressData.upcomingSession,
      generatedAt: new Date().toISOString(),
    };

    res.json({ success: true, insights });
  } catch (error) {
    console.error('Error generating coaching insights:', error);
    res.status(500).json({ success: false, message: 'Failed to generate insights' });
  }
});

// Generate fresh summary for a coachee
router.post('/generate-summary/:coacheeId', requireAuth, async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const coacheeId = parseInt(req.params.coacheeId);

    if (!userId || !coacheeId) {
      return res.status(400).json({ success: false, message: 'Invalid parameters' });
    }

    // Get fresh data and regenerate summary
    const progressData = await storage.getCoacheeProgressData(coacheeId, userId);
    
    if (!progressData) {
      return res.status(404).json({ success: false, message: 'Coachee not found' });
    }

    const freshSummary = await generateCoachingSummary(progressData);
    
    res.json({ 
      success: true, 
      summary: freshSummary,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error generating fresh summary:', error);
    res.status(500).json({ success: false, message: 'Failed to generate summary' });
  }
});

export default router;