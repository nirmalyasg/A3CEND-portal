import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Grid } from "@/components/ui/grid";
import AssignedCoacheesList, { CoacheeDetails } from "./assigned-coachees-list";
import CoacheeSessionsList from "./coachee-sessions-list";
import { User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { NotesAndActions } from "@/pages/coaching/notes-and-actions";
import { CourseCards } from "@/pages/courses-page";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

import {
  Navigate,
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { createCoachNavSections } from "@/pages/coach-dashboard-updated";
import { AssessmentsAssignedToCoachees } from "@/pages/admin-assessment-assignments.tsx";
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
  Clock,
  Brain,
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
          <div className="flex gap-2">
            <Button
              variant="default"
              onClick={() => {
                window.open(
                  `/simple-ai-coach?coachee=${selectedLearnerId}`,
                  "_blank",
                );
              }}
              className="flex items-center gap-2"
            >
              <Brain className="h-4 w-4" />
              AI Insights
            </Button>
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
          </div>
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
  const filteredSessions =
    coachSessions?.filter((s) => s.userId === selectedLearnerId) || [];
  const completedSessions = filteredSessions.filter(
    (s) => s.status === "completed",
  ).length;
  const upcomingSessions = filteredSessions.filter(
    (s) => s.status === "scheduled",
  ).length;

  const navigationSections = [
    {
      id: "overview",
      label: "Profile & Goals",
      icon: UserIcon,
      description: "View profile and linked goals",
    },
    {
      id: "sessions",
      label: "Sessions",
      icon: Calendar,
      description: "Coaching sessions history",
    },
    {
      id: "notes",
      label: "Notes & Actions",
      icon: FileText,
      description: "Session notes and action items",
    },
    {
      id: "courses",
      label: "Assigned Courses",
      icon: BookOpen,
      description: "Learning content and progress",
    },
    {
      id: "assessments",
      label: "Assessments",
      icon: ClipboardList,
      description: "Skill assessments and feedback",
    },
    {
      id: "reports",
      label: "Report Library",
      icon: FolderOpen,
      description: "Assessment reports and documents",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Overview - More Spacious */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-primary/20 hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-xl">
                <Calendar className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Total Sessions
                </p>
                <p className="text-3xl font-bold">{filteredSessions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200 hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-xl">
                <Target className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Completed
                </p>
                <p className="text-3xl font-bold text-green-600">
                  {completedSessions}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200 hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-xl">
                <Clock className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Upcoming
                </p>
                <p className="text-3xl font-bold text-blue-600">
                  {upcomingSessions}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mobile Tab Navigation */}
      <div className="hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 md:grid-cols-6 mb-6">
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
            <TabsTrigger
              value="assessments"
              className="flex items-center gap-2"
            >
              <ClipboardList className="h-4 w-4" />
              <span className="hidden sm:inline">Tests</span>
            </TabsTrigger>
            <TabsTrigger value="reports" className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Reports</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserIcon className="h-5 w-5" />
                  Profile & Goals
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <CoacheeDetails
                  coachId={coachId}
                  selectedLearnerId={selectedLearnerId}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sessions">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Sessions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <CoacheeSessionsList
                  coachId={coachId}
                  sessions={filteredSessions}
                  assignments={assignments?.filter(
                    (a) => a.learnerId === selectedLearnerId,
                  )}
                  isLoading={assignmentsLoading}
                  error={assignmentsError}
                  selectedLearnerId={selectedLearnerId}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notes">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Notes & Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <NotesAndActions learnerId={selectedLearnerId} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="courses">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Assigned Courses
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <CourseCards learnerId={selectedLearnerId} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assessments">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5" />
                  Assessments
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <AssessmentsAssignedToCoachees learnerId={selectedLearnerId} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FolderOpen className="h-5 w-5" />
                  Report Library
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <AssessmentReports learnerId={selectedLearnerId} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Desktop Layout */}
      <div className="">
        {/* Left Sidebar Navigation */}
        {/* <div className="">
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle className="text-lg">Coachee Information</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-2">
                {navigationSections.map((section) => {
                  const IconComponent = section.icon;
                  return (
                    <Button
                      key={section.id}
                      variant={activeTab === section.id ? "default" : "ghost"}
                      className="w-full justify-start h-auto p-4 text-left"
                      onClick={() => setActiveTab(section.id)}
                    >
                      <div className="flex items-center gap-3">
                        <IconComponent className="h-5 w-5 shrink-0" />
                        <div>
                          <div className="font-medium">{section.label}</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {section.description}
                          </div>
                        </div>
                      </div>
                    </Button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
 */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <Card className="sticky top-6 border-0 bg-transparent">
            <CardHeader className="pb-0">
              <CardTitle className="text-lg">Coachee Information</CardTitle>
            </CardHeader>
            <CardContent className="p-4 border-0">
              <ScrollArea className="scrollbar-hidden">
                <div className="w-full relative h-10">
                {/* Scrollable horizontal tabs */}
                <TabsList className="flex absolute h-10">
                  {navigationSections.map((section) => {
                    const IconComponent = section.icon;
                    return (
                      <TabsTrigger
                        key={section.id}
                        value={section.id}
                        className="flex items-center gap-2"
                      >
                        <IconComponent className="h-5 w-5 shrink-0" />
                        <div className="">
                          <div className="font-medium">{section.label}</div>
                          {/* <div className="text-xs text-muted-foreground mt-1">
                          {section.description}
                        </div> */}
                        </div>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
                </div>
                <ScrollBar orientation="horizontal" className="scrollbar-hidden"/>
              </ScrollArea>
            </CardContent>
          </Card>
        </Tabs>
        {/* Main Content Area */}
        <div className="">
          <Card className="min-h-[600px]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {(() => {
                  const section = navigationSections.find(
                    (s) => s.id === activeTab,
                  );
                  if (!section) return null;
                  const IconComponent = section.icon;
                  return (
                    <>
                      <IconComponent className="h-5 w-5" />
                      {section.label}
                    </>
                  );
                })()}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <CoacheeDetails
                    coachId={coachId}
                    selectedLearnerId={selectedLearnerId}
                  />
                </div>
              )}

              {activeTab === "sessions" && (
                <div className="space-y-6">
                  <CoacheeSessionsList
                    coachId={coachId}
                    sessions={filteredSessions}
                    assignments={assignments?.filter(
                      (a) => a.learnerId === selectedLearnerId,
                    )}
                    isLoading={assignmentsLoading}
                    error={assignmentsError}
                    selectedLearnerId={selectedLearnerId}
                  />
                </div>
              )}

              {activeTab === "notes" && (
                <div className="space-y-6">
                  <NotesAndActions learnerId={selectedLearnerId} />
                </div>
              )}

              {activeTab === "courses" && (
                <div className="space-y-6">
                  <CourseCards learnerId={selectedLearnerId} />
                </div>
              )}

              {activeTab === "assessments" && (
                <div className="space-y-6">
                  <AssessmentsAssignedToCoachees
                    learnerId={selectedLearnerId}
                  />
                </div>
              )}

              {activeTab === "reports" && (
                <div className="space-y-6">
                  <AssessmentReports learnerId={selectedLearnerId} />
                </div>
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Assessment Reports</h3>
          <p className="text-sm text-muted-foreground">
            {documents.length} report{documents.length !== 1 ? 's' : ''} available
          </p>
        </div>
        <Button asChild>
          <Link to="/assessment-analysis">
            <FileText className="h-4 w-4 mr-2" />
            View All Reports
          </Link>
        </Button>
      </div>
      
      {documents.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground opacity-25 mb-4" />
              <h4 className="font-medium text-lg mb-2">No Reports Found</h4>
              <p className="text-muted-foreground">
                This learner hasn't uploaded any assessment reports yet.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {documents.slice(0, 3).map((doc) => (
            <Card key={doc.id}>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <div className="font-medium">{doc.title}</div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(doc.createdAt || '').toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  {doc.metadata?.assessmentInsights && (
                    <Badge variant="secondary">
                      <Brain className="h-3 w-3 mr-1" />
                      Analyzed
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {documents.length > 3 && (
            <Card>
              <CardContent className="pt-4">
                <div className="text-center text-sm text-muted-foreground">
                  And {documents.length - 3} more report{documents.length - 3 !== 1 ? 's' : ''}...
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
