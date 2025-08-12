import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  Loader2, 
  Briefcase, 
  FileText, 
  Plus, 
  Edit,
  Calendar,
  Eye,
  Activity,
  Trash2,
  MoreHorizontal,
  Search
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';


// Types
interface ClientCompany {
  id: number;
  name: string;
  email: string;
  type: 'company' | 'individual';
}

interface Engagement {
  id: number;
  title: string;
  description: string;
  clientCompanyId: number;
  type: string;
  status: string;
  startDate: string;
  endDate: string;
}

export default function EngagementsOnly() {
  console.log('🔵 RENDERING EngagementsOnly component');
  
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedEngagementForInvoice, setSelectedEngagementForInvoice] = useState<Engagement | null>(null);
  const [showInvoiceManagement, setShowInvoiceManagement] = useState(false);
  const [editingEngagement, setEditingEngagement] = useState<Engagement | null>(null);
  const [editEngagementOpen, setEditEngagementOpen] = useState(false);
  const [filters, setFilters] = useState({
    client: '',
    status: '',
    type: '',
    dateRange: ''
  });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [engagementToDelete, setEngagementToDelete] = useState<Engagement | null>(null);

  // Get coaching company profile first
  const { data: coachingCompany } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
    enabled: !!user && user.userType === 'coaching_company',
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  const isCoachingCompany = user?.userType === 'coaching_company';

  // Queries with proper configuration to prevent infinite loading
  const { data: companiesResponse, isLoading: companiesLoading } = useQuery<{ success: boolean; data: ClientCompany[] }>({
    queryKey: ['/api/engagement/client-companies'],
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
    retry: 3,
  });

  const { data: engagementsResponse, isLoading: engagementsLoading } = useQuery<{ success: boolean; data: Engagement[] }>({
    queryKey: ['/api/engagement/engagements'],
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
    retry: 3,
  });

  const companies = companiesResponse?.data || [];
  const allEngagements = engagementsResponse?.data || [];

  // Debug logging
  console.log('🔍 EngagementsOnly Debug:', {
    user: !!user,
    userType: user?.userType,
    companiesLoading,
    engagementsLoading,
    companiesResponse: !!companiesResponse,
    engagementsResponse: !!engagementsResponse,
    companiesCount: companies.length,
    engagementsCount: allEngagements.length,
    companiesData: companiesResponse?.data?.length || 0,
    engagementsData: engagementsResponse?.data?.length || 0
  });

  // Filter engagements based on current filters
  const filteredEngagements = allEngagements.filter(engagement => {
    if (filters.client && engagement.clientCompanyId.toString() !== filters.client) return false;
    if (filters.status && engagement.status !== filters.status) return false;
    if (filters.type && engagement.type !== filters.type) return false;
    
    if (filters.dateRange) {
      const now = new Date();
      const startDate = new Date(engagement.startDate);
      const endDate = new Date(engagement.endDate);
      
      switch (filters.dateRange) {
        case 'current':
          if (startDate.getMonth() !== now.getMonth() || startDate.getFullYear() !== now.getFullYear()) return false;
          break;
        case 'upcoming':
          if (startDate <= now) return false;
          break;
        case 'past':
          if (endDate >= now) return false;
          break;
      }
    }
    
    return true;
  });

  const getCompanyName = (companyId: number) => {
    const company = companies?.find(c => c.id === companyId);
    return company?.name || "Unknown Company";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleViewEngagementDetails = (engagement: Engagement) => {
    // Set context for navigation routing
    sessionStorage.setItem('navigationContext', 'coaching-company');
    navigate(`/engagement-details/${engagement.id}`);
  };

  const handleEditEngagement = (engagement: Engagement) => {
    setEditingEngagement(engagement);
    setEditEngagementOpen(true);
  };

  const editEngagementMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<Engagement> }) => {
      return apiRequest('PUT', `/api/engagement/engagements/${data.id}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      setEditEngagementOpen(false);
      setEditingEngagement(null);
      toast({ title: 'Engagement updated successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error updating engagement', description: error.message, variant: 'destructive' });
    },
  });

  const deleteEngagementMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/engagement/engagements/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      setDeleteDialogOpen(false);
      setEngagementToDelete(null);
      toast({ title: 'Engagement deleted successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error deleting engagement', description: error.message, variant: 'destructive' });
    },
  });

  const handleDeleteEngagement = (engagement: Engagement) => {
    setEngagementToDelete(engagement);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (engagementToDelete) {
      deleteEngagementMutation.mutate(engagementToDelete.id);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Engagement Management</h2>
          <p className="text-muted-foreground">View and manage all your engagements</p>
        </div>
        {isCoachingCompany && (
          <Button onClick={() => navigate('/coaching-company/dashboard?tab=setup')}>
            <Plus className="h-4 w-4 mr-2" />
            Create New Engagement
          </Button>
        )}
      </div>
      
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium">Client</label>
              <select 
                className="w-full mt-1 p-2 border rounded-md"
                value={filters.client}
                onChange={(e) => setFilters({...filters, client: e.target.value})}
              >
                <option value="">All Clients</option>
                {companies.map(company => (
                  <option key={company.id} value={company.id.toString()}>{company.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Status</label>
              <select 
                className="w-full mt-1 p-2 border rounded-md"
                value={filters.status}
                onChange={(e) => setFilters({...filters, status: e.target.value})}
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="paused">Paused</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Type</label>
              <select 
                className="w-full mt-1 p-2 border rounded-md"
                value={filters.type}
                onChange={(e) => setFilters({...filters, type: e.target.value})}
              >
                <option value="">All Types</option>
                <option value="individual">Individual</option>
                <option value="group">Group</option>
                <option value="corporate_training">Corporate Training</option>
                <option value="consulting">Consulting</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Date Range</label>
              <select 
                className="w-full mt-1 p-2 border rounded-md"
                value={filters.dateRange}
                onChange={(e) => setFilters({...filters, dateRange: e.target.value})}
              >
                <option value="">All Dates</option>
                <option value="current">Current Month</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Engagements List */}
      {engagementsLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : filteredEngagements.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No engagements found</h3>
            <p className="text-muted-foreground mb-4">
              {allEngagements.length === 0 
                ? "You haven't created any engagements yet." 
                : "No engagements match your current filters."}
            </p>
            {isCoachingCompany && allEngagements.length === 0 && (
              <Button onClick={() => navigate('/coaching-company/dashboard?tab=setup')}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Engagement
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              Showing {filteredEngagements.length} of {allEngagements.length} engagements
            </p>
          </div>
          
          <div className="grid gap-4">
            {filteredEngagements.map((engagement) => (
            <Card key={engagement.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Briefcase className="h-5 w-5" />
                      {engagement.title}
                    </CardTitle>
                    <CardDescription>
                      {getCompanyName(engagement.clientCompanyId)}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(engagement.status)}>
                      {engagement.status}
                    </Badge>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleViewEngagementDetails(engagement)}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEditEngagement(engagement)}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setSelectedEngagementForInvoice(engagement);
                          setShowInvoiceManagement(true);
                        }}>
                          <FileText className="h-4 w-4 mr-2" />
                          Manage Invoices
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleDeleteEngagement(engagement)}
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    {engagement.description || "No description available"}
                  </p>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {format(parseISO(engagement.startDate), 'MMM dd, yyyy')}
                    </span>
                    <span>Type: {engagement.type}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Engagement</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{engagementToDelete?.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteEngagementMutation.isPending}
            >
              {deleteEngagementMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}