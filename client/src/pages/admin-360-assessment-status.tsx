import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { 
  EyeIcon, 
  FileTextIcon, 
  Search, 
  SlidersHorizontal, 
  FilterX, 
  Users,
  ArrowUpDown,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { Progress } from '@/components/ui/progress';
import { apiRequest } from '@/lib/queryClient';

// Type definitions
type User = {
  id: number;
  username: string;
  email: string;
  displayName: string | null;
};

type Assessment = {
  id: number;
  title: string;
  type: string;
  is360Assessment: boolean;
  maxRespondents: number | null;
};

type AssessmentAssignment = {
  id: number;
  createdAt: string;
  updatedAt: string;
  status: 'pending' | 'in_progress' | 'completed' | 'expired';
  completedAt: string | null;
  expiresAt: string | null;
  assessmentId: number;
  assignedToUserId: number;
  assignedByUserId: number;
  assessment?: Assessment;
  assignedToUser?: User;
  assignedByUser?: User;
  respondents?: Respondent[];
};

type Respondent = {
  id: number;
  assessmentAssignmentId: number;
  respondentEmail: string;
  respondentName: string;
  relationship: string;
  status: 'invited' | 'reminded' | 'in_progress' | 'completed' | 'expired';
  invitedAt: string;
  completedAt: string | null;
};

type SortField = 'learner' | 'assessment' | 'status' | 'respondents' | 'dueDate' | '';
type SortDirection = 'asc' | 'desc';

const Admin360AssessmentStatus: React.FC = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [assessmentFilter, setAssessmentFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  
  // Fetch all 360 assessment assignments
  const { data: assignmentsResponse, isLoading: loadingAssignments } = useQuery<{ success: boolean; data: AssessmentAssignment[] }>({
    queryKey: ['/api/assessments-360/all-assignments'],
    queryFn: async () => {
      try {
        // First try to get all assignments via admin endpoint
        const response = await apiRequest('/api/assessments-360/admin-assignments');
        return response;
      } catch (error) {
        console.error('Error fetching 360 assessment assignments:', error);
        toast({
          title: 'Error',
          description: 'Could not load assessment assignments',
          variant: 'destructive'
        });
        return { success: false, data: [] };
      }
    }
  });

  const assignments = useMemo(() => {
    if (!assignmentsResponse?.success) return [];
    
    // Filter to only include 360 assessments
    return assignmentsResponse.data.filter(assignment => 
      assignment.assessment?.is360Assessment === true
    );
  }, [assignmentsResponse]);

  // Extract unique assessments for filter dropdown
  const uniqueAssessments = useMemo(() => {
    const assessmentSet = new Set<string>();
    assignments.forEach(a => {
      if (a.assessment?.title) {
        assessmentSet.add(a.assessment.title);
      }
    });
    return Array.from(assessmentSet).sort();
  }, [assignments]);

  // Handle sorting toggle
  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      // Toggle direction if already sorting by this field
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new sort field and reset direction to ascending
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Get sort icon for table headers
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-1 h-4 w-4 inline-block opacity-50" />;
    }
    return sortDirection === 'asc' 
      ? <ChevronUp className="ml-1 h-4 w-4 inline-block" />
      : <ChevronDown className="ml-1 h-4 w-4 inline-block" />;
  };

  // Apply filters and sorting to the assignments
  const filteredAssignments = useMemo(() => {
    if (!assignments) return [];
    
    // Apply filters
    let filtered = assignments.filter(assignment => {
      // Filter by search term (case-insensitive)
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = searchTerm === '' || 
        (assignment.assignedToUser?.displayName || '').toLowerCase().includes(searchLower) ||
        (assignment.assignedToUser?.email || '').toLowerCase().includes(searchLower) ||
        (assignment.assessment?.title || '').toLowerCase().includes(searchLower);
        
      // Filter by status
      const matchesStatus = statusFilter === 'all' || assignment.status === statusFilter;
      
      // Filter by assessment
      const matchesAssessment = assessmentFilter === 'all' || 
        assignment.assessment?.title === assessmentFilter;
      
      return matchesSearch && matchesStatus && matchesAssessment;
    });
    
    // Apply sorting
    if (sortField) {
      filtered.sort((a, b) => {
        let valueA, valueB;

        switch (sortField) {
          case 'learner':
            valueA = (a.assignedToUser?.displayName || a.assignedToUser?.email || '').toLowerCase();
            valueB = (b.assignedToUser?.displayName || b.assignedToUser?.email || '').toLowerCase();
            break;
          case 'assessment':
            valueA = (a.assessment?.title || '').toLowerCase();
            valueB = (b.assessment?.title || '').toLowerCase();
            break;
          case 'status':
            valueA = a.status;
            valueB = b.status;
            break;
          case 'respondents':
            valueA = a.respondents?.length || 0;
            valueB = b.respondents?.length || 0;
            break;
          case 'dueDate':
            valueA = a.expiresAt ? new Date(a.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
            valueB = b.expiresAt ? new Date(b.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
            break;
          default:
            return 0;
        }

        // Handle comparison based on sort direction
        if (sortDirection === 'asc') {
          return valueA < valueB ? -1 : valueA > valueB ? 1 : 0;
        } else {
          return valueA > valueB ? -1 : valueA < valueB ? 1 : 0;
        }
      });
    }

    return filtered;
  }, [assignments, searchTerm, statusFilter, assessmentFilter, sortField, sortDirection]);

  // Get status badge with color coding
  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'pending':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending</Badge>;
      case 'in_progress':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">In Progress</Badge>;
      case 'completed':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>;
      case 'expired':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Expired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Get respondent status summary
  const getRespondentSummary = (respondents: Respondent[] | undefined) => {
    if (!respondents || respondents.length === 0) {
      return { total: 0, completed: 0, pending: 0, invited: 0, inProgress: 0 };
    }
    
    const completed = respondents.filter(r => r.status === 'completed').length;
    const inProgress = respondents.filter(r => r.status === 'in_progress').length;
    const invited = respondents.filter(r => r.status === 'invited' || r.status === 'reminded').length;
    
    return {
      total: respondents.length,
      completed,
      pending: inProgress + invited,
      invited,
      inProgress
    };
  };

  // Calculate completion percentage for respondents
  const getRespondentProgress = (respondents: Respondent[] | undefined, maxRespondents: number | null) => {
    if (!respondents || respondents.length === 0) return 0;
    
    const completed = respondents.filter(r => r.status === 'completed').length;
    const total = maxRespondents || respondents.length;
    
    if (total === 0) return 0;
    return Math.round((completed / total) * 100);
  };

  // Format date helper
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return format(new Date(dateString), 'MMM d, yyyy');
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setAssessmentFilter('all');
  };

  if (loadingAssignments) {
    return (
      <DashboardLayout>
        <div className="flex h-screen items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <Users className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">360° Assessment Status</h1>
          </div>
          <p className="text-gray-600">
            Track the status of 360° assessments and monitor respondent participation
          </p>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Assessment Overview</CardTitle>
                <CardDescription>
                  View status of assessments and respondent participation rates
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center"
              >
                {showFilters ? <FilterX className="h-4 w-4 mr-2" /> : <SlidersHorizontal className="h-4 w-4 mr-2" />}
                {showFilters ? 'Hide Filters' : 'Show Filters'}
              </Button>
            </div>
          </CardHeader>
          
          {showFilters && (
            <CardContent className="border-b pb-4">
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by learner name, email, assessment..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Assessment</label>
                    <Select value={assessmentFilter} onValueChange={setAssessmentFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Assessments" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Assessments</SelectItem>
                        {uniqueAssessments.map(assessment => (
                          <SelectItem key={assessment} value={assessment}>
                            {assessment}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1 block">Status</label>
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

                  <div className="flex items-end">
                    <Button 
                      variant="ghost" 
                      onClick={resetFilters}
                      className="flex items-center"
                    >
                      <FilterX className="h-4 w-4 mr-2" />
                      Reset Filters
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          )}
          
          <CardContent className="pt-4">
            {filteredAssignments.length === 0 ? (
              <div className="text-center py-6">
                <Users className="h-12 w-12 mx-auto text-muted-foreground opacity-50 mb-3" />
                <h3 className="text-lg font-medium text-muted-foreground mb-1">No assessments found</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {searchTerm || statusFilter !== 'all' || assessmentFilter !== 'all'
                    ? "Try adjusting your filters to see more results"
                    : "No 360° assessments have been assigned yet"}
                </p>
                {(searchTerm || statusFilter !== 'all' || assessmentFilter !== 'all') && (
                  <Button variant="outline" onClick={resetFilters}>
                    <FilterX className="h-4 w-4 mr-2" />
                    Reset Filters
                  </Button>
                )}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => toggleSort('learner')}
                    >
                      <div className="flex items-center">
                        Learner {getSortIcon('learner')}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => toggleSort('assessment')}
                    >
                      <div className="flex items-center">
                        Assessment {getSortIcon('assessment')}
                      </div>
                    </TableHead>
                    <TableHead>Assigned Date</TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => toggleSort('dueDate')}
                    >
                      <div className="flex items-center">
                        Due Date {getSortIcon('dueDate')}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => toggleSort('status')}
                    >
                      <div className="flex items-center">
                        Status {getSortIcon('status')}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => toggleSort('respondents')}
                    >
                      <div className="flex items-center">
                        Respondents {getSortIcon('respondents')}
                      </div>
                    </TableHead>
                    <TableHead>Completion</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAssignments.map((assignment) => {
                    const respondentSummary = getRespondentSummary(assignment.respondents);
                    const respondentProgress = getRespondentProgress(
                      assignment.respondents, 
                      assignment.assessment?.maxRespondents || null
                    );
                    
                    return (
                      <TableRow key={`assignment-${assignment.id}`}>
                        <TableCell className="font-medium">
                          {assignment.assignedToUser?.displayName || assignment.assignedToUser?.email || 'Unknown Learner'}
                        </TableCell>
                        <TableCell>
                          {assignment.assessment?.title || 'Untitled Assessment'}
                        </TableCell>
                        <TableCell>{formatDate(assignment.createdAt)}</TableCell>
                        <TableCell>{formatDate(assignment.expiresAt)}</TableCell>
                        <TableCell>
                          {getStatusBadge(assignment.status)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {respondentSummary.total} 
                              {assignment.assessment?.maxRespondents 
                                ? ` / ${assignment.assessment.maxRespondents}` 
                                : ""}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {respondentSummary.completed} completed, {respondentSummary.pending} pending
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Progress 
                              value={respondentProgress} 
                              className="h-2"
                              color={respondentProgress === 100 ? 'bg-green-500' : undefined}
                            />
                            <span className="text-xs text-muted-foreground">
                              {respondentProgress}% complete
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="flex items-center"
                            onClick={() => navigate(`/assessment-assignments/${assignment.id}`)}
                          >
                            <EyeIcon className="h-3.5 w-3.5 mr-1" />
                            Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
          <CardFooter className="flex justify-between border-t p-4">
            <div className="text-sm text-muted-foreground">
              Showing {filteredAssignments.length} of {assignments.length} assessments
            </div>
          </CardFooter>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Admin360AssessmentStatus;