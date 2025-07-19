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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Loader2, 
  Briefcase, 
  FileText, 
  Plus, 
  Edit,
  Calendar,
  Eye,
  Activity
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';
import EngagementSetupFlow from '@/components/engagement/EngagementSetupFlow';
import CoachingCompanyEngagementWizard from '@/components/engagement/coaching-company-engagement-wizard';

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
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showFlowDialog, setShowFlowDialog] = useState(false);
  const [selectedEngagementForInvoice, setSelectedEngagementForInvoice] = useState<Engagement | null>(null);
  const [showInvoiceManagement, setShowInvoiceManagement] = useState(false);
  const [editingEngagement, setEditingEngagement] = useState<Engagement | null>(null);
  const [editEngagementOpen, setEditEngagementOpen] = useState(false);

  // Get coaching company profile first
  const { data: coachingCompany } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
    queryFn: () => apiRequest('/api/coaching-companies/profile/me'),
    enabled: !!user && user.userType === 'coaching_company',
  });

  const isCoachingCompany = user?.userType === 'coaching_company';

  // Queries
  const { data: companiesResponse, isLoading: companiesLoading } = useQuery<{ success: boolean; data: ClientCompany[] }>({
    queryKey: ['/api/engagement/client-companies'],
    enabled: !!user,
  });

  const { data: engagementsResponse, isLoading: engagementsLoading } = useQuery<{ success: boolean; data: Engagement[] }>({
    queryKey: ['/api/engagement/engagements'],
    enabled: !!user,
  });

  const companies = companiesResponse?.data || [];
  const engagements = engagementsResponse?.data || [];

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
    navigate(`/engagement-details/${engagement.id}`);
  };

  const handleEditEngagement = (engagement: Engagement) => {
    setEditingEngagement(engagement);
    setEditEngagementOpen(true);
  };

  const editEngagementMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<Engagement> }) => {
      return apiRequest(`/api/engagement/engagements/${data.id}`, {
        method: 'PUT',
        body: data.updates,
      });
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

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex justify-between items-center">
        <div className="flex gap-4">
          <Button onClick={() => navigate('/coach-dashboard?tab=clients')}>
            <Briefcase className="h-4 w-4 mr-2" />
            Manage Clients
          </Button>
          <Button onClick={() => navigate('/coach-dashboard?tab=invoices')}>
            <FileText className="h-4 w-4 mr-2" />
            Manage Invoices
          </Button>
        </div>
      </div>
      
      {/* Flow Introduction Card */}
      <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-700">
            <Activity className="h-5 w-5" />
            New Engagement Flow
          </CardTitle>
          <CardDescription className="text-green-600">
            Set up a complete engagement with guided steps: client selection, engagement details, participant management, and invoice configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => setShowFlowDialog(true)} className="bg-green-600 hover:bg-green-700">
            <Plus className="h-4 w-4 mr-2" />
            Start Engagement Setup Flow
          </Button>
        </CardContent>
      </Card>

      {/* Engagements List */}
      {engagementsLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-4">
          {engagements?.map((engagement) => (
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
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleViewEngagementDetails(engagement)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleEditEngagement(engagement)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => {
                        setSelectedEngagementForInvoice(engagement);
                        setShowInvoiceManagement(true);
                      }}
                    >
                      <FileText className="h-4 w-4" />
                    </Button>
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
      )}

      {/* Setup Flow Dialog */}
      <Dialog open={showFlowDialog} onOpenChange={setShowFlowDialog}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isCoachingCompany ? "Create New Engagement" : "Engagement Setup Flow"}
            </DialogTitle>
            <DialogDescription>
              {isCoachingCompany 
                ? "Use our guided wizard to create a comprehensive engagement with coach assignments"
                : "Complete engagement setup with client selection, engagement details, participants, and invoice configuration"
              }
            </DialogDescription>
          </DialogHeader>
          {isCoachingCompany ? (
            <CoachingCompanyEngagementWizard 
              onComplete={() => {
                setShowFlowDialog(false);
                queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
                queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
              }}
              onCancel={() => setShowFlowDialog(false)}
            />
          ) : (
            <EngagementSetupFlow 
              coachId={0}
              onSuccess={() => {
                setShowFlowDialog(false);
                queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
              }}
              onCancel={() => setShowFlowDialog(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}