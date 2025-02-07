import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { Switch, Route } from "wouter";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";

import AuthPage from "@/pages/auth-page";
import HomePage from "@/pages/home-page";
import CoursesPage from "@/pages/courses-page";
import CourseDetailsPage from "@/pages/course-details";
import LearningPathsPage from "@/pages/learning-paths-page";
import { CreateLearningPath } from "@/pages/learning-paths/CreateLearningPath";
import LearningPathDetails from "@/pages/learning-paths/[id]";
import SkillsPage from "@/pages/skills-page";
import AssessmentsPage from "@/pages/assessments-page";
import WebinarsPage from "@/pages/webinars-page";
import CoachingPage from "@/pages/coaching-page";
import NotFound from "@/pages/not-found";
import CoachingAdminPage from "@/pages/coaching-admin";
import CohortDetailsPage from "@/pages/cohort-details";
import EmployeeManagementPage from "@/pages/employee-management";
import EmployeeCohortsPage from "@/pages/employee-cohorts";
import EmployeeCohortDetailsPage from "@/pages/employee-cohort-details";
import EmployeeDetailPage from "@/pages/employee-detail";
import EmployeeProfilePage from "@/pages/employee-profile";
import UserProfilePage from "@/pages/user-profile";

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <ProtectedRoute path="/" component={HomePage} />
      <ProtectedRoute path="/courses" component={CoursesPage} />
      <ProtectedRoute path="/courses/:id" component={CourseDetailsPage} />
      <ProtectedRoute path="/learning-paths" component={LearningPathsPage} />
      <ProtectedRoute path="/learning-paths/create" component={CreateLearningPath} />
      <ProtectedRoute path="/learning-paths/:id" component={LearningPathDetails} />
      <ProtectedRoute path="/skills" component={SkillsPage} />
      <ProtectedRoute path="/assessments" component={AssessmentsPage} />
      <ProtectedRoute path="/webinars" component={WebinarsPage} />
      <ProtectedRoute path="/coaching" component={CoachingPage} />
      <ProtectedRoute path="/coaching/admin" component={CoachingAdminPage} />
      <ProtectedRoute path="/coaching/cohorts/:id" component={CohortDetailsPage} />
      <ProtectedRoute path="/cohorts/:id" component={CohortDetailsPage} />
      <ProtectedRoute path="/admin/employees" component={EmployeeManagementPage} />
      <ProtectedRoute path="/employee-cohorts" component={EmployeeCohortsPage} />
      <ProtectedRoute path="/employee-cohorts/:id" component={EmployeeCohortDetailsPage} />
      <ProtectedRoute path="/employees/:id" component={EmployeeDetailPage} />
      <ProtectedRoute path="/employee-profile" component={EmployeeProfilePage} />
      <ProtectedRoute path="/user-profile" component={UserProfilePage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;