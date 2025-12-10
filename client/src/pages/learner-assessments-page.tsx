import { useState } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Assessment } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, CheckCircle, Users, ExternalLink, Zap, ClipboardList } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

interface AssessmentAssignment {
  id: number;
  assessmentId: number;
  assignedToUserId: number;
  assignedByUserId: number;
  status: "pending" | "in_progress" | "completed" | "expired";
  completedAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
  assessment?: Assessment;
}

function getStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return (
        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 font-medium px-3 py-1">
          Pending
        </Badge>
      );
    case "in_progress":
      return (
        <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-0 font-medium px-3 py-1">
          In Progress
        </Badge>
      );
    case "completed":
      return (
        <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-0 font-medium px-3 py-1 flex items-center gap-1">
          <CheckCircle className="h-3 w-3" /> Completed
        </Badge>
      );
    case "expired":
      return (
        <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0 font-medium px-3 py-1">
          Expired
        </Badge>
      );
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function formatDate(dateString: string | null) {
  if (!dateString) return "";
  const date = new Date(dateString);
  return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
}

interface MicroAssessment {
  id: number;
  title: string;
  description: string | null;
  isActive: boolean;
  status?: string;
}

function AssessmentRow({ 
  assignment, 
  navigate, 
  isExternal = false,
  isMicro = false,
}: { 
  assignment: AssessmentAssignment; 
  navigate: (path: string) => void;
  isExternal?: boolean;
  isMicro?: boolean;
}) {
  const externalLink = assignment.assessment?.externalLink;

  const getActionButton = () => {
    if (assignment.status === "completed") {
      return (
        <Button
          size="sm"
          className="bg-[#F97316] hover:bg-[#EA580C] text-white rounded-full px-4"
          onClick={(e) => {
            e.stopPropagation();
            if (isExternal && externalLink) {
              window.open(externalLink, "_blank");
            } else if (isMicro) {
              navigate(`/micro-assessment/${assignment.assessmentId}/results`);
            } else {
              navigate(`/assessment-assignments/${assignment.id}`);
            }
          }}
          data-testid={`button-view-results-${assignment.id}`}
        >
          View Results
        </Button>
      );
    }

    if (assignment.status === "in_progress") {
      return (
        <Button
          size="sm"
          className="bg-[#F97316] hover:bg-[#EA580C] text-white rounded-full px-4"
          onClick={(e) => {
            e.stopPropagation();
            if (isExternal && externalLink) {
              window.open(externalLink, "_blank");
            } else if (isMicro) {
              navigate(`/micro-assessment/${assignment.assessmentId}/take`);
            } else {
              navigate(`/assessment-assignments/${assignment.id}`);
            }
          }}
          data-testid={`button-continue-${assignment.id}`}
        >
          Continue
        </Button>
      );
    }

    return (
      <Button
        size="sm"
        className="bg-[#F97316] hover:bg-[#EA580C] text-white rounded-full px-4"
        onClick={(e) => {
          e.stopPropagation();
          if (isExternal && externalLink) {
            window.open(externalLink, "_blank");
          } else if (isMicro) {
            navigate(`/micro-assessment/${assignment.assessmentId}/take`);
          } else {
            navigate(`/assessment-assignments/${assignment.id}`);
          }
        }}
        data-testid={`button-start-${assignment.id}`}
      >
        Start
      </Button>
    );
  };

  return (
    <div
      className="bg-white rounded-lg border border-gray-100 p-5 hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => {
        if (!(isExternal && externalLink)) {
          if (isMicro) {
            navigate(`/micro-assessment/${assignment.assessmentId}/take`);
          } else {
            navigate(`/assessment-assignments/${assignment.id}`);
          }
        }
      }}
      data-testid={`card-assessment-${assignment.id}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-gray-900 text-base">
              {assignment.assessment?.title || "Untitled Assessment"}
            </h3>
            {isExternal && (
              <Badge className="bg-teal-100 text-teal-700 hover:bg-teal-100 border-0 text-xs px-2 py-0.5 flex items-center gap-1">
                <ExternalLink className="h-3 w-3" />
                External
              </Badge>
            )}
          </div>
          <p className="text-gray-500 text-sm line-clamp-2">
            {assignment.assessment?.description || "No description available"}
          </p>
        </div>
        <div className="flex items-center gap-6 shrink-0">
          <div className="text-center min-w-[80px]">
            <div className="text-xs text-gray-400 mb-1">Status</div>
            {getStatusBadge(assignment.status)}
          </div>
          <div className="text-center min-w-[80px]">
            <div className="text-xs text-gray-400 mb-1">Assigned On</div>
            <div className="text-sm text-gray-600">{formatDate(assignment.createdAt)}</div>
          </div>
          {assignment.expiresAt && (
            <div className="text-center min-w-[80px]">
              <div className="text-xs text-gray-400 mb-1">Due Date</div>
              <div className="text-sm text-gray-600">{formatDate(assignment.expiresAt)}</div>
            </div>
          )}
          {getActionButton()}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <div className="text-center py-12 bg-gray-50 rounded-lg">
      <Icon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500">{description}</p>
    </div>
  );
}

function StatusFilterTabs({ 
  counts, 
  statusFilter, 
  setStatusFilter 
}: { 
  counts: { all: number; pending: number; in_progress: number; completed: number };
  statusFilter: string;
  setStatusFilter: (filter: string) => void;
}) {
  return (
    <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 mb-6 w-fit">
      <button
        onClick={() => setStatusFilter("all")}
        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
          statusFilter === "all"
            ? "bg-white text-gray-900 shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
        data-testid="tab-all"
      >
        All ({counts.all})
      </button>
      <button
        onClick={() => setStatusFilter("pending")}
        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
          statusFilter === "pending"
            ? "bg-white text-gray-900 shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
        data-testid="tab-pending"
      >
        Pending ({counts.pending})
      </button>
      <button
        onClick={() => setStatusFilter("in_progress")}
        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
          statusFilter === "in_progress"
            ? "bg-white text-gray-900 shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
        data-testid="tab-in-progress"
      >
        In Progress ({counts.in_progress})
      </button>
      <button
        onClick={() => setStatusFilter("completed")}
        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
          statusFilter === "completed"
            ? "bg-white text-gray-900 shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
        data-testid="tab-completed"
      >
        Completed ({counts.completed})
      </button>
    </div>
  );
}

export default function LearnerAssessmentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "micro";
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: assessmentAssignments, isLoading } = useQuery<{ success: boolean; data: AssessmentAssignment[] }>({
    queryKey: ["/api/assessments-360/user/assignments"],
    enabled: !!user,
  });

  const { data: microAssessments, isLoading: isLoadingMicro } = useQuery<{ success: boolean; data: MicroAssessment[] }>({
    queryKey: ["/api/micro-assessment/available"],
    enabled: !!user,
  });

  const allAssignments = assessmentAssignments?.data || [];

  const is360Assessment = (a: AssessmentAssignment) => 
    a.assessment?.is360Assessment === true || 
    a.assessment?.type === "360-assessment" ||
    a.assessment?.assessmentVariant === "360";

  const isExternalAssessment = (a: AssessmentAssignment) => 
    a.assessment?.type === "external";

  const threeSixtyAssignments = allAssignments.filter(a => is360Assessment(a));
  const externalAssignments = allAssignments.filter(a => isExternalAssessment(a));

  const microAssignments: AssessmentAssignment[] = (microAssessments?.data || []).map((m) => ({
    id: m.id,
    assessmentId: m.id,
    assignedToUserId: user?.id || 0,
    assignedByUserId: 0,
    status: (m.status as "pending" | "in_progress" | "completed" | "expired") || "pending",
    completedAt: null,
    expiresAt: null,
    createdAt: null,
    assessment: {
      id: m.id,
      title: m.title,
      description: m.description,
      type: "micro-assessment",
    } as Assessment,
  }));

  const getFilteredAssignments = (assignments: AssessmentAssignment[]) => {
    if (statusFilter === "all") return assignments;
    return assignments.filter(a => a.status === statusFilter);
  };

  const getCounts = (assignments: AssessmentAssignment[]) => ({
    all: assignments.length,
    pending: assignments.filter(a => a.status === "pending").length,
    in_progress: assignments.filter(a => a.status === "in_progress").length,
    completed: assignments.filter(a => a.status === "completed").length,
  });

  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
    setStatusFilter("all");
  };

  return (
    <ModernDashboardLayout>
      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <ClipboardList className="h-8 w-8 text-[#04aac4]" />
            <h1 className="text-2xl font-bold text-gray-900">Assessments</h1>
          </div>
          <p className="text-gray-500">
            Complete assessments to evaluate and develop your skills
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="micro" className="flex items-center gap-2" data-testid="tab-micro-assessments">
              <Zap className="h-4 w-4" />
              Micro Assessments
            </TabsTrigger>
            <TabsTrigger value="360" className="flex items-center gap-2" data-testid="tab-360-assessments">
              <Users className="h-4 w-4" />
              360 Degree
            </TabsTrigger>
            <TabsTrigger value="personality" className="flex items-center gap-2" data-testid="tab-personality-tests">
              <ExternalLink className="h-4 w-4" />
              Personality Tests
            </TabsTrigger>
          </TabsList>

          <TabsContent value="micro">
            <StatusFilterTabs 
              counts={getCounts(microAssignments)} 
              statusFilter={statusFilter} 
              setStatusFilter={setStatusFilter} 
            />
            {isLoadingMicro ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : getFilteredAssignments(microAssignments).length === 0 ? (
              <EmptyState 
                icon={Zap} 
                title="No Micro Assessments" 
                description={statusFilter === "all" 
                  ? "You don't have any micro assessments available yet."
                  : `No ${statusFilter.replace("_", " ")} micro assessments.`}
              />
            ) : (
              <div className="space-y-4">
                {getFilteredAssignments(microAssignments).map((assignment) => (
                  <AssessmentRow
                    key={`micro-${assignment.id}`}
                    assignment={assignment}
                    navigate={navigate}
                    isMicro
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="360">
            <StatusFilterTabs 
              counts={getCounts(threeSixtyAssignments)} 
              statusFilter={statusFilter} 
              setStatusFilter={setStatusFilter} 
            />
            {isLoading ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : getFilteredAssignments(threeSixtyAssignments).length === 0 ? (
              <EmptyState 
                icon={Users} 
                title="No 360 Degree Assessments" 
                description={statusFilter === "all" 
                  ? "You don't have any 360-degree assessments assigned yet."
                  : `No ${statusFilter.replace("_", " ")} 360-degree assessments.`}
              />
            ) : (
              <div className="space-y-4">
                {getFilteredAssignments(threeSixtyAssignments).map((assignment) => (
                  <AssessmentRow
                    key={`360-${assignment.id}`}
                    assignment={assignment}
                    navigate={navigate}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="personality">
            <StatusFilterTabs 
              counts={getCounts(externalAssignments)} 
              statusFilter={statusFilter} 
              setStatusFilter={setStatusFilter} 
            />
            {isLoading ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : getFilteredAssignments(externalAssignments).length === 0 ? (
              <EmptyState 
                icon={ExternalLink} 
                title="No Personality Tests" 
                description={statusFilter === "all" 
                  ? "You don't have any personality tests assigned yet."
                  : `No ${statusFilter.replace("_", " ")} personality tests.`}
              />
            ) : (
              <div className="space-y-4">
                {getFilteredAssignments(externalAssignments).map((assignment) => (
                  <AssessmentRow
                    key={`external-${assignment.id}`}
                    assignment={assignment}
                    navigate={navigate}
                    isExternal
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </ModernDashboardLayout>
  );
}
