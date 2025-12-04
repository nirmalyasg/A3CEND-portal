import { useState } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Assessment } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";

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

export default function ThreeSixtyAssessmentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: assessmentAssignments, isLoading } = useQuery<{ success: boolean; data: AssessmentAssignment[] }>({
    queryKey: ["/api/assessments-360/user/assignments"],
    enabled: !!user,
  });

  const filteredAssignments = (assessmentAssignments?.data || []).filter(a => {
    const is360 = a.assessment?.is360Assessment === true || 
                  a.assessment?.type === "360-assessment" ||
                  a.assessment?.assessmentVariant === "360";
    if (!is360) return false;
    
    if (statusFilter === "all") return true;
    return a.status === statusFilter;
  });

  const counts = {
    all: (assessmentAssignments?.data || []).filter(a => 
      a.assessment?.is360Assessment === true || 
      a.assessment?.type === "360-assessment" ||
      a.assessment?.assessmentVariant === "360"
    ).length,
    pending: (assessmentAssignments?.data || []).filter(a => 
      (a.assessment?.is360Assessment === true || a.assessment?.type === "360-assessment" || a.assessment?.assessmentVariant === "360") &&
      a.status === "pending"
    ).length,
    in_progress: (assessmentAssignments?.data || []).filter(a => 
      (a.assessment?.is360Assessment === true || a.assessment?.type === "360-assessment" || a.assessment?.assessmentVariant === "360") &&
      a.status === "in_progress"
    ).length,
    completed: (assessmentAssignments?.data || []).filter(a => 
      (a.assessment?.is360Assessment === true || a.assessment?.type === "360-assessment" || a.assessment?.assessmentVariant === "360") &&
      a.status === "completed"
    ).length,
  };

  const getActionButton = (assignment: AssessmentAssignment) => {
    if (assignment.status === "completed") {
      return (
        <Button
          size="sm"
          className="bg-[#F97316] hover:bg-[#EA580C] text-white rounded-full px-4"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/assessment-assignments/${assignment.id}`);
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
            navigate(`/assessment-assignments/${assignment.id}`);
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
          navigate(`/assessment-assignments/${assignment.id}`);
        }}
        data-testid={`button-start-${assignment.id}`}
      >
        Start
      </Button>
    );
  };

  return (
    <ModernDashboardLayout>
      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Users className="h-8 w-8 text-[#04aac4]" />
            <h1 className="text-2xl font-bold text-gray-900">360 Degree Assessments</h1>
          </div>
          <p className="text-gray-500">
            Complete comprehensive 360-degree feedback assessments to get multi-perspective insights
          </p>
        </div>

        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 mb-6 w-fit">
          <button
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              statusFilter === "all"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
            data-testid="tab-all-360"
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
            data-testid="tab-pending-360"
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
            data-testid="tab-in-progress-360"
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
            data-testid="tab-completed-360"
          >
            Completed ({counts.completed})
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No 360 Degree Assessments</h3>
            <p className="text-gray-500">
              {statusFilter === "all" 
                ? "You don't have any 360-degree assessments assigned yet."
                : `No ${statusFilter.replace("_", " ")} 360-degree assessments.`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAssignments.map((assignment) => (
              <div
                key={assignment.id}
                className="bg-white rounded-lg border border-gray-100 p-5 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate(`/assessment-assignments/${assignment.id}`)}
                data-testid={`card-360-assessment-${assignment.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 text-base">
                        {assignment.assessment?.title || "Untitled Assessment"}
                      </h3>
                      <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100 border-0 text-xs px-2 py-0.5">
                        360°
                      </Badge>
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
                    {getActionButton(assignment)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModernDashboardLayout>
  );
}
