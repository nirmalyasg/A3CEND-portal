import React, { useState, useEffect } from 'react';
import { apiRequest } from '@/lib/queryClient';
import { useQuery } from '@tanstack/react-query';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChevronDown, ChevronUp, Search, RefreshCw } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { Link } from 'wouter';
import { useToast } from "@/hooks/use-toast";

// Types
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

// Helper function to calculate respondent progress percentages
const calculateRespondentProgress = (respondents: Respondent[] | undefined) => {
  if (!respondents || respondents.length === 0) {
    return { total: 0, completed: 0, percentage: 0 };
  }
  
  const completed = respondents.filter(r => r.status === 'completed').length;
  const total = respondents.length;
  const percentage = Math.round((completed / total) * 100);
  
  return { total, completed, percentage };
};

// Helper function to get status badge color
const getStatusBadgeColor = (status: string) => {
  switch(status) {
    case 'completed':
      return 'bg-green-100 text-green-800 border-green-300';
    case 'in_progress':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'expired':
      return 'bg-red-100 text-red-800 border-red-300';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300';
  }
};

// Sort types
type SortField = 'learner' | 'assessment' | 'status' | 'respondents' | 'dueDate' | '';
type SortDirection = 'asc' | 'desc';

// Main component
const Admin360AssessmentStatus: React.FC = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<SortField>('');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  
  // Fetch all 360 assessment assignments with details
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['/api/assessments-360/admin/all-assignments'],
    queryFn: () => apiRequest('/api/assessments-360/admin/all-assignments'),
  });
  
  // Toggle sort when a column header is clicked
  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };
  
  // Get sort icon for column headers
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? <ChevronUp className="inline w-4 h-4" /> : <ChevronDown className="inline w-4 h-4" />;
  };
  
  // Filter and sort the assignments
  const filteredAndSortedAssignments = React.useMemo(() => {
    if (!data?.data) return [];
    
    let filtered = data.data.filter((assignment: AssessmentAssignment) => {
      // Filter by status
      if (statusFilter !== 'all' && assignment.status !== statusFilter) {
        return false;
      }
      
      // Filter by search term
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const learnerName = assignment.assignedToUser?.displayName || assignment.assignedToUser?.username || '';
        const assessmentTitle = assignment.assessment?.title || '';
        
        return (
          learnerName.toLowerCase().includes(searchLower) ||
          assessmentTitle.toLowerCase().includes(searchLower)
        );
      }
      
      return true;
    });
    
    // Sort the filtered data
    if (sortField) {
      filtered.sort((a: AssessmentAssignment, b: AssessmentAssignment) => {
        let comparison = 0;
        
        switch (sortField) {
          case 'learner':
            const aName = a.assignedToUser?.displayName || a.assignedToUser?.username || '';
            const bName = b.assignedToUser?.displayName || b.assignedToUser?.username || '';
            comparison = aName.localeCompare(bName);
            break;
            
          case 'assessment':
            const aTitle = a.assessment?.title || '';
            const bTitle = b.assessment?.title || '';
            comparison = aTitle.localeCompare(bTitle);
            break;
            
          case 'status':
            comparison = a.status.localeCompare(b.status);
            break;
            
          case 'respondents':
            const aProgress = calculateRespondentProgress(a.respondents).percentage;
            const bProgress = calculateRespondentProgress(b.respondents).percentage;
            comparison = aProgress - bProgress;
            break;
            
          case 'dueDate':
            const aDate = a.expiresAt ? new Date(a.expiresAt).getTime() : Infinity;
            const bDate = b.expiresAt ? new Date(b.expiresAt).getTime() : Infinity;
            comparison = aDate - bDate;
            break;
        }
        
        return sortDirection === 'asc' ? comparison : -comparison;
      });
    }
    
    return filtered;
  }, [data, searchTerm, statusFilter, sortField, sortDirection]);
  
  // Handle manual refresh
  const handleRefresh = () => {
    refetch().then(() => {
      toast({
        title: "Data refreshed",
        description: "Assessment assignments have been updated.",
      });
    });
  };
  
  if (isError) {
    return (
      <div className="container mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">360 Assessment Status</h1>
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          Error loading assessment assignments. Please try again later.
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">360 Assessment Status</h1>
        <Button variant="outline" onClick={handleRefresh}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Assessment Assignments</CardTitle>
          <CardDescription>
            Track the status of 360 assessments and respondent completion rates.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {/* Filters */}
          <div className="flex justify-between mb-4 space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search by learner or assessment..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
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
          
          {/* Assessment Assignments Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort('learner')}>
                    Learner {getSortIcon('learner')}
                  </TableHead>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort('assessment')}>
                    Assessment {getSortIcon('assessment')}
                  </TableHead>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort('status')}>
                    Status {getSortIcon('status')}
                  </TableHead>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort('respondents')}>
                    Respondents {getSortIcon('respondents')}
                  </TableHead>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort('dueDate')}>
                    Due Date {getSortIcon('dueDate')}
                  </TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  // Loading state
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-9 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredAndSortedAssignments.length === 0 ? (
                  // No results found
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-4">
                      No assessment assignments found.
                    </TableCell>
                  </TableRow>
                ) : (
                  // Results
                  filteredAndSortedAssignments.map((assignment: AssessmentAssignment) => {
                    const { total, completed, percentage } = calculateRespondentProgress(assignment.respondents);
                    return (
                      <TableRow key={assignment.id}>
                        <TableCell>
                          {assignment.assignedToUser?.displayName || assignment.assignedToUser?.username || 'Unknown User'}
                        </TableCell>
                        <TableCell>
                          {assignment.assessment?.title || 'Unknown Assessment'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getStatusBadgeColor(assignment.status)}>
                            {assignment.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="text-sm">
                              {completed} of {total} completed
                            </span>
                            <div className="w-full bg-gray-200 rounded-full h-2.5 mt-1">
                              <div 
                                className="bg-blue-600 h-2.5 rounded-full" 
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {assignment.expiresAt ? (
                            format(new Date(assignment.expiresAt), 'MMM d, yyyy')
                          ) : (
                            <span className="text-gray-500">No due date</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" asChild>
                            <Link to={`/assessment-assignment/${assignment.id}`}>
                              View Details
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          
          {/* Results count */}
          {!isLoading && (
            <div className="text-sm text-gray-500 mt-4">
              Showing {filteredAndSortedAssignments.length} of {data?.data?.length || 0} assessment assignments
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Admin360AssessmentStatus;