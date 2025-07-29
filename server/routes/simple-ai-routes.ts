import express from 'express';
import { storage } from '../storage';
import { generateCoachingSummary, generateContextualNudges, generateLearnerSummary, generateLearnerNudges } from '../utils/simple-ai-coach';
import { requireAuth } from '../middleware/auth';

const router = express.Router();

// Get coach dashboard overview with coachee insights
router.get('/coach-dashboard', requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    // First get the coach profile using user ID
    const coachProfile = await storage.getCoachByUserId(userId);
    if (!coachProfile) {
      return res.status(404).json({ success: false, message: 'Coach profile not found' });
    }

    // Get list of assigned coachees using coach ID
    const assignedCoachees = await storage.getCoachAssignedCoachees(coachProfile.id);

    // Build dashboard data with insights for each coachee
    const coacheeInsights = await Promise.all(
      assignedCoachees.map(async (coachee) => {
        const progressData = await storage.getCoacheeProgressData(coachee.id, coachProfile.id);
        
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
    const userId = req.user?.id;
    const coacheeId = parseInt(req.params.coacheeId);

    if (!userId || !coacheeId) {
      return res.status(400).json({ success: false, message: 'Invalid parameters' });
    }

    // First get the coach profile using user ID
    const coachProfile = await storage.getCoachByUserId(userId);
    if (!coachProfile) {
      return res.status(404).json({ success: false, message: 'Coach profile not found' });
    }

    // Get coachee progress data
    const progressData = await storage.getCoacheeProgressData(coacheeId, coachProfile.id);
    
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

// Get detailed coaching insights (query parameter version for frontend compatibility)
router.get('/coaching-insights', requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const coacheeId = parseInt(req.query.coacheeId as string);
    
    if (!userId || !coacheeId) {
      return res.status(400).json({ success: false, message: 'Invalid parameters' });
    }

    // First get the coach profile using user ID
    const coachProfile = await storage.getCoachByUserId(userId);
    if (!coachProfile) {
      return res.status(404).json({ success: false, message: 'Coach profile not found' });
    }

    // Get comprehensive coachee data for AI analysis
    const [progressData, assessmentResults, focusAreas] = await Promise.all([
      storage.getCoacheeProgressData(coacheeId, coachProfile.id),
      storage.getCoacheeAssessmentResults(coacheeId),
      storage.getCoacheeFocusAreas(coacheeId)
    ]);
    
    if (!progressData) {
      return res.status(404).json({ success: false, message: 'Coachee not found or not assigned to coach' });
    }

    console.log(`Found ${assessmentResults.length} assessment results and ${focusAreas.length} focus areas for coachee ${coacheeId}`);

    // Generate AI insights with comprehensive data including assessment results
    const progressDataWithAssessments = {
      ...progressData,
      assessmentResults: progressData.assessmentResults || []
    };
    
    const preSessionSummary = await generateCoachingSummary(progressDataWithAssessments);
    const contextualNudges = await generateContextualNudges({
      hasRecentNotes: progressData.recentNotes.length > 0,
      recentNotesLength: progressData.recentNotes.length,
      hasAssessmentResults: (progressData.assessmentResults?.length || 0) > 0,
      assessmentResultsLength: progressData.assessmentResults?.length || 0,
      hasFocusAreas: focusAreas.length > 0,
      focusAreasLength: focusAreas.length,
      hasLearningJourney: progressData.learningJourney.currentGoals.length > 0,
      learningJourney: progressData.learningJourney,
      assessmentResults: progressData.assessmentResults
    });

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

    // Add assessment-based insights
    if (assessmentResults.length > 0) {
      const recentAssessment = assessmentResults[0];
      if (recentAssessment.strengths.length > 0) {
        progressAnalysis.insights.push(`Recent assessment identified strengths: ${recentAssessment.strengths.slice(0, 2).join(', ')}`);
      }
      if (recentAssessment.developmentAreas.length > 0) {
        progressAnalysis.recommendations.push(`Focus on development areas: ${recentAssessment.developmentAreas.slice(0, 2).join(', ')}`);
      }
    }

    // Add focus area insights
    if (focusAreas.length > 0) {
      const highPriorityAreas = focusAreas.filter(area => area.priority === 'high');
      if (highPriorityAreas.length > 0) {
        progressAnalysis.insights.push(`High priority focus areas: ${highPriorityAreas.map(a => a.title).join(', ')}`);
      }
    }

    const insights = {
      coachee: progressData.coacheeName,
      coach: progressData.coachName,
      preSessionSummary,
      contextualNudges,
      progressAnalysis,
      upcomingSession: progressData.upcomingSession,
      assessmentInsights: {
        totalAssessments: assessmentResults.length,
        recentAssessments: assessmentResults.slice(0, 3).map(assessment => ({
          title: assessment.title,
          type: assessment.type,
          completedAt: assessment.completedAt,
          overallScore: assessment.overallScore,
          keyStrengths: assessment.strengths.slice(0, 3),
          developmentAreas: assessment.developmentAreas.slice(0, 3)
        })),
        consolidatedStrengths: Array.from(new Set(
          assessmentResults.flatMap(a => a.strengths).slice(0, 5)
        )),
        consolidatedDevelopmentAreas: Array.from(new Set(
          assessmentResults.flatMap(a => a.developmentAreas).slice(0, 5)
        ))
      },
      focusAreaInsights: {
        totalFocusAreas: focusAreas.length,
        activeFocusAreas: focusAreas.filter(area => area.status === 'active'),
        highPriorityAreas: focusAreas.filter(area => area.priority === 'high'),
        focusAreasList: focusAreas.map(area => ({
          title: area.title,
          priority: area.priority,
          status: area.status,
          description: area.description
        }))
      },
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
    const userId = req.user?.id;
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

// Get comprehensive learner insights (for learners viewing their own progress)
router.get('/learner-insights', async (req, res) => {
  try {
    console.log("[Auth] Learner insights request:", { 
      isAuthenticated: req.isAuthenticated(),
      user: req.user ? { id: req.user.id, username: req.user.username, userType: req.user.userType } : null
    });

    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    
    const userId = req.user.id;

    console.log(`[AI Service] Generating comprehensive learner insights for user ${userId}`);

    // Fetch comprehensive learner data from multiple sources
    const [sessionNotes, assessmentResults, developmentPlans, upcomingSession] = await Promise.all([
      storage.getLearnerSessionNotesAndActions(userId),
      storage.getLearnerAssessmentResults(userId),
      storage.getLearnerDevelopmentPlans(userId),
      storage.getLearnerUpcomingSession(userId)
    ]);

    // Get learning journey data (enrolled courses, etc.)
    const enrolledCourses = await storage.getUserEnrollments(userId);
    const learningPaths = await storage.getAssignedLearningPaths(userId);

    console.log(`[AI Service] Found ${sessionNotes.length} session notes, ${assessmentResults.length} assessment results, ${developmentPlans.length} development plans for user ${userId}`);

    // Build comprehensive learner progress data
    const progressData = {
      learnerName: req.user?.username || 'You',
      recentNotes: sessionNotes,
      assessmentResults,
      developmentPlans,
      learningJourney: {
        enrolledCourses: enrolledCourses.map(course => course.title),
        completedCourses: [], // TODO: Get completion data
        currentGoals: developmentPlans.slice(0, 3).map(plan => plan.title),
      },
      upcomingSession,
    };

    // Generate AI insights if we have data
    if (sessionNotes.length > 0 || assessmentResults.length > 0 || developmentPlans.length > 0) {
      console.log(`[AI Service] Generating AI summary and nudges for learner with comprehensive data`);
      
      const [learnerSummary, learnerNudges] = await Promise.all([
        generateLearnerSummary(progressData),
        generateLearnerNudges(progressData)
      ]);

      // Build comprehensive analysis
      const progressAnalysis = {
        insights: [],
        concerns: [],
        recommendations: [],
      };

      // Analyze completion rates and progress
      const completedActions = sessionNotes.filter(note => note.noteType === 'action_item' && note.actionCompleted).length;
      const totalActions = sessionNotes.filter(note => note.noteType === 'action_item').length;

      if (totalActions > 0) {
        const completionRate = (completedActions / totalActions) * 100;
        if (completionRate > 80) {
          progressAnalysis.insights.push(`Excellent progress! You've completed ${Math.round(completionRate)}% of your action items.`);
        } else if (completionRate < 50) {
          progressAnalysis.concerns.push(`Consider reviewing your action items - completion rate is ${Math.round(completionRate)}%.`);
        }
      }

      if (assessmentResults.length > 0) {
        progressAnalysis.insights.push(`You've completed ${assessmentResults.length} assessment${assessmentResults.length > 1 ? 's' : ''} to track your development.`);
      }

      if (developmentPlans.length > 0) {
        const averageProgress = developmentPlans.reduce((sum, plan) => sum + plan.progress, 0) / developmentPlans.length;
        if (averageProgress > 70) {
          progressAnalysis.insights.push(`Strong progress on your development goals - ${Math.round(averageProgress)}% average completion.`);
        } else if (averageProgress < 30) {
          progressAnalysis.recommendations.push('Consider breaking down your development goals into smaller, more manageable steps.');
        }
      }

      if (enrolledCourses.length > 0) {
        progressAnalysis.insights.push(`Actively learning through ${enrolledCourses.length} course${enrolledCourses.length > 1 ? 's' : ''}.`);
      }

      const insights = {
        learner: progressData.learnerName,
        personalSummary: learnerSummary,
        contextualNudges: learnerNudges,
        progressAnalysis,
        upcomingSession: progressData.upcomingSession,
        dataStats: {
          sessionNotes: sessionNotes.length,
          assessmentResults: assessmentResults.length,
          developmentPlans: developmentPlans.length,
          enrolledCourses: enrolledCourses.length,
        },
        generatedAt: new Date().toISOString(),
      };

      res.json({ success: true, insights });
    } else {
      // Return basic information when no coaching data exists yet
      console.log(`[AI Service] No coaching data found for user ${userId}, returning basic info`);
      
      const basicInsights = {
        learner: progressData.learnerName,
        personalSummary: {
          summary: "Welcome to your AI insights! Complete some coaching sessions or assessments to see personalized recommendations.",
          keyPoints: enrolledCourses.length > 0 ? [`Enrolled in ${enrolledCourses.length} learning path${enrolledCourses.length > 1 ? 's' : ''}`] : [],
          suggestedFocus: ["Getting started with your learning journey", "Consider scheduling a coaching session"],
          actionItemsReview: [],
        },
        contextualNudges: enrolledCourses.length > 0 ? [{
          type: 'motivation' as const,
          title: 'Learning Journey',
          content: `You're enrolled in ${enrolledCourses.length} learning path${enrolledCourses.length > 1 ? 's' : ''}. Great time to start exploring the content!`,
          priority: 'low' as const,
        }] : [],
        progressAnalysis: {
          insights: [],
          concerns: [],
          recommendations: enrolledCourses.length === 0 ? ['Start by enrolling in a learning path to begin your development journey.'] : ['Begin engaging with your enrolled courses to track progress.'],
        },
        upcomingSession: progressData.upcomingSession,
        dataStats: {
          sessionNotes: 0,
          assessmentResults: 0,
          developmentPlans: 0,
          enrolledCourses: enrolledCourses.length,
        },
        generatedAt: new Date().toISOString(),
      };

      res.json({ success: true, insights: basicInsights });
    }
  } catch (error) {
    console.error('Error generating learner insights:', error);
    res.status(500).json({ success: false, message: 'Failed to generate insights' });
  }
});

export default router;