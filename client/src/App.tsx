import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { Switch, Route } from "wouter";
import { AuthProvider } from "@/hooks/use-auth";
import { StrictMode } from "react";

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
import CoachingAdmin from "@/pages/coaching-admin";
import CoachCohortDetails from "@/pages/coach-cohort-details";
import SkillFrameworkPage from "@/pages/skill-framework-page";
import SkillManagementPage from "@/pages/skill-management";
import SkillAnalyticsPage from "@/pages/skill-analytics";

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <Route path="/" component={HomePage} />
      <Route path="/courses" component={CoursesPage} />
      <Route path="/courses/:id">
        {params => <CourseDetailsPage params={params} />}
      </Route>
      <Route path="/webinars" component={WebinarsPage} />
      <Route path="/webinars/:id">
        {params => <WebinarDetailsPage params={params} />}
      </Route>
      <Route path="/assessments" component={AssessmentsPage} />
      <Route path="/assessments/:id">
        {params => <AssessmentDetailsPage params={params} />}
      </Route>
      <Route path="/coaching" component={CoachingPage} />
      <Route path="/coaching/profile/:id">
        {params => <CoachingProfilePage params={params} />}
      </Route>
      <Route path="/learning-paths" component={LearningPathsPage} />
      <Route path="/learning-paths/create" component={CreateLearningPath} />
      <Route path="/learning-paths/:id">
        {params => <LearningPathDetails params={params} />}
      </Route>
      <Route path="/skills" component={SkillsPage} />
      <Route path="/skill-framework" component={SkillFrameworkPage} />
      <Route path="/skill-management" component={SkillManagementPage} />
      <Route path="/skill-analytics" component={SkillAnalyticsPage} />
      <Route path="/user-profile" component={UserProfile} />

      {/* Admin Routes */}
      <Route path="/admin/employees" component={EmployeeManagementPage} />
      <Route path="/admin/employees/:id">
        {params => <EmployeeDetail params={params} />}
      </Route>
      <Route path="/employee-cohorts/create" component={EmployeeCohorts} />
      <Route path="/employee-cohorts/:id">
        {params => <EmployeeCohortDetails params={params} />}
      </Route>
      <Route path="/employee-cohorts" component={EmployeeCohorts} />
      <Route path="/admin/coaching" component={CoachingAdmin} />
      <Route path="/admin/coaching/cohorts" component={CoachingAdmin} />
      <Route path="/admin/coaching/profile/:id">
        {params => <CoachingProfilePage params={params} />}
      </Route>
      <Route path="/admin/coaching/cohorts/:id">
        {params => <CoachCohortDetails params={params} />}
      </Route>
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