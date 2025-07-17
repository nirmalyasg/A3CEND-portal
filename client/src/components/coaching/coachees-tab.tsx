import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Grid } from "@/components/ui/grid";
import AssignedCoacheesList, { CoacheeDetails } from "./assigned-coachees-list";
import CoacheeSessionsList from "./coachee-sessions-list";
import { User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { NotesAndActions } from "@/pages/coaching/notes-and-actions";
import { CourseCards } from "@/pages/courses-page";
import {
  Navigate,
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { createCoachNavSections } from "@/pages/coach-dashboard-updated";
import { AssessmentsAssignedToCoachees } from "@/pages/admin-assessment-assignments.tsx";
import { AssessmentReportLibrary } from "@/pages/assessment-analysis.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  User as UserIcon, 
  Target, 
  FileText, 
  Calendar, 
  BookOpen, 
  ClipboardList, 
  FolderOpen,
  ArrowLeft,
  Users,
  Clock
} from "lucide-react";
interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface CoachLearnerAssignment {
  id: number;
  coachId: number;
  learnerId: number;
  assignedById: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  learner?: User;
}

interface CoachProfile {
  id: number;
  name: string;
  email: string;
  bio: string;
  briefProfile: string | null;
  linkedinProfile: string | null;
  expertiseAreas: string[] | null;
  languages: string[] | null;
  location: string;
  profileImage: string | null;
  availability: any;
  isActive: boolean;
  userId: number;
}

interface CoachSession {
  id: number;
  coachId: number;
  userId: number;
  topic: string;
  description: string;
  scheduledAt: string;
  duration: number;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  learner?: {
    id: number;
    name: string;
    email?: string;
    profileImage?: string;
  };
  learnerName?: string;
}

interface CoacheesTabProps {
  coachProfile: CoachProfile | null;
  coachSessions: CoachSession[] | null;
}

export default function CoacheesTab({
  coachProfile,
  coachSessions,
}: CoacheesTabProps) {
  const [searchParams, setSearchParams] = useSearchParams();

  // If coach profile isn't loaded, we can't get the coach ID
  if (!coachProfile) {
    return <div>Loading coach profile...</div>;
  }

  // State for the selected learner
  const [selectedLearnerId, setSelectedLearnerId] = useState<
    number | undefined
  >(undefined);

  // Fetch the coach's assigned learners
  const {
    data: assignmentsResponse,
    isLoading: assignmentsLoading,
    error: assignmentsError,
  } = useQuery<ApiResponse<CoachLearnerAssignment[]>>({
    queryKey: [`/api/coaches/${coachProfile.id}/assigned-learners`],
    enabled: !!coachProfile.id,
  });

  // Extract the assignments data
  const assignments = assignmentsResponse?.success
    ? assignmentsResponse.data
    : [];

  // Handle selecting a specific learner
  const handleSelectLearner = (learnerId: number) => {
    setSearchParams((prevSearchParams) => {
      prevSearchParams.set("learner", learnerId.toString());
      return prevSearchParams;
    });
    setSelectedLearnerId(
      learnerId === selectedLearnerId ? undefined : learnerId,
    );
  };

  // Get the selected learner name for display
  const selectedLearnerName = selectedLearnerId
    ? assignments.find((a) => a.learnerId === selectedLearnerId)?.learner
        ?.displayName
    : undefined;
  const section = searchParams.get("section");
  const learner = searchParams.get("learner");

  // Scroll into view when `section` changes
  useEffect(() => {
    if (section) {
      const el = document.getElementById(section);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    setSelectedLearnerId(learner ? parseInt(learner, 10) : undefined);
  }, [section, learner]);
  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {selectedLearnerName
              ? `Coachee: ${selectedLearnerName}`
              : "My Coachees"}
          </h1>
          <p className="text-muted-foreground">
            {selectedLearnerName
              ? `Complete coaching overview for ${selectedLearnerName}`
              : "View and manage your assigned coachees and their coaching sessions."}
          </p>
        </div>

        {selectedLearnerName && (
          <Button
            variant="outline"
            onClick={() => {
              setSelectedLearnerId(undefined);
              setSearchParams({ tab: "coachees" });
            }}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Coachees
          </Button>
        )}
      </div>

      {/* Main Content */}
      {selectedLearnerId ? (
        <CoacheeDetailedView
          coachId={coachProfile.id}
          selectedLearnerId={selectedLearnerId}
          selectedLearnerName={selectedLearnerName}
          coachSessions={coachSessions}
          assignments={assignments}
          assignmentsLoading={assignmentsLoading}
          assignmentsError={assignmentsError}
        />
      ) : (
        <AssignedCoacheesList
          coachId={coachProfile.id}
          onSelectLearner={handleSelectLearner}
          selectedLearnerId={selectedLearnerId}
        />
      )}
    </div>
  );
}

// Component for detailed coachee view with organized layout
const CoacheeDetailedView = ({
  coachId,
  selectedLearnerId,
  selectedLearnerName,
  coachSessions,
  assignments,
  assignmentsLoading,
  assignmentsError,
}: {
  coachId: number;
  selectedLearnerId: number;
  selectedLearnerName: string | undefined;
  coachSessions: CoachSession[] | null;
  assignments: CoachLearnerAssignment[];
  assignmentsLoading: boolean;
  assignmentsError: any;
}) => {
  const [activeTab, setActiveTab] = useState("overview");

  // Quick stats for the overview
  const filteredSessions = coachSessions?.filter(s => s.userId === selectedLearnerId) || [];
  const completedSessions = filteredSessions.filter(s => s.status === "completed").length;
  const upcomingSessions = filteredSessions.filter(s => s.status === "scheduled").length;

  const navigationSections = [
    { id: "overview", label: "Profile & Goals", icon: UserIcon, description: "View profile and linked goals" },
    { id: "sessions", label: "Sessions", icon: Calendar, description: "Coaching sessions history" },
    { id: "notes", label: "Notes & Actions", icon: FileText, description: "Session notes and action items" },
    { id: "courses", label: "Assigned Courses", icon: BookOpen, description: "Learning content and progress" },
    { id: "assessments", label: "Assessments", icon: ClipboardList, description: "Skill assessments and feedback" },
    { id: "reports", label: "Report Library", icon: FolderOpen, description: "Assessment reports and documents" }
  ];

  return (
    <div className="space-y-6">
      {/* Mobile/Tablet: Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 xl:hidden">
        <Card className="border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Total Sessions</p>
                <p className="text-2xl font-bold">{filteredSessions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Target className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium">Completed</p>
                <p className="text-2xl font-bold text-green-600">{completedSessions}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Clock className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium">Upcoming</p>
                <p className="text-2xl font-bold text-blue-600">{upcomingSessions}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mobile/Tablet: Tab Navigation */}
      <div className="xl:hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <UserIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="sessions" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Sessions</span>
            </TabsTrigger>
            <TabsTrigger value="notes" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Notes</span>
            </TabsTrigger>
            <TabsTrigger value="courses" className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Courses</span>
            </TabsTrigger>
            <TabsTrigger value="assessments" className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4" />
              <span className="hidden sm:inline">Tests</span>
            </TabsTrigger>
            <TabsTrigger value="reports" className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Reports</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4">
            <CoacheeDetails coachId={coachId} selectedLearnerId={selectedLearnerId} />
          </TabsContent>

          <TabsContent value="sessions" className="mt-4">
            <CoacheeSessionsList
              coachId={coachId}
              sessions={filteredSessions}
              assignments={assignments?.filter(a => a.learnerId === selectedLearnerId)}
              isLoading={assignmentsLoading}
              error={assignmentsError}
              selectedLearnerId={selectedLearnerId}
            />
          </TabsContent>

          <TabsContent value="notes" className="mt-4">
            <NotesAndActions learnerId={selectedLearnerId} />
          </TabsContent>

          <TabsContent value="courses" className="mt-4">
            <CourseCards learnerId={selectedLearnerId} />
          </TabsContent>

          <TabsContent value="assessments" className="mt-4">
            <AssessmentsAssignedToCoachees learnerId={selectedLearnerId} />
          </TabsContent>

          <TabsContent value="reports" className="mt-4">
            <AssessmentReports learnerId={selectedLearnerId} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Desktop: Sidebar Layout */}
      <div className="hidden xl:flex gap-6 h-full">
        {/* Left Sidebar with Stats and Navigation */}
        <div className="w-80 space-y-6">
          {/* Quick Stats Cards */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Quick Overview</h3>
            <div className="space-y-3">
              <Card className="border-primary/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Total Sessions</p>
                      <p className="text-2xl font-bold">{filteredSessions.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-green-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Target className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Completed</p>
                      <p className="text-2xl font-bold text-green-600">{completedSessions}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Clock className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Upcoming</p>
                      <p className="text-2xl font-bold text-blue-600">{upcomingSessions}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Navigation Menu */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Coachee Information</h3>
            <div className="space-y-1">
              {navigationSections.map((section) => (
                <Button
                  key={section.id}
                  variant={activeTab === section.id ? "default" : "ghost"}
                  className="w-full justify-start h-auto p-3 text-left"
                  onClick={() => setActiveTab(section.id)}
                >
                  <div className="flex items-start gap-3">
                    <section.icon className="h-5 w-5 mt-0.5 shrink-0" />
                    <div>
                      <div className="font-medium">{section.label}</div>
                      <div className="text-xs text-muted-foreground">
                        {section.description}
                      </div>
                    </div>
                  </div>
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0">
          <Card className="h-full">
            <CardContent className="p-6">
              {activeTab === "overview" && (
                <CoacheeDetails
                  coachId={coachId}
                  selectedLearnerId={selectedLearnerId}
                />
              )}

              {activeTab === "sessions" && (
                <CoacheeSessionsList
                  coachId={coachId}
                  sessions={filteredSessions}
                  assignments={assignments?.filter(a => a.learnerId === selectedLearnerId)}
                  isLoading={assignmentsLoading}
                  error={assignmentsError}
                  selectedLearnerId={selectedLearnerId}
                />
              )}

              {activeTab === "notes" && (
                <NotesAndActions learnerId={selectedLearnerId} />
              )}

              {activeTab === "courses" && (
                <CourseCards learnerId={selectedLearnerId} />
              )}

              {activeTab === "assessments" && (
                <AssessmentsAssignedToCoachees learnerId={selectedLearnerId} />
              )}

              {activeTab === "reports" && (
                <AssessmentReports learnerId={selectedLearnerId} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

const AssessmentReports = ({ learnerId }: { learnerId: number }) => {
  // Query to fetch all documents
  const {
    data: documentsResponse,
    isLoading: isLoadingDocuments,
    refetch: refetchDocuments,
  } = useQuery<{ success: boolean; data: Document[] }>({
    queryKey: ["/api/documents", learnerId], // include learnerId in key
    queryFn: async () => {
      const res = await fetch(`/api/documents?learnerId=${learnerId}`);
      const json = res.json();
      if (!res.ok) {
        throw new Error(json?.message || "Failed to fetch documents");
      }
      return json;
    },
    staleTime: 0, // Ensure the data is always considered stale to force refetch
  });

  // Extract the actual documents from the response
  const documents = documentsResponse?.success ? documentsResponse.data : [];
  return (
    <>
      <AssessmentReportLibrary documents={documents} />
    </>
  );
};
