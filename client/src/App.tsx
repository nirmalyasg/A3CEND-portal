import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { Route, useRoute, Router as WouterRouter } from "wouter";
import { AuthProvider } from "@/hooks/use-auth";
import { StrictMode } from "react";

// Helper component to pass route params
const withRouteParams = (Component: React.ComponentType<any>) => {
  return (params: any) => {
    return <Component params={params} />;
  };
};
import { ProtectedRoute } from "@/lib/protected-route";

// Import all page components
import AuthPage from "@/pages/auth-page";
import HomePage from "@/pages/home-page";
import CoursesPage from "@/pages/courses-page";
import CourseDetailsPage from "@/pages/course-details";
import WebinarDetailsPage from "@/pages/webinar-details";
import AssessmentDetailsPage from "@/pages/assessment-details";
import AssessmentAssignmentPage from "@/pages/assessment-assignment";
import AssessmentAssignmentsListPage from "@/pages/assessment-assignments-list";
import AssessmentRespondPage from "@/pages/assessment-respond";
import AssessmentReportPage from "@/pages/assessment-report";
import CoachingProfilePage from "@/pages/coaching-profile";
import LearningPathsPage from "@/pages/learning-paths-page";
import { CreateLearningPath } from "@/pages/learning-paths/CreateLearningPath";
import LearningPathDetails from "@/pages/learning-paths/LearningPathDetails";
import EditLearningPathPage from "@/pages/learning-paths/edit";
import SkillsPage from "@/pages/skills-page";
import AssessmentsPage from "@/pages/assessments-page";
import WebinarsPage from "@/pages/webinars-page";
import CoachingPage from "@/pages/coaching-page";
import CoachingSessionsPage from "@/pages/coaching-sessions";
import CoachingSessionPage from "@/pages/coaching-session";
import NotesAndActionsPage from "@/pages/coaching/notes-and-actions";
import NotFound from "@/pages/not-found";
import UserProfile from "@/pages/user-profile";
import DevelopmentPlanPage from "@/pages/development-plan-page";
import EmployeeManagementPage from "@/pages/employee-management";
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
import AssessmentAnalysisPage from "@/pages/assessment-analysis";
import TestDevPaths from "@/test-dev-paths";
import CoachDashboard from "@/pages/coach-dashboard";

function AppRoutes() {
  console.log("AppRoutes rendering"); // Debug log

  return (
    <>
      {/* Auth Routes */}
      <Route path="/auth">{() => <AuthPage />}</Route>
      
      {/* Main Routes - Protected */}
      <Route path="/">{() => 
        <ProtectedRoute>
          <HomePage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/courses">{() => 
        <ProtectedRoute>
          <CoursesPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/courses/:id">{(params) => 
        <ProtectedRoute>
          <CourseDetailsPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/webinars">{() => 
        <ProtectedRoute>
          <WebinarsPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/webinars/:id">{(params) => 
        <ProtectedRoute>
          <WebinarDetailsPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/assessments">{() => 
        <ProtectedRoute>
          <AssessmentsPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/assessments/:id">{(params) => 
        <ProtectedRoute>
          <AssessmentDetailsPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/assessments/:id/assign">{(params) => 
        <ProtectedRoute>
          <AssessmentAssignmentsListPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/assessments/report/:reportId">{(params) => 
        <ProtectedRoute>
          <AssessmentReportPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/assessments/realtime-report/:assignmentId">{(params) => 
        <ProtectedRoute>
          <RealTimeAssessmentReportPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/assessment-assignments/:id">{(params) => 
        <ProtectedRoute>
          <AssessmentAssignmentPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/coaching">{() => 
        <ProtectedRoute>
          <CoachingPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/coaching/profile/:id">{(params) => 
        <ProtectedRoute>
          <CoachingProfilePage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/coaching/sessions">{() => 
        <ProtectedRoute>
          <CoachingSessionsPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/coaching/sessions/:sessionId">{(params) => 
        <ProtectedRoute>
          <CoachingSessionPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/coaching/notes-and-actions">{() => 
        <ProtectedRoute>
          <NotesAndActionsPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/learning-paths">{() => 
        <ProtectedRoute>
          <LearningPathsPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/learning-paths/create">{() => 
        <ProtectedRoute>
          <CreateLearningPath />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/learning-paths/edit/:id">{(params) => 
        <ProtectedRoute>
          <EditLearningPathPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/learning-paths/:id">{(params) => 
        <ProtectedRoute>
          <LearningPathDetails params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/skills">{() => 
        <ProtectedRoute>
          <SkillsPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/skill-framework">{() => 
        <ProtectedRoute>
          <SkillFrameworkPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/skill-management">{() => 
        <ProtectedRoute>
          <SkillManagementPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/skill-analytics">{() => 
        <ProtectedRoute>
          <SkillAnalyticsPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/user-profile">{() => 
        <ProtectedRoute>
          <UserProfile />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/profile/:id">{(params) => 
        <ProtectedRoute>
          <UserProfile params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/development-plan">{() => 
        <ProtectedRoute>
          <DevelopmentPlanPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/elearning">{() => 
        <ProtectedRoute>
          <ElearningPage />
        </ProtectedRoute>
      }</Route>
      
      {/* Coach Routes */}
      <Route path="/coach/dashboard">{() => 
        <ProtectedRoute>
          <CoachDashboard />
        </ProtectedRoute>
      }</Route>

      {/* Admin Routes */}
      <Route path="/admin/employees">{() => 
        <ProtectedRoute>
          <EmployeeManagementPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/admin/employees/:id">{(params) => 
        <ProtectedRoute>
          <EmployeeDetail params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/admin/roles">{() => 
        <ProtectedRoute>
          <RoleManagementPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/admin/roles/:id">{(params) => 
        <ProtectedRoute>
          <RoleDetailsPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/employee-cohorts/create">{() => 
        <ProtectedRoute>
          <EmployeeCohorts />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/employee-cohorts/:id">{(params) => 
        <ProtectedRoute>
          <EmployeeCohortDetails params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/employee-cohorts">{() => 
        <ProtectedRoute>
          <EmployeeCohorts />
        </ProtectedRoute>
      }</Route>

      {/* Coaching Admin Routes */}
      <Route path="/coaching-admin">{() => 
        <ProtectedRoute>
          <CoachingAdmin />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/coaching/cohorts">{() => 
        <ProtectedRoute>
          <CoachCohortsPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/coaching/cohorts/:id">{(params) => 
        <ProtectedRoute>
          <CoachCohortDetailsPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/coaching/cohorts/edit/:id">{(params) => 
        <ProtectedRoute>
          <EditCoachCohortPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/coaching/cohorts/assign/:id">{(params) => 
        <ProtectedRoute>
          <AssignCoachesPage params={params} />
        </ProtectedRoute>
      }</Route>
      
      {/* Configuration Routes */}
      <Route path="/teams-config">{() => 
        <ProtectedRoute>
          <TeamsConfigPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/email-test">{() => 
        <ProtectedRoute>
          <EmailTestPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/lominger-import">{() => 
        <ProtectedRoute>
          <LomingerImportPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/assessment-insights-test">{() => 
        <ProtectedRoute>
          <AssessmentInsightsTest />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/assessment-pdf-test">{() => 
        <ProtectedRoute>
          <AssessmentPdfTest />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/test-assessment-report">{() => 
        <ProtectedRoute>
          <TestAssessmentReportPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/user-assessment-test">{() => 
        <ProtectedRoute>
          <UserAssessmentTest />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/pdf-analysis-debug">{() => 
        <ProtectedRoute>
          <PdfAnalysisDebug />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/assessment-analysis">{() => 
        <ProtectedRoute>
          <AssessmentAnalysisPage />
        </ProtectedRoute>
      }</Route>
      
      <Route path="/test-dev-paths">{() => 
        <ProtectedRoute>
          <TestDevPaths />
        </ProtectedRoute>
      }</Route>
      
      {/* Assessment Respondent Route (Not Protected) */}
      <Route path="/respond/:token">{(params) => <AssessmentRespondPage params={params} />}</Route>

      <Route path="*">{() => <NotFound />}</Route>
    </>
  );
}

function App() {
  console.log("App component rendering"); // Debug log

  return (
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <WouterRouter>
            <AppRoutes />
            <Toaster />
          </WouterRouter>
        </AuthProvider>
      </QueryClientProvider>
    </StrictMode>
  );
}

export default App;