import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { Switch, Route } from "wouter";
import { AuthProvider } from "@/hooks/use-auth";
import { StrictMode } from "react";
import { ProtectedRoute } from "@/lib/protected-route";

// Import all page components
import AuthPage from "@/pages/auth-page";
import HomePage from "@/pages/home-page";
import CoursesPage from "@/pages/courses-page";
import CourseDetailsPage from "@/pages/course-details";
import WebinarDetailsPage from "@/pages/webinar-details";
import AssessmentDetailsPage from "@/pages/assessment-details";
import CoachingProfilePage from "@/pages/coaching-profile";
import LearningPathsPage from "@/pages/learning-paths-page";
import { CreateLearningPath } from "@/pages/learning-paths/CreateLearningPath";
import LearningPathDetails from "@/pages/learning-paths/[id]";
import SkillsPage from "@/pages/skills-page";
import AssessmentsPage from "@/pages/assessments-page";
import WebinarsPage from "@/pages/webinars-page";
import CoachingPage from "@/pages/coaching-page";
import NotFound from "@/pages/not-found";
import UserProfile from "@/pages/user-profile";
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

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <ProtectedRoute path="/" component={HomePage} />
      <ProtectedRoute path="/courses" component={CoursesPage} />
      <Route 
        path="/courses/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <CourseDetailsPage params={params} />
          </ProtectedRoute>
        )}
      />
      <ProtectedRoute path="/webinars" component={WebinarsPage} />
      <Route 
        path="/webinars/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <WebinarDetailsPage params={params} />
          </ProtectedRoute>
        )}
      />
      <ProtectedRoute path="/assessments" component={AssessmentsPage} />
      <Route 
        path="/assessments/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <AssessmentDetailsPage params={params} />
          </ProtectedRoute>
        )}
      />
      <ProtectedRoute path="/coaching" component={CoachingPage} />
      <Route 
        path="/coaching/profile/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <CoachingProfilePage params={params} />
          </ProtectedRoute>
        )}
      />
      <ProtectedRoute path="/learning-paths" component={LearningPathsPage} />
      <ProtectedRoute path="/learning-paths/create" component={CreateLearningPath} />
      <ProtectedRoute path="/learning-paths/:id" component={LearningPathDetails} />
      <ProtectedRoute path="/skills" component={SkillsPage} />
      <ProtectedRoute path="/skill-framework" component={SkillFrameworkPage} />
      <ProtectedRoute path="/skill-management" component={SkillManagementPage} />
      <ProtectedRoute path="/skill-analytics" component={SkillAnalyticsPage} />
      <ProtectedRoute path="/user-profile" component={UserProfile} />

      {/* Admin Routes */}
      <ProtectedRoute path="/admin/employees" component={EmployeeManagementPage} />
      <Route 
        path="/admin/employees/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <EmployeeDetail params={params} />
          </ProtectedRoute>
        )}
      />
      <ProtectedRoute path="/admin/roles" component={RoleManagementPage} />
      <Route 
        path="/admin/roles/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <RoleDetailsPage params={params} />
          </ProtectedRoute>
        )}
      />
      <ProtectedRoute path="/employee-cohorts/create" component={EmployeeCohorts} />
      <Route 
        path="/employee-cohorts/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <EmployeeCohortDetails params={params} />
          </ProtectedRoute>
        )}
      />
      <ProtectedRoute path="/employee-cohorts" component={EmployeeCohorts} />

      {/* Coaching Admin Routes */}
      <ProtectedRoute path="/coaching-admin" component={CoachingAdmin} />
      <ProtectedRoute path="/coaching/cohorts" component={CoachCohortsPage} />
      <Route 
        path="/coaching/cohorts/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <CoachCohortDetailsPage params={params} />
          </ProtectedRoute>
        )}
      />
      <Route 
        path="/coaching/cohorts/edit/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <EditCoachCohortPage params={params} />
          </ProtectedRoute>
        )}
      />
      <Route 
        path="/coaching/cohorts/assign/:id" 
        component={({ params }) => (
          <ProtectedRoute>
            <AssignCoachesPage params={params} />
          </ProtectedRoute>
        )}
      />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Router />
          <Toaster />
        </AuthProvider>
      </QueryClientProvider>
    </StrictMode>
  );
}

export default App;