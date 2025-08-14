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
  Building2,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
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
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
// Type definitions
type EmployeeProfile = {
  id: number;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  department: string | null;
  companyName: string | null;
  employmentStatus: string | null;
  userId: number | null;
};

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

type SortField = "name" | "company" | "department" | "status" | "dueDate" | "";
type SortDirection = "asc" | "desc";

const ChrysleysAssessmentStatus: React.FC = () => {
  const { toast } = useToast();
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [assessmentFilter, setAssessmentFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [companyFilter, setCompanyFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  // Fetch all employees
  const { data: employeesData, isLoading: loadingEmployees } = useQuery<
    EmployeeProfile[]
  >({
    queryKey: ["/api/employees"],
    retry: 1,
  });

  // Fetch all assessment assignments
  const { data: assignmentsResponse, isLoading: loadingAssignments } =
    useQuery<{ success: boolean; data: AssessmentAssignment[] }>({
      queryKey: ["/api/assessments-360/admin-assignments"],
      retry: 1,
    });

  const assignments = assignmentsResponse?.success
    ? assignmentsResponse.data
    : [];

  // Get Chryselys employees
  const chryselysEmployees = useMemo(() => {
    if (!employeesData) return [];
    return employeesData.filter((employee) =>
      employee.companyName?.toLowerCase().includes("chryselys"),
    );
  }, [employeesData]);

  // Create a map of userId to employee for easy lookup
  const employeeMap = useMemo(() => {
    const map = new Map<number, EmployeeProfile>();
    chryselysEmployees.forEach((employee) => {
      if (employee.userId) {
        map.set(employee.userId, employee);
      }
    });
    return map;
  }, [chryselysEmployees]);

  // Extract unique departments for filter dropdown
  const departments = useMemo(() => {
    const departments = chryselysEmployees
      .map((emp) => emp.department)
      .filter(
        (value, index, self) => value !== null && self.indexOf(value) === index,
      ) as string[];
    return departments.sort();
  }, [chryselysEmployees]);

  // Extract unique companies for filter dropdown
  const companies = useMemo(() => {
    const companies = chryselysEmployees
      .map((emp) => emp.companyName)
      .filter(
        (value, index, self) => value !== null && self.indexOf(value) === index,
      ) as string[];
    return companies.sort();
  }, [chryselysEmployees]);

  // Extract unique assessments for filter dropdown
  const uniqueAssessments = useMemo(() => {
    const assessments = assignments
      .map((a) => a.assessment?.title)
      .filter(
        (value, index, self) =>
          value !== undefined && self.indexOf(value) === index,
      ) as string[];
    return assessments.sort();
  }, [assignments]);

  // Combine employee and assessment data
  const employeeAssessments = useMemo(() => {
    if (
      !employeesData ||
      !assignments ||
      loadingEmployees ||
      loadingAssignments
    )
      return [];

    // Create a map of userId to their assessments
    const userAssessments = new Map<number, AssessmentAssignment[]>();

    assignments.forEach((assignment) => {
      if (!userAssessments.has(assignment.assignedToUserId)) {
        userAssessments.set(assignment.assignedToUserId, []);
      }
      userAssessments.get(assignment.assignedToUserId)?.push(assignment);
    });

    // Create combined data for each Chryselys employee
    return chryselysEmployees
      .filter((employee) => !!employee.userId) // Only include employees with userId
      .map((employee) => {
        const userAssignmentList = employee.userId
          ? userAssessments.get(employee.userId) || []
          : [];
        return {
          employee,
          assessments: userAssignmentList,
        };
      });
  }, [
    chryselysEmployees,
    assignments,
    loadingEmployees,
    loadingAssignments,
    employeesData,
  ]);

  // Handle sorting toggle
  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      // Toggle direction if already sorting by this field
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      // Set new sort field and reset direction to ascending
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Get sort icon for table headers
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-1 h-4 w-4 inline-block opacity-50" />;
    }
    return sortDirection === "asc" ? (
      <ChevronUp className="ml-1 h-4 w-4 inline-block" />
    ) : (
      <ChevronDown className="ml-1 h-4 w-4 inline-block" />
    );
  };

  // Apply filters to the employee assessments
  const filteredEmployeeAssessments = useMemo(() => {
    let result = employeeAssessments.filter(({ employee, assessments }) => {
      // Filter by search term (case-insensitive)
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        searchTerm === "" ||
        `${employee.firstName} ${employee.lastName}`
          .toLowerCase()
          .includes(searchLower) ||
        (employee.email || "").toLowerCase().includes(searchLower) ||
        (employee.department || "").toLowerCase().includes(searchLower) ||
        (employee.jobTitle || "").toLowerCase().includes(searchLower);

      // Filter by department
      const matchesDepartment =
        departmentFilter === "all" || employee.department === departmentFilter;

      // Filter by company
      const matchesCompany =
        companyFilter === "all" || employee.companyName === companyFilter;

      // Filter assessments by status and assessment type
      const filteredAssessments = assessments.filter((assignment) => {
        const matchesStatus =
          statusFilter === "all" || assignment.status === statusFilter;
        const matchesAssessment =
          assessmentFilter === "all" ||
          assignment.assessment?.title === assessmentFilter;
        return matchesStatus && matchesAssessment;
      });

      // Include the employee if they have assessments that match filters
      // or if we're not filtering by status/assessment (show all employees)
      const hasMatchingAssessments = filteredAssessments.length > 0;
      const noAssessmentFilters =
        statusFilter === "all" && assessmentFilter === "all";

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesCompany &&
        (hasMatchingAssessments || noAssessmentFilters)
      );
    });

    // Apply sorting if a sort field is selected
    if (sortField) {
      result.sort((a, b) => {
        let valueA, valueB;

        switch (sortField) {
          case "name":
            valueA =
              `${a.employee.firstName} ${a.employee.lastName}`.toLowerCase();
            valueB =
              `${b.employee.firstName} ${b.employee.lastName}`.toLowerCase();
            break;
          case "company":
            valueA = (a.employee.companyName || "").toLowerCase();
            valueB = (b.employee.companyName || "").toLowerCase();
            break;
          case "department":
            valueA = (a.employee.department || "").toLowerCase();
            valueB = (b.employee.department || "").toLowerCase();
            break;
          case "status":
            // Sort by the status of the first assessment or 'not assigned' if no assessments
            valueA =
              a.assessments.length > 0
                ? a.assessments[0].status
                : "not_assigned";
            valueB =
              b.assessments.length > 0
                ? b.assessments[0].status
                : "not_assigned";
            break;
          case "dueDate":
            // Sort by the due date of the first assessment or 'no date' if no assessments or due date
            valueA =
              a.assessments.length > 0 && a.assessments[0].expiresAt
                ? new Date(a.assessments[0].expiresAt).getTime()
                : Number.MAX_SAFE_INTEGER; // Push items with no due date to the end
            valueB =
              b.assessments.length > 0 && b.assessments[0].expiresAt
                ? new Date(b.assessments[0].expiresAt).getTime()
                : Number.MAX_SAFE_INTEGER;
            break;
          default:
            return 0;
        }

        // Handle comparison based on sort direction
        if (sortDirection === "asc") {
          return valueA < valueB ? -1 : valueA > valueB ? 1 : 0;
        } else {
          return valueA > valueB ? -1 : valueA < valueB ? 1 : 0;
        }
      });
    }

    return result;
  }, [
    employeeAssessments,
    searchTerm,
    departmentFilter,
    companyFilter,
    statusFilter,
    assessmentFilter,
    sortField,
    sortDirection,
  ]);

  // Get status badge with color coding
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

  // Format date helper
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return format(new Date(dateString), "MMM d, yyyy");
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setAssessmentFilter("all");
    setDepartmentFilter("all");
    setCompanyFilter("all");
  };

  if (loadingEmployees || loadingAssignments) {
    return (
      <ModernDashboardLayout>
        <div className="flex h-screen items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto p-6">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <Building2 className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">Chryselys Assessment Status</h1>
          </div>
          <p className="text-gray-600">
            Track the assessment status of all Chryselys employees
          </p>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Employee Assessment Status</CardTitle>
                <CardDescription>
                  Comprehensive view of assessment progress for Chryselys
                  employees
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
                    placeholder="Search by name, email, department..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Company
                    </label>
                    <Select
                      value={companyFilter}
                      onValueChange={setCompanyFilter}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Companies" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Companies</SelectItem>
                        {companies.map((company) => (
                          <SelectItem key={company} value={company}>
                            {company}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Department
                    </label>
                    <Select
                      value={departmentFilter}
                      onValueChange={setDepartmentFilter}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Departments" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        {departments.map((department) => (
                          <SelectItem key={department} value={department}>
                            {department}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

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
                      Status
                    </label>
                    <Select
                      value={statusFilter}
                      onValueChange={setStatusFilter}
                    >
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
            {filteredEmployeeAssessments.length > 0 ? (
              <div className="overflow-x-auto">
                <div className="text-sm text-muted-foreground mb-2">
                  Showing {filteredEmployeeAssessments.length} of{" "}
                  {employeeAssessments.length} Chryselys employees
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => toggleSort("name")}
                      >
                        <div className="flex items-center">
                          Employee {getSortIcon("name")}
                        </div>
                      </TableHead>
                      <TableHead
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => toggleSort("company")}
                      >
                        <div className="flex items-center">
                          Company {getSortIcon("company")}
                        </div>
                      </TableHead>
                      <TableHead
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => toggleSort("department")}
                      >
                        <div className="flex items-center">
                          Department {getSortIcon("department")}
                        </div>
                      </TableHead>
                      <TableHead>Job Title</TableHead>
                      <TableHead>Assessment</TableHead>
                      <TableHead>Assigned Date</TableHead>
                      <TableHead
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => toggleSort("dueDate")}
                      >
                        <div className="flex items-center">
                          Due Date {getSortIcon("dueDate")}
                        </div>
                      </TableHead>
                      <TableHead
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => toggleSort("status")}
                      >
                        <div className="flex items-center">
                          Status {getSortIcon("status")}
                        </div>
                      </TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEmployeeAssessments.map(
                      ({ employee, assessments }) => {
                        // If no assessments match filters but we still show the employee (no assessment filter)
                        if (
                          assessments.length === 0 &&
                          statusFilter === "all" &&
                          assessmentFilter === "all"
                        ) {
                          return (
                            <TableRow key={`emp-${employee.id}`}>
                              <TableCell className="font-medium">
                                {employee.firstName} {employee.lastName}
                              </TableCell>
                              <TableCell>
                                {employee.companyName || "Chryselys"}
                              </TableCell>
                              <TableCell>
                                {employee.department || "N/A"}
                              </TableCell>
                              <TableCell>
                                {employee.jobTitle || "N/A"}
                              </TableCell>
                              <TableCell
                                colSpan={3}
                                className="text-center text-muted-foreground italic"
                              >
                                No assessments assigned
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className="bg-gray-50 text-gray-500 border-gray-200"
                                >
                                  Not Assigned
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Link to={`/profile/${employee.userId}`}>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="flex items-center"
                                  >
                                    <EyeIcon className="w-4 h-4 mr-1" /> Profile
                                  </Button>
                                </Link>
                              </TableCell>
                            </TableRow>
                          );
                        }

                        // For employees with assessments, show each assessment as a row
                        return assessments
                          .filter((assessment) => {
                            // Apply status and assessment filters
                            const matchesStatus =
                              statusFilter === "all" ||
                              assessment.status === statusFilter;
                            const matchesAssessment =
                              assessmentFilter === "all" ||
                              assessment.assessment?.title === assessmentFilter;
                            return matchesStatus && matchesAssessment;
                          })
                          .map((assessment, index) => (
                            <TableRow key={`${employee.id}-${assessment.id}`}>
                              <TableCell className="font-medium">
                                {index === 0
                                  ? `${employee.firstName} ${employee.lastName}`
                                  : ""}
                              </TableCell>
                              <TableCell>
                                {index === 0
                                  ? employee.companyName || "Chryselys"
                                  : ""}
                              </TableCell>
                              <TableCell>
                                {index === 0
                                  ? employee.department || "N/A"
                                  : ""}
                              </TableCell>
                              <TableCell>
                                {index === 0 ? employee.jobTitle || "N/A" : ""}
                              </TableCell>
                              <TableCell>
                                {assessment.assessment?.title ||
                                  `Assessment #${assessment.assessmentId}`}
                              </TableCell>
                              <TableCell>
                                {formatDate(assessment.createdAt)}
                              </TableCell>
                              <TableCell>
                                {formatDate(assessment.expiresAt)}
                              </TableCell>
                              <TableCell>
                                {getStatusBadge(assessment.status)}
                              </TableCell>
                              <TableCell>
                                <div className="flex space-x-2">
                                  <Link
                                    to={`/assessment-assignments/${assessment.id}`}
                                  >
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="flex items-center"
                                    >
                                      <EyeIcon className="w-4 h-4 mr-1" /> View
                                    </Button>
                                  </Link>
                                  {assessment.status === "completed" && (
                                    <Link
                                      to={`/assessments/realtime-report/${assessment.id}`}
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
                          ));
                      },
                    )}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                {employeeAssessments.length > 0 ? (
                  <div>
                    <p>No employees match your filters.</p>
                    <Button onClick={resetFilters} className="mt-4">
                      Clear Filters
                    </Button>
                  </div>
                ) : (
                  <div>
                    <p>No Chryselys employees or assessment data found.</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
};

export default ChrysleysAssessmentStatus;
