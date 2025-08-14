import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  EyeIcon,
  FileTextIcon,
  Search,
  SlidersHorizontal,
  FilterX,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
// Define types for our assessment data
type AssessmentAssignment = {
  id: number;
  createdAt: string;
  updatedAt: string;
  status: "pending" | "in_progress" | "completed" | "expired";
  completedAt: string | null;
  expiresAt: string | null;
  assessmentId: number;
  assignedToUserId: number;
  assignedByUserId: number;
  assessment?: {
    id: number;
    title: string;
    type: string;
  };
  assignedToUser?: {
    id: number;
    displayName: string | null;
    email: string;
  };
  assignedByUser?: {
    id: number;
    displayName: string | null;
    email: string;
  };
};

const AdminAssessmentsAssignments: React.FC = () => {
  return (
    <ModernDashboardLayout>
      <AssessmentsAssignedToCoachees />
    </ModernDashboardLayout>
  );
};

export default AdminAssessmentsAssignments;

export const AssessmentsAssignedToCoachees = ({learnerId}:{learnerId?:number}) => {
  const { user } = useAuth();
  const isCoach = user?.userType === "coach";

  const { toast } = useToast();
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [assessmentFilter, setAssessmentFilter] = useState<string>("all");
  const [learnerFilter, setLearnerFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("dateDesc");

  // Fetch assessment assignments assigned by the admin/coach
  const { data, isLoading, error } = useQuery<{
    success: boolean;
    data: AssessmentAssignment[];
  }>({
    queryKey: [learnerId?`/api/assessments-360/assigned-by-assessments?learnerId=${learnerId}`:"/api/assessments-360/assigned-by-assessments"],
    // queryKey: ['/api/assessments-360/admin-assignments'],
    retry: 1,
  });

  const allAssignments = data?.success ? data.data : [];

  // Extract unique assessments and learners for filter dropdowns
  const uniqueAssessments = useMemo(() => {
    const assessments = allAssignments
      .map((a) => a.assessment?.title)
      .filter(
        (value, index, self) =>
          value !== undefined && self.indexOf(value) === index,
      ) as string[];
    return assessments.sort();
  }, [allAssignments]);

  const uniqueLearners = useMemo(() => {
    const learners = allAssignments
      .map((a) => a.assignedToUser?.displayName || a.assignedToUser?.email)
      .filter(
        (value, index, self) =>
          value !== undefined && self.indexOf(value) === index,
      ) as string[];
    return learners.sort();
  }, [allAssignments]);

  // Filter and sort the assignments
  const filteredAssignments = useMemo(() => {
    return allAssignments
      .filter((assignment) => {
        // Filter by search term (case-insensitive)
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch =
          searchTerm === "" ||
          (assignment.assessment?.title || "")
            .toLowerCase()
            .includes(searchLower) ||
          (assignment.assignedToUser?.displayName || "")
            .toLowerCase()
            .includes(searchLower) ||
          (assignment.assignedToUser?.email || "")
            .toLowerCase()
            .includes(searchLower);

        // Filter by status
        const matchesStatus =
          statusFilter === "all" || assignment.status === statusFilter;

        // Filter by assessment
        const matchesAssessment =
          assessmentFilter === "all" ||
          assignment.assessment?.title === assessmentFilter;

        // Filter by learner
        const matchesLearner =
          learnerFilter === "all" ||
          assignment.assignedToUser?.displayName === learnerFilter ||
          assignment.assignedToUser?.email === learnerFilter;

        return (
          matchesSearch && matchesStatus && matchesAssessment && matchesLearner
        );
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "dateAsc":
            return (
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            );
          case "dateDesc":
            return (
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          case "assessmentAZ":
            return (a.assessment?.title || "").localeCompare(
              b.assessment?.title || "",
            );
          case "assessmentZA":
            return (b.assessment?.title || "").localeCompare(
              a.assessment?.title || "",
            );
          case "learnerAZ":
            return (
              a.assignedToUser?.displayName ||
              a.assignedToUser?.email ||
              ""
            ).localeCompare(
              b.assignedToUser?.displayName || b.assignedToUser?.email || "",
            );
          case "learnerZA":
            return (
              b.assignedToUser?.displayName ||
              b.assignedToUser?.email ||
              ""
            ).localeCompare(
              a.assignedToUser?.displayName || a.assignedToUser?.email || "",
            );
          case "statusAZ":
            return a.status.localeCompare(b.status);
          case "statusZA":
            return b.status.localeCompare(a.status);
          default:
            return 0;
        }
      });
  }, [
    allAssignments,
    searchTerm,
    statusFilter,
    assessmentFilter,
    learnerFilter,
    sortBy,
  ]);

  // Handle status display with color coding
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge
            variant="outline"
            className="bg-yellow-50 text-yellow-700 border-yellow-200"
          >
            Pending
          </Badge>
        );
      case "in_progress":
        return (
          <Badge
            variant="outline"
            className="bg-blue-50 text-blue-700 border-blue-200"
          >
            In Progress
          </Badge>
        );
      case "completed":
        return (
          <Badge
            variant="outline"
            className="bg-green-50 text-green-700 border-green-200"
          >
            Completed
          </Badge>
        );
      case "expired":
        return (
          <Badge
            variant="outline"
            className="bg-red-50 text-red-700 border-red-200"
          >
            Expired
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Format date for display
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return format(new Date(dateString), "MMM d, yyyy");
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setAssessmentFilter("all");
    setLearnerFilter("all");
    setSortBy("dateDesc");
  };

  if (error) {
    toast({
      title: "Error",
      description: "Failed to load assessment assignments. Please try again.",
      variant: "destructive",
    });
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">My Assigned Assessments</h1>
        <p className="text-gray-600">
          View all assessment assignments you have assigned for learners
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Assessment Assignments</CardTitle>
              <CardDescription>
                A list of all assessments you have assigned to learners
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center"
            >
              {showFilters ? (
                <FilterX className="h-4 w-4 mr-2" />
              ) : (
                <SlidersHorizontal className="h-4 w-4 mr-2" />
              )}
              {showFilters ? "Hide Filters" : "Show Filters"}
            </Button>
          </div>
        </CardHeader>

        {showFilters && (
          <CardContent className="border-b pb-4">
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by assessment or learner..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Assessment
                  </label>
                  <Select
                    value={assessmentFilter}
                    onValueChange={setAssessmentFilter}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All Assessments" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Assessments</SelectItem>
                      {uniqueAssessments.map((assessment) => (
                        <SelectItem key={assessment} value={assessment}>
                          {assessment}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Learner
                  </label>
                  <Select
                    value={learnerFilter}
                    onValueChange={setLearnerFilter}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All Learners" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Learners</SelectItem>
                      {uniqueLearners.map((learner) => (
                        <SelectItem key={learner} value={learner}>
                          {learner}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Status
                  </label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Sort By
                  </label>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sort By" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dateDesc">Newest First</SelectItem>
                      <SelectItem value="dateAsc">Oldest First</SelectItem>
                      <SelectItem value="assessmentAZ">
                        Assessment (A-Z)
                      </SelectItem>
                      <SelectItem value="assessmentZA">
                        Assessment (Z-A)
                      </SelectItem>
                      <SelectItem value="learnerAZ">Learner (A-Z)</SelectItem>
                      <SelectItem value="learnerZA">Learner (Z-A)</SelectItem>
                      <SelectItem value="statusAZ">Status (A-Z)</SelectItem>
                      <SelectItem value="statusZA">Status (Z-A)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end">
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              </div>
            </div>
          </CardContent>
        )}

        <CardContent className="pt-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredAssignments.length > 0 ? (
            <div className="overflow-x-auto">
              <div className="text-sm text-muted-foreground mb-2">
                Showing {filteredAssignments.length} of {allAssignments.length}{" "}
                assignments
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Assessment</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Date Assigned</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAssignments.map((assignment) => (
                    <TableRow key={assignment.id}>
                      <TableCell className="font-medium">
                        {assignment.assessment?.title ||
                          `Assessment #${assignment.assessmentId}`}
                      </TableCell>
                      <TableCell>
                        {assignment.assignedToUser?.displayName ||
                          assignment.assignedToUser?.email ||
                          `User #${assignment.assignedToUserId}`}
                      </TableCell>
                      <TableCell>{formatDate(assignment.createdAt)}</TableCell>
                      <TableCell>{formatDate(assignment.expiresAt)}</TableCell>
                      <TableCell>{getStatusBadge(assignment.status)}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Link to={`/assessment-assignments/${assignment.id}`}>
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex items-center"
                            >
                              <EyeIcon className="w-4 h-4 mr-1" /> View
                            </Button>
                          </Link>
                          {/* assignment.status === "completed" &&
                            user?.isAdmin && */}
                          {
                            assignment?.report && (
                              <Link
                                to={`/assessments/report/${assignment?.report?.id}`}
                              >
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="flex items-center"
                                >
                                  <FileTextIcon className="w-4 h-4 mr-1" />{" "}
                                  Report
                                </Button>
                              </Link>
                            )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              {allAssignments.length > 0 ? (
                <div>
                  <p>No assignments match your filters.</p>
                  <Button onClick={resetFilters} className="mt-4">
                    Clear Filters
                  </Button>
                </div>
              ) : (
                <div>
                  <p>
                    No assessment assignments found. Assign an assessment to see
                    it here.
                  </p>
                  <Link to={isCoach?"/coach-dashboard?tab=assessments":"/assessments"}>
                    <Button className="mt-4">Go to Assessments</Button>
                  </Link>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
