import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useParams,
} from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { StrictMode, Suspense } from "react";
import React from "react";
import { Loader2 } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AvatarSessionProvider } from "@/contexts/AvatarSessionContext";

// Loader component for suspense fallback
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

// Helper component to pass route params with proper error handling
const withRouteParams = (Component: React.ComponentType<any>) => {
  return () => {
    const params = useParams();
    return (
      <Suspense fallback={<LoadingFallback />}>
        <Component params={params} />
      </Suspense>
    );
  };
};

// Wrapper for the public skill assessment take page (extracts :token param)
const AssessmentTakeWrapper = () => {
  const { token } = useParams();
  return <SkillAssessmentTake token={token || ""} />;
};

import { ProtectedRoute } from "@/lib/protected-route";
import { AdminProtectedRoute, CompanyAdminProtectedRoute } from "@/lib/admin-protected-route";
import { CoachingCompanyProtectedRoute } from "@/lib/coaching-company-protected-route";

// Import all page components
import AuthPage from "@/pages/auth-page";
import ResetPasswordPage from "@/pages/reset-password";
import ForgotPasswordPage from "@/pages/forgot-password";
import HomePage from "@/pages/home-page";
import CoursesPage from "@/pages/courses-page";
import CourseCreatePage from "@/pages/course-create";
import ContentPage from "@/pages/content";
import CourseDetailsPage from "@/pages/course-details";
import CourseEnrollmentsList from "@/pages/course-enrollments-list";
import WebinarDetailsPage from "@/pages/webinar-details";
import WebinarEnrollmentsList from "@/pages/webinar-enrollments-list";
import AssessmentDetailsPage from "@/pages/assessment-details";
import MicroAssessmentAssignmentPage from "@/pages/micro-assessment-assignment";
import AssessmentAssignmentPage from "@/pages/assessment-assignment";
import AvatarRoleplayPracticePage from "@/pages/avatar-simulator/roleplay/roleplay-page";
import AvatarTestPage from "@/pages/avatar-test-page";
import RecommendedScenariosPage from "@/pages/avatar-simulator/assessment-session/recommended-scenarios-page";
import AssessmentRoleplaySessionPage from "@/pages/avatar-simulator/assessment-session/assessment-roleplay-session-page";
import MicroAssessmentSessionAnalysisPage from "@/pages/avatar-simulator/assessment-session/micro-assessment-session-analysis-page";
import AvatarRoleplayScenariosPage from "@/pages/avatar-simulator/roleplay/roleplay-page";
import SessionAnalysisPage from "@/pages/avatar-simulator/session-analysis/session-analysis-page";
import AssessmentAssignmentsListPage from "@/pages/assessment-assignments-list";
import ExternalAssessmentRedirect from "@/components/assessments/ExternalAssessmentRedirect";
import AssessmentRespondPage from "@/pages/assessment-respond";
import AssessmentReportPage from "@/pages/assessment-report";
import CoachingProfilePage from "@/pages/coaching-profile";
import LearningPathsPage from "@/pages/learning-paths-page";
import { CreateLearningPath } from "@/pages/learning-paths/CreateLearningPath";
import LearningPathDetails from "@/pages/learning-paths/LearningPathDetails";
import PersonalizedLearningPathDetails from "@/pages/personalized-learning-paths/PersonalizedLearningPathDetails";
import EditLearningPathPage from "@/pages/learning-paths/edit";
import CustomizeLearningPath from "@/pages/learning-paths/CustomizeLearningPath";
import LearningPathComponentDetails from "@/pages/LearningPathComponentDetails";
import SkillsPage from "@/pages/skills-page";
import AssessmentsPage from "@/pages/assessments-page";
import LearnerAssessmentsPage from "@/pages/learner-assessments-page";
import MicroAssessmentsPage from "@/pages/micro-assessments-page";
import ThreeSixtyAssessmentsPage from "@/pages/360-assessments-page";
import ExternalAssessmentsPage from "@/pages/external-assessments-page";
import WebinarsPage from "@/pages/webinars-page";
import CoachingPage from "@/pages/coaching/index";
import CoachingCoachesPage from "@/pages/coaching-coaches-page";
import CoachingSessionsPage from "@/pages/coaching-sessions";
import CoachingSessionsRedesigned from "@/pages/coaching-sessions-redesigned";
import CoachingNotesPage from "@/pages/coaching-notes-page";
import CoachingCoacheesPage from "@/pages/coaching-coachees";
import CoachingSessionPage from "@/pages/coaching-session";
import CoachingSessionDetailsPage from "@/pages/coaching-session-details";
import NotesAndActionsPage from "@/pages/coaching/notes-and-actions";
import ActionDetailsPage from "@/pages/coaching/action-details";
import NotFound from "@/pages/not-found";
import UserProfile from "@/pages/user-profile";
import DevelopmentPlanPage from "@/pages/development-plan-page";
import ActivitiesPage from "@/pages/activities-page";
import EmployeeManagementPage from "@/pages/employee-management";
import CompanyManagementPage from "@/pages/company-management";
import EmployeeCohorts from "@/pages/employee-cohorts";
import EmployeeCohortDetails from "@/pages/employee-cohort-details";
import EmployeeDetail from "@/pages/employee-detail";
import RoleManagementPage from "@/pages/role-management";
import CoachingAdmin from "@/pages/coaching-admin";
import CoachCohortsPage from "@/pages/coaching/cohorts";
import CoachCohortDetailsPage from "@/pages/coach-cohort-details";
import EditCoachCohortPage from "@/pages/coaching/edit-cohort";
import AssignCoachesPage from "@/pages/coaching/assign-coaches";
import SkillFrameworkPage from "@/pages/skill-framework-page";
import SkillManagementPage from "@/pages/skill-management";
import SkillAnalyticsPage from "@/pages/skill-analytics";
import MySkillsUnified from "@/pages/my-skills-unified";
import SkillCatalogBrowse from "@/pages/skill-catalog-browse";
import SkillAssessmentCenter from "@/pages/skill-assessment-center";
import SkillCatalogAdmin from "@/pages/admin/skill-catalog-admin";
import RoleSkillMapping from "@/pages/admin/role-skill-mapping";
import SkillGapAnalysisPage from "@/pages/admin/skill-gap-analysis";
import TeamSkillsPage from "@/pages/manager/team-skills";
import SkillAssessmentTake from "@/pages/public/skill-assessment-take";
import RoleDetailsPage from "@/pages/role-details";
import ElearningPage from "@/pages/elearning-page";
import TeamsConfigPage from "@/pages/teams-config";
import EmailTestPage from "@/pages/email-test";
import LomingerImportPage from "@/pages/lominger-import";
import AssessmentInsightsTest from "@/pages/assessment-insights-test";
import AssessmentPdfTest from "@/pages/assessment-pdf-test";
import TestAssessmentReportPage from "@/pages/test-assessment-report";
import RealTimeAssessmentReportPage from "@/pages/realtime-assessment-report";
import UserAssessmentTest from "@/pages/user-assessment-test";
import PdfAnalysisDebug from "@/pages/pdf-analysis-debug";
import AssessmentAnalysisRepositoryPage from "@/pages/assessment-analysis-repository";
import TestDevPaths from "@/test-dev-paths";
import CoachDashboard from "@/pages/coach-dashboard-updated";
import ClientDetailsPage from "@/pages/client-details";
import EngagementDetailsPage from "@/pages/engagement-details";
import InvoiceDetailsPage from "@/pages/invoice-details";
import CoachEngagementsPage from "@/pages/coach-engagements-page";
import CoachClientsPage from "@/pages/coach-clients-page";
import CoachInvoicesPage from "@/pages/coach-invoices-page";
import ProfessionalPaymentGateway from "@/components/payment/professional-payment-gateway";
import EngagementLayout from "@/pages/engagement/engagement-layout";
// import CoachEngagementManagement from "@/pages/coach-engagement-management";
import { DebugFocusAreas } from "@/components/development-plans/debug-focus-areas";
import LearningPage from "@/pages/learning";
import DevelopmentPage from "@/pages/development";
import ReportsPage from "@/pages/reports-page";
import LearnerHomePage from "@/pages/learner-home-page";
import TestUploadPage from "@/pages/test-upload-page";
import MulterTestPage from "@/pages/multer-test-page";
import StandaloneUploadPage from "@/pages/standalone-upload-page";
import TestCalendarPage from "@/pages/test-calendar-page";
import AdminDashboard from "@/pages/admin/admin-dashboard";
import CompanyAdminDashboard from "@/pages/admin/company-admin-dashboard";
import AdminEngagementManagement from "@/pages/admin/engagement-management";
import AdminAssessmentsAssignments from "@/pages/admin-assessment-assignments";
import AdminMicroAssessmentFrameworks from "@/pages/admin-micro-assessment-frameworks";
// Removed unused templates page - not connected to assessment flow
// import AdminMicroAssessmentTemplates from "@/pages/admin-micro-assessment-templates";
import AdminMicroAssessmentConfigs from "@/pages/admin-micro-assessment-configs";
import MicroAssessmentTake from "@/pages/micro-assessment-take";
import MicroAssessmentResults from "@/pages/micro-assessment-results";
import EngagementSetupFlow from "@/pages/EngagementSetupFlow";
import ChrysleysAssessmentStatus from "@/pages/chryselys-assessment-status";
import Admin360AssessmentStatus from "@/pages/admin-360-assessment-status";
import { SessionFeedback } from "@/pages/Feedback";
import AiAssistantPage from "@/pages/ai-assistant-page";
import SimpleAICoachPage from "@/pages/simple-ai-coach";
import DevelopmentPlanDetailsPage from "@/pages/development-plan-page-details";
import GoalDetailsPage from "@/pages/goal-details-page";
import ModernDashboardTest from "@/pages/modern-dashboard-test";
import AdminAvatarScenarioPage from "@/pages/avatar-simulator/admin/scenarios-page";
import TonesPage from "@/pages/avatar-simulator/admin/tones-page";
import PersonasPage from "@/pages/avatar-simulator/admin/personas-page";
import PracticePage from "@/pages/avatar-simulator/practice/page";
import AvatarSelectPage from "@/pages/avatar-simulator/practice/avatar-select/page";
import PreSessionPage from "@/pages/avatar-simulator/practice/pre-session/page";
import SessionPage from "@/pages/avatar-simulator/practice/session/page";
import ResultsPage from "@/pages/avatar-simulator/results/page";
import TablesPage from "@/pages/avatar-simulator/tables/page";
import SessionResultsPage from "@/pages/avatar-simulator/session-results/page";
import OnboardingPage from "@/pages/avatar-simulator/onboarding/page";
import AvatarSimulatorDashboard from "@/pages/avatar-simulator/dashboard/page";
import LearnerInvitedPage from "@/pages/learner-invited-page";
import ViewCoachProfilePage from "@/pages/view-coach-profile";
import { LearnerProtectedRoute } from "./lib/learner-protected-route";
import { CoachProtectedRoute } from "./lib/coach-protected-route";
import CoachingCompanyRegister from "@/pages/coaching-company/register";
import CoachingCompanyDashboard from "@/pages/coaching-company/dashboard";
import CoachInvitationAccept from "@/pages/coach-invitation-accept";
import CompanyCoachDashboard from "@/pages/company-coach-dashboard";
import LandingPage from "@/pages/public/landing-page";
import FeaturesPage from "@/pages/public/features-page";
import PricingPage from "@/pages/public/pricing-page";
import AboutPage from "@/pages/public/about-page";
import ContactPage from "@/pages/public/contact-page";

// Enhanced learner functionality integrated into existing components

// Component to handle default route redirects based on auth status
function DefaultRedirect() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/public" replace />;
  }

  // Redirect authenticated users to their appropriate dashboard
  switch (user.userType) {
    case "learner":
      return <Navigate to="/dashboard" replace />;
    case "coach":
      return <Navigate to="/coach-dashboard" replace />;
    case "admin":
      return <Navigate to="/admin" replace />;
    case "coaching_company":
      return <Navigate to="/coaching-company/dashboard" replace />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
}

function AppRoutes() {
  // Removed debug log

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/public" element={<LandingPage />} />
      <Route path="/public/features" element={<FeaturesPage />} />
      <Route path="/public/pricing" element={<PricingPage />} />
      <Route path="/public/about" element={<AboutPage />} />
      <Route path="/public/contact" element={<ContactPage />} />

      {/* Auth Routes */}
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Enhanced learner features integrated into existing routes */}

      {/* Default route - redirect based on auth status */}
      <Route path="/" element={<DefaultRedirect />} />

      {/* Dashboard route for authenticated users */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <LearnerHomePage />
          </ProtectedRoute>
        }
      />
      {/* Add dashboard route that maps to the learner home page */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <LearnerHomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/learner/invite/:inviteId"
        element={
          <>
            <LearnerInvitedPage />
          </>
        }
      />
      {/* Coaching Company Routes */}
      <Route
        path="/coaching-company/register"
        element={<CoachingCompanyRegister />}
      />
      <Route
        path="/coaching-company/dashboard"
        element={
          <CoachingCompanyProtectedRoute>
            <CoachingCompanyDashboard />
          </CoachingCompanyProtectedRoute>
        }
      />
      <Route
        path="/coaching-company/dashboard/invoices"
        element={
          <CoachingCompanyProtectedRoute>
            <CoachingCompanyDashboard />
          </CoachingCompanyProtectedRoute>
        }
      />
      <Route path="/invite/coach/:token" element={<CoachInvitationAccept />} />

      <Route
        path="/courses"
        element={
          <ProtectedRoute>
            <CoursesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/content/create"
        element={
          <ProtectedRoute>
            <CourseCreatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/content"
        element={
          <ProtectedRoute>
            <ContentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/courses/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(CourseDetailsPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/content/:id/edit"
        element={
          <ProtectedRoute>{withRouteParams(CourseCreatePage)()}</ProtectedRoute>
        }
      />
      <Route
        path="/courses/:id/enrollments"
        element={
          <ProtectedRoute>
            {withRouteParams(CourseEnrollmentsList)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/course-enrollments"
        element={
          <ProtectedRoute>
            <CourseEnrollmentsList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/webinars"
        element={
          <ProtectedRoute>
            <WebinarsPage />
          </ProtectedRoute>
        }
      />
   
      <Route
        path="/webinars/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(WebinarDetailsPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/webinars/:id/enrollments"
        element={
          <ProtectedRoute>
            {withRouteParams(WebinarEnrollmentsList)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/webinar-enrollments"
        element={
          <ProtectedRoute>
            <WebinarEnrollmentsList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessments"
        element={
          <ProtectedRoute>
            <LearnerAssessmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-assessments"
        element={
          <ProtectedRoute>
            <LearnerAssessmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin-assessments"
        element={
          <ProtectedRoute>
            <AssessmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/micro-assessments"
        element={
          <ProtectedRoute>
            <MicroAssessmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/360-assessments"
        element={
          <ProtectedRoute>
            <ThreeSixtyAssessmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/external-assessments"
        element={
          <ProtectedRoute>
            <ExternalAssessmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessments/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(AssessmentDetailsPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessments/:id/assign"
        element={
          <ProtectedRoute>
            {withRouteParams(AssessmentAssignmentsListPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessments/report/:reportId"
        element={
          <ProtectedRoute>
            <AssessmentReportPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessments/realtime-report/:assignmentId"
        element={
          <ProtectedRoute>
            {withRouteParams(RealTimeAssessmentReportPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessment-assignments/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(AssessmentAssignmentPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/micro-assessment-assignments/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(MicroAssessmentAssignmentPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/external-assessment/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(ExternalAssessmentRedirect)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching"
        element={
          <ProtectedRoute>
            <CoachingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/coaches"
        element={
          <ProtectedRoute>
            <CoachingCoachesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/profile/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(CoachingProfilePage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/schedule/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(CoachingSessionsPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/feedback"
        element={
          <ProtectedRoute>
            <SessionFeedback />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/sessions"
        element={
          <ProtectedRoute>
            <CoachingSessionsRedesigned />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/coachees"
        element={
          <ProtectedRoute>
            <CoachingCoacheesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/sessions/:sessionId"
        element={
          <ProtectedRoute>
            {withRouteParams(CoachingSessionDetailsPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/sessions/:sessionId/meeting"
        element={
          <ProtectedRoute>
            {withRouteParams(CoachingSessionPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching-session-details/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(CoachingSessionDetailsPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/notes-and-actions"
        element={
          <ProtectedRoute>
            <NotesAndActionsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/actions/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(ActionDetailsPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/notes"
        element={
          <ProtectedRoute>
            <LearnerProtectedRoute>
              <NotesAndActionsPage />
            </LearnerProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/notes"
        element={
          <ProtectedRoute>
            <CoachingNotesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/learning-paths"
        element={
          <ProtectedRoute>
            <LearningPathsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/learning-paths/create"
        element={
          <ProtectedRoute>
            <CreateLearningPath />
          </ProtectedRoute>
        }
      />
      <Route
        path="/learning-paths/edit/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(EditLearningPathPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/learning-paths/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(LearningPathDetails)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/learning-paths/:pathId/customize"
        element={
          <ProtectedRoute>
            {withRouteParams(CustomizeLearningPath)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/personalized-learning-paths/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(PersonalizedLearningPathDetails)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/learning-path/component/:pathId/:componentIndex"
        element={
          <ProtectedRoute>
            <LearningPathComponentDetails />
          </ProtectedRoute>
        }
      />

      <Route
        path="/skills"
        element={
          <ProtectedRoute>
            <SkillsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/skill-framework"
        element={
          <ProtectedRoute>
            <SkillFrameworkPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/skill-management"
        element={
          <ProtectedRoute>
            <SkillManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/skill-analytics"
        element={
          <ProtectedRoute>
            <SkillAnalyticsPage />
          </ProtectedRoute>
        }
      />

      {/* Skill Framework Core Routes */}
      <Route
        path="/skills-unified"
        element={
          <ProtectedRoute>
            <MySkillsUnified />
          </ProtectedRoute>
        }
      />
      <Route
        path="/skill-catalog"
        element={
          <ProtectedRoute>
            <SkillCatalogBrowse />
          </ProtectedRoute>
        }
      />
      <Route
        path="/skill-assessment-center"
        element={
          <ProtectedRoute>
            <SkillAssessmentCenter />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/skill-catalog"
        element={
          <ProtectedRoute>
            <SkillCatalogAdmin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/role-skill-mapping"
        element={
          <ProtectedRoute>
            <RoleSkillMapping />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/skill-gap-analysis"
        element={
          <ProtectedRoute>
            <SkillGapAnalysisPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/manager/team-skills"
        element={
          <ProtectedRoute>
            <TeamSkillsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessment/take/:token"
        element={<AssessmentTakeWrapper />}
      />

      <Route
        path="/user-profile"
        element={
          <ProtectedRoute>
            <UserProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile/:id"
        element={
          <ProtectedRoute>{withRouteParams(UserProfile)()}</ProtectedRoute>
        }
      />
      <Route
        path="/development-plan"
        element={
          <ProtectedRoute>
            <DevelopmentPlanPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/development-plan/:id"
        element={
          <ProtectedRoute>
            <DevelopmentPlanDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/goal/:goalId"
        element={
          <ProtectedRoute>
            <GoalDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/activities"
        element={
          <ProtectedRoute>
            <ActivitiesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/elearning"
        element={
          <ProtectedRoute>
            <ElearningPage />
          </ProtectedRoute>
        }
      />

      {/* Main Learning and Development Pages */}
      <Route
        path="/learning"
        element={
          <ProtectedRoute>
            <LearningPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/development"
        element={
          <ProtectedRoute>
            <DevelopmentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/development/assessment-analysis"
        element={
          <ProtectedRoute>
            <AssessmentAnalysisRepositoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-assistant"
        element={
          <ProtectedRoute>
            <AiAssistantPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/simple-ai-coach"
        element={
          <ProtectedRoute>
            <SimpleAICoachPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <ReportsPage />
          </ProtectedRoute>
        }
      />

      {/* Coach Routes */}
      <Route
        path="/coach-dashboard"
        element={
          <CoachProtectedRoute>
            <CoachDashboard />
          </CoachProtectedRoute>
        }
      />
      <Route
        path="/coach-dashboard/invoices"
        element={
          <CoachProtectedRoute>
            <CoachDashboard />
          </CoachProtectedRoute>
        }
      />
      <Route
        path="/company-coach-dashboard"
        element={
          <>
            <CoachProtectedRoute>
              <CompanyCoachDashboard />
            </CoachProtectedRoute>
          </>
        }
      />
      {/* New Engagement Management Hub */}
      <Route
        path="/engagement-hub"
        element={
          <ProtectedRoute>
            <EngagementLayout />
          </ProtectedRoute>
        }
      />
      {/* Coach Engagement Detail Pages */}
      <Route
        path="/client-details/:id"
        element={
          <ProtectedRoute>
            <ClientDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/engagement-details/:id"
        element={
          <ProtectedRoute>
            <EngagementDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/invoice-details/:id"
        element={
          <ProtectedRoute>
            <InvoiceDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching-company/dashboard/invoice-details/:id"
        element={
          <ProtectedRoute>
            <InvoiceDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coach-dashboard/invoice-details/:id"
        element={
          <ProtectedRoute>
            <InvoiceDetailsPage />
          </ProtectedRoute>
        }
      />
      {/* Coach engagements route removed - now integrated into coach dashboard */}
      {/* Coach Routes */}
      <Route
        path="/coach-profile"
        element={
          <ProtectedRoute>
            <CoachingProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coach/engagement-setup"
        element={
          <>
            <CoachProtectedRoute>
              <EngagementSetupFlow />
            </CoachProtectedRoute>
          </>
        }
      />
      <Route
        path="/coach/engagements"
        element={
          <>
            <CoachProtectedRoute>
              <CoachEngagementsPage />
            </CoachProtectedRoute>
          </>
        }
      />
      <Route
        path="/coach/clients"
        element={
          <>
            <CoachProtectedRoute>
              <CoachClientsPage />
            </CoachProtectedRoute>
          </>
        }
      />
      <Route
        path="/coach/invoices"
        element={
          <>
            <CoachProtectedRoute>
              <CoachInvoicesPage />
            </CoachProtectedRoute>
          </>
        }
      />
      <Route
        path="/coach/payment-gateway"
        element={
          <>
            <CoachProtectedRoute>
              <ProfessionalPaymentGateway userType="coach" />
            </CoachProtectedRoute>
          </>
        }
      />
      <Route
        path="/view/coach/:id"
        element={
          <>
            <ViewCoachProfilePage />
          </>
        }
      />
      {/* Modern Dashboard Test Route */}
      <Route
        path="/modern-dashboard"
        element={
          <ProtectedRoute>
            <ModernDashboardTest />
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute>
            <AdminProtectedRoute>
              <AdminDashboard />
            </AdminProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminProtectedRoute>
              <AdminDashboard />
            </AdminProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/company"
        element={
          <ProtectedRoute>
            <CompanyAdminProtectedRoute>
              <CompanyAdminDashboard />
            </CompanyAdminProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/engagement-management"
        element={
          <ProtectedRoute>
            <AdminProtectedRoute>
              <AdminEngagementManagement />
            </AdminProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/employees"
        element={
          <ProtectedRoute>
            <AdminProtectedRoute>
              <EmployeeManagementPage />
            </AdminProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/coaching-companies"
        element={
          <ProtectedRoute>
            <AdminProtectedRoute>
              <CompanyManagementPage />
            </AdminProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/employees/:id"
        element={
          <ProtectedRoute>{withRouteParams(EmployeeDetail)()}</ProtectedRoute>
        }
      />
      <Route
        path="/admin/roles"
        element={
          <ProtectedRoute>
            <RoleManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/roles/:id"
        element={
          <ProtectedRoute>{withRouteParams(RoleDetailsPage)()}</ProtectedRoute>
        }
      />
      <Route
        path="/admin-assessment-assignments"
        element={
          <ProtectedRoute>
            <AdminAssessmentsAssignments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/micro-assessment/frameworks"
        element={
          <ProtectedRoute>
            <AdminProtectedRoute>
              <AdminMicroAssessmentFrameworks />
            </AdminProtectedRoute>
          </ProtectedRoute>
        }
      />
      {/* Removed unused templates route - not connected to assessment flow
      <Route
        path="/admin/micro-assessment/templates"
        element={
          <ProtectedRoute>
            <AdminProtectedRoute>
              <AdminMicroAssessmentTemplates />
            </AdminProtectedRoute>
          </ProtectedRoute>
        }
      />
      */}
      <Route
        path="/admin/micro-assessment/configs"
        element={
          <ProtectedRoute>
            <AdminProtectedRoute>
              <AdminMicroAssessmentConfigs />
            </AdminProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/micro-assessment/take/:id"
        element={
          <ProtectedRoute>
            <MicroAssessmentTake />
          </ProtectedRoute>
        }
      />
      <Route
        path="/micro-assessment/results/:assessmentId"
        element={
          <ProtectedRoute>
            <MicroAssessmentResults />
          </ProtectedRoute>
        }
      />
      <Route
        path="/chryselys-assessment-status"
        element={
          <ProtectedRoute>
            <ChrysleysAssessmentStatus />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin-360-assessment-status"
        element={
          <ProtectedRoute>
            <Admin360AssessmentStatus />
          </ProtectedRoute>
        }
      />
      <Route
        path="/employee-cohorts/create"
        element={
          <ProtectedRoute>
            <EmployeeCohorts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/employee-cohorts/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(EmployeeCohortDetails)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/employee-cohorts"
        element={
          <ProtectedRoute>
            <EmployeeCohorts />
          </ProtectedRoute>
        }
      />

      {/* Coaching Admin Routes */}
      <Route
        path="/coaching-admin"
        element={
          <ProtectedRoute>
            <CoachingAdmin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/admin"
        element={
          <ProtectedRoute>
            <CoachingAdmin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/cohorts"
        element={
          <ProtectedRoute>
            <CoachCohortsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/cohorts/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(CoachCohortDetailsPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/cohorts/edit/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(EditCoachCohortPage)()}
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching/cohorts/assign/:id"
        element={
          <ProtectedRoute>
            {withRouteParams(AssignCoachesPage)()}
          </ProtectedRoute>
        }
      />

      {/* Configuration Routes */}
      <Route
        path="/teams-config"
        element={
          <ProtectedRoute>
            <TeamsConfigPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/email-test"
        element={
          <ProtectedRoute>
            <EmailTestPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/lominger-import"
        element={
          <ProtectedRoute>
            <LomingerImportPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessment-insights-test"
        element={
          <ProtectedRoute>
            <AssessmentInsightsTest />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessment-pdf-test"
        element={
          <ProtectedRoute>
            <AssessmentPdfTest />
          </ProtectedRoute>
        }
      />
      <Route
        path="/test-assessment-report"
        element={
          <ProtectedRoute>
            <TestAssessmentReportPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user-assessment-test"
        element={
          <ProtectedRoute>
            <UserAssessmentTest />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pdf-analysis-debug"
        element={
          <ProtectedRoute>
            <PdfAnalysisDebug />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessment-analysis"
        element={
          <ProtectedRoute>
            <AssessmentAnalysisRepositoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/test-dev-paths"
        element={
          <ProtectedRoute>
            <TestDevPaths />
          </ProtectedRoute>
        }
      />
      <Route
        path="/debug-focus-areas"
        element={
          <ProtectedRoute>
            <DebugFocusAreas />
          </ProtectedRoute>
        }
      />
      <Route
        path="/test-upload"
        element={
          <ProtectedRoute>
            <TestUploadPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/multer-test"
        element={
          <ProtectedRoute>
            <MulterTestPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/standalone-upload"
        element={
          <ProtectedRoute>
            <StandaloneUploadPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/test-calendar"
        element={
          <ProtectedRoute>
            <TestCalendarPage />
          </ProtectedRoute>
        }
      />

      {/* Assessment Respondent Route (Not Protected) */}
      <Route
        path="/respond/:token"
        element={withRouteParams(AssessmentRespondPage)()}
      />
      <Route
        path="/avatar"
        element={
          <ProtectedRoute>
            <AvatarSimulatorDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/avatar/scenarios"
        element={
          <ProtectedRoute>
            <AdminAvatarScenarioPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/avatar/personas"
        element={
          <ProtectedRoute>
            <PersonasPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/avatar/tones"
        element={
          <ProtectedRoute>
            <TonesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatar/dashboard"
        element={
          <ProtectedRoute>
            {/* <AvatarSimulatorDashboard /> */}
            <PracticePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/avatar/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/avatar/practice"
        element={
          <ProtectedRoute>
            <PracticePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatar/roleplay"
        element={
          <ProtectedRoute>
            <AvatarRoleplayScenariosPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatar/session-analysis"
        element={
          <ProtectedRoute>
            <SessionAnalysisPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatar/roleplay/practice"
        element={
          <ProtectedRoute>
            <AvatarRoleplayPracticePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatar/recommended-scenarios/:id"
        element={
          <ProtectedRoute>
            <RecommendedScenariosPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/micro-assessment-roleplay-session"
        element={
          <ProtectedRoute>
            <AssessmentRoleplaySessionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/micro-assessment-session-analysis"
        element={
          <ProtectedRoute>
            <MicroAssessmentSessionAnalysisPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatar/practice/avatar-select"
        element={
          <ProtectedRoute>
            <AvatarSelectPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatar/practice/pre-session"
        element={
          <ProtectedRoute>
            <AvatarSessionProvider>
              <PreSessionPage />
            </AvatarSessionProvider>
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatar/practice/session"
        element={
          <ProtectedRoute>
            <AvatarSessionProvider>
              <SessionPage />
            </AvatarSessionProvider>
          </ProtectedRoute>
        }
      />

      <Route
        path="/avatar/results"
        element={
          <ProtectedRoute>
            <ResultsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/avatar/session-results"
        element={
          <ProtectedRoute>
            <SessionResultsPage />
          </ProtectedRoute>
        }
      />
      {/* <Route path="/avatar/session-results/error" element={<SessionResultsError />} /> */}

      <Route path="/avatar/tables" element={<TablesPage />} />
      <Route path="/avatar-test" element={<AvatarTestPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

// Error boundary component to catch auth-related errors
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught by error boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-red-50">
          <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center">
            <h2 className="text-2xl font-bold text-red-600 mb-4">
              Something went wrong
            </h2>
            <p className="text-gray-700 mb-4">
              {this.state.error?.message || "An unknown error occurred"}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = "/auth"; // Redirect to auth page to reset state
              }}
              className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
import { ThemeProvider } from "@/components/theme-provider";

function App() {
  return (
    <StrictMode>
      <TooltipProvider>
        <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
          <QueryClientProvider client={queryClient}>
            <Router>
              <ErrorBoundary>
                <AuthProvider>
                  <Suspense fallback={<LoadingFallback />}>
                    <AppRoutes />
                  </Suspense>
                  <Toaster />
                </AuthProvider>
              </ErrorBoundary>
            </Router>
          </QueryClientProvider>
        </ThemeProvider>
      </TooltipProvider>
    </StrictMode>
  );
}

export default App;
