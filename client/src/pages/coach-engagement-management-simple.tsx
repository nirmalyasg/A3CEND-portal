import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Loader2, 
  Building2, 
  Briefcase, 
  FileText, 
  Plus, 
  Edit,
  Users,
  DollarSign,
  Calendar,
  ArrowLeft,
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  User,
  Mail,
  Phone,
  Globe,
  MapPin,
  Target,
  TrendingUp,
  Activity
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';

// Types
interface ClientCompany {
  id: number;
  name: string;
  description: string | null;
  industry: string | null;
  website: string | null;
  status: string;
  createdAt: string;
  updatedAt: string | null;
}

interface Engagement {
  id: number;
  coachId: number;
  clientCompanyId: number;
  title: string;
  description: string | null;
  type: string;
  status: string;
  startDate: string;
  endDate: string | null;
  createdAt: string;
  updatedAt: string | null;
}

interface EngagementInvoice {
  id: number;
  engagementId: number;
  invoiceNumber: string;
  description: string | null;
  amount: number;
  currency: string;
  status: string;
  issueDate: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string | null;
}

interface CoachEngagementManagementProps {
  initialTab: string;
}

interface CoachingSession {
  id: number;
  coachId: number;
  learnerId: number;
  title: string;
  description: string | null;
  scheduledDate: string;
  duration: number;
  status: string;
  createdAt: string;
  updatedAt: string | null;
  learnerName?: string;
  learnerEmail?: string;
  engagementId?: number;
}

interface EngagementCoachee {
  id: number;
  engagementId: number;
  userId: number;
  assignedAt: string;
  user: {
    id: number;
    displayName: string;
    email: string;
    profileImage: string | null;
  };
  completedSessions: number;
  pendingSessions: number;
  totalSessions: number;
  lastSessionDate: string | null;
  nextSessionDate: string | null;
}

export default function CoachEngagementManagement({ initialTab }: CoachEngagementManagementProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Map coach dashboard tabs to engagement management tabs
  const getEngagementTab = (dashboardTab: string) => {
    switch (dashboardTab) {
      case "clients":
        return "companies";
      case "engagements":
        return "engagements";
      case "invoices":
        return "invoices";
      default:
        return "companies";
    }
  };

  const [selectedTab, setSelectedTab] = useState(getEngagementTab(initialTab));
  const [selectedClient, setSelectedClient] = useState<ClientCompany | null>(null);
  const [selectedEngagement, setSelectedEngagement] = useState<Engagement | null>(null);
  const [showClientDetails, setShowClientDetails] = useState(false);
  const [showEngagementDetails, setShowEngagementDetails] = useState(false);

  // Update selected tab when initialTab changes
  useEffect(() => {
    setSelectedTab(getEngagementTab(initialTab));
  }, [initialTab]);

  // Queries
  const { data: companies, isLoading: companiesLoading } = useQuery<ClientCompany[]>({
    queryKey: ['/api/engagement/client-companies'],
    enabled: !!user,
  });

  const { data: engagements, isLoading: engagementsLoading } = useQuery<Engagement[]>({
    queryKey: ['/api/engagement/engagements'],
    enabled: !!user,
  });

  const { data: invoices, isLoading: invoicesLoading } = useQuery<EngagementInvoice[]>({
    queryKey: ['/api/engagement/invoices'],
    enabled: !!user,
  });

  // Additional queries for detailed views
  const { data: clientEngagements, isLoading: clientEngagementsLoading } = useQuery<Engagement[]>({
    queryKey: ['/api/engagement/client-engagements', selectedClient?.id],
    enabled: !!user && !!selectedClient,
  });

  const { data: engagementCoachees, isLoading: engagementCoacheesLoading } = useQuery<EngagementCoachee[]>({
    queryKey: ['/api/engagement/coachees', selectedEngagement?.id],
    enabled: !!user && !!selectedEngagement,
  });

  const { data: engagementSessions, isLoading: engagementSessionsLoading } = useQuery<CoachingSession[]>({
    queryKey: ['/api/engagement/sessions', selectedEngagement?.id],
    enabled: !!user && !!selectedEngagement,
  });

  const { data: engagementInvoices, isLoading: engagementInvoicesLoading } = useQuery<EngagementInvoice[]>({
    queryKey: ['/api/engagement/engagement-invoices', selectedEngagement?.id],
    enabled: !!user && !!selectedEngagement,
  });

  const getCompanyName = (companyId: number) => {
    const company = companies?.find(c => c.id === companyId);
    return company?.name || "Unknown Company";
  };

  // Handlers for detailed views
  const handleViewClientDetails = (client: ClientCompany) => {
    setSelectedClient(client);
    setShowClientDetails(true);
  };

  const handleViewEngagementDetails = (engagement: Engagement) => {
    setSelectedEngagement(engagement);
    setShowEngagementDetails(true);
  };

  const handleCloseClientDetails = () => {
    setShowClientDetails(false);
    setSelectedClient(null);
  };

  const handleCloseEngagementDetails = () => {
    setShowEngagementDetails(false);
    setSelectedEngagement(null);
  };

  // Helper functions for engagement data
  const getEngagementsByClient = (clientId: number) => {
    return engagements?.filter(e => e.clientCompanyId === clientId) || [];
  };

  const getInvoicesByEngagement = (engagementId: number) => {
    return invoices?.filter(i => i.engagementId === engagementId) || [];
  };

  const getActiveEngagements = (clientId: number) => {
    return getEngagementsByClient(clientId).filter(e => e.status === 'active');
  };

  const getPastEngagements = (clientId: number) => {
    return getEngagementsByClient(clientId).filter(e => e.status === 'completed' || e.status === 'cancelled');
  };

  const getTotalInvoiceAmount = (engagementId: number) => {
    return getInvoicesByEngagement(engagementId).reduce((sum, invoice) => sum + invoice.amount, 0);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'paid': return 'bg-green-100 text-green-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Engagement Management</h1>
          <p className="text-muted-foreground">
            Manage your client companies, engagements, and invoices
          </p>
        </div>
      </div>

      {/* Main Content */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="companies">Client Companies</TabsTrigger>
          <TabsTrigger value="engagements">Engagements</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>

        {/* Client Companies Tab */}
        <TabsContent value="companies" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Client Companies</h2>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Company
            </Button>
          </div>

          {companiesLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <div className="grid gap-4">
              {companies?.map((company) => (
                <Card key={company.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Building2 className="h-5 w-5" />
                          {company.name}
                        </CardTitle>
                        <CardDescription>
                          {company.industry && (
                            <span className="text-sm text-muted-foreground">
                              {company.industry}
                            </span>
                          )}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(company.status)}>
                          {company.status}
                        </Badge>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleViewClientDetails(company)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-2">
                      {company.description || "No description available"}
                    </p>
                    {company.website && (
                      <p className="text-sm text-blue-600">
                        🌐 {company.website}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Engagements Tab */}
        <TabsContent value="engagements" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Engagements</h2>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Engagement
            </Button>
          </div>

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
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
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
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Invoices</h2>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
          </div>

          {invoicesLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <div className="grid gap-4">
              {invoices?.map((invoice) => (
                <Card key={invoice.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <FileText className="h-5 w-5" />
                          {invoice.invoiceNumber}
                        </CardTitle>
                        <CardDescription>
                          {invoice.description}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(invoice.status)}>
                          {invoice.status}
                        </Badge>
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex items-center gap-4 text-sm">
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4" />
                          {invoice.amount.toFixed(2)} {invoice.currency}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          Due: {format(parseISO(invoice.dueDate), 'MMM dd, yyyy')}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Client Details Dialog */}
      <Dialog open={showClientDetails} onOpenChange={setShowClientDetails}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {selectedClient?.name}
            </DialogTitle>
            <DialogDescription>
              Client company details and engagement history
            </DialogDescription>
          </DialogHeader>
          
          {selectedClient && (
            <div className="space-y-6">
              {/* Company Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Company Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Name</label>
                      <p className="text-sm">{selectedClient.name}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Industry</label>
                      <p className="text-sm">{selectedClient.industry || 'Not specified'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Status</label>
                      <Badge className={getStatusColor(selectedClient.status)}>
                        {selectedClient.status}
                      </Badge>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Website</label>
                      <p className="text-sm">{selectedClient.website || 'Not provided'}</p>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Description</label>
                    <p className="text-sm">{selectedClient.description || 'No description available'}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Active Engagements */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    Active Engagements ({getActiveEngagements(selectedClient.id).length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {getActiveEngagements(selectedClient.id).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No active engagements</p>
                  ) : (
                    <div className="space-y-4">
                      {getActiveEngagements(selectedClient.id).map((engagement) => (
                        <div key={engagement.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-medium">{engagement.title}</h4>
                            <Badge className={getStatusColor(engagement.status)}>
                              {engagement.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{engagement.description}</p>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              Started: {format(parseISO(engagement.startDate), 'MMM dd, yyyy')}
                            </span>
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              Revenue: ${getTotalInvoiceAmount(engagement.id).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Past Engagements */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CheckCircle className="h-5 w-5" />
                    Past Engagements ({getPastEngagements(selectedClient.id).length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {getPastEngagements(selectedClient.id).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No past engagements</p>
                  ) : (
                    <div className="space-y-4">
                      {getPastEngagements(selectedClient.id).map((engagement) => (
                        <div key={engagement.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-medium">{engagement.title}</h4>
                            <Badge className={getStatusColor(engagement.status)}>
                              {engagement.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{engagement.description}</p>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {format(parseISO(engagement.startDate), 'MMM dd, yyyy')} - 
                              {engagement.endDate ? format(parseISO(engagement.endDate), 'MMM dd, yyyy') : 'Ongoing'}
                            </span>
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              Total: ${getTotalInvoiceAmount(engagement.id).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* All Invoices for this client */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    All Invoices
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const clientInvoices = invoices?.filter(invoice => 
                      getEngagementsByClient(selectedClient.id).some(eng => eng.id === invoice.engagementId)
                    ) || [];
                    
                    return clientInvoices.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No invoices found</p>
                    ) : (
                      <div className="space-y-4">
                        {clientInvoices.map((invoice) => (
                          <div key={invoice.id} className="border rounded-lg p-4">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h4 className="font-medium">{invoice.invoiceNumber}</h4>
                                <p className="text-sm text-muted-foreground">{invoice.description}</p>
                              </div>
                              <Badge className={getStatusColor(invoice.status)}>
                                {invoice.status}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <DollarSign className="h-4 w-4" />
                                {invoice.amount.toFixed(2)} {invoice.currency}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                Due: {format(parseISO(invoice.dueDate), 'MMM dd, yyyy')}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Engagement Details Dialog */}
      <Dialog open={showEngagementDetails} onOpenChange={setShowEngagementDetails}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              {selectedEngagement?.title}
            </DialogTitle>
            <DialogDescription>
              Engagement details, coachees, sessions, and invoices
            </DialogDescription>
          </DialogHeader>
          
          {selectedEngagement && (
            <div className="space-y-6">
              {/* Engagement Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Engagement Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Title</label>
                      <p className="text-sm">{selectedEngagement.title}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Client</label>
                      <p className="text-sm">{getCompanyName(selectedEngagement.clientCompanyId)}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Type</label>
                      <p className="text-sm">{selectedEngagement.type}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Status</label>
                      <Badge className={getStatusColor(selectedEngagement.status)}>
                        {selectedEngagement.status}
                      </Badge>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Start Date</label>
                      <p className="text-sm">{format(parseISO(selectedEngagement.startDate), 'MMM dd, yyyy')}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">End Date</label>
                      <p className="text-sm">
                        {selectedEngagement.endDate ? format(parseISO(selectedEngagement.endDate), 'MMM dd, yyyy') : 'Ongoing'}
                      </p>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Description</label>
                    <p className="text-sm">{selectedEngagement.description || 'No description available'}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Mapped Coachees */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Mapped Coachees
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {engagementCoacheesLoading ? (
                    <div className="flex justify-center py-4">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : engagementCoachees && engagementCoachees.length > 0 ? (
                    <div className="space-y-4">
                      {engagementCoachees.map((coachee) => (
                        <div key={coachee.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                <User className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <h4 className="font-medium">{coachee.user.displayName}</h4>
                                <p className="text-sm text-muted-foreground">{coachee.user.email}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium">
                                {coachee.completedSessions || 0} / {coachee.totalSessions || 0} sessions
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {coachee.pendingSessions || 0} pending
                              </p>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Assigned: </span>
                              {format(parseISO(coachee.assignedAt), 'MMM dd, yyyy')}
                            </div>
                            <div>
                              <span className="text-muted-foreground">Last session: </span>
                              {coachee.lastSessionDate ? format(parseISO(coachee.lastSessionDate), 'MMM dd, yyyy') : 'No sessions yet'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No coachees assigned to this engagement</p>
                  )}
                </CardContent>
              </Card>

              {/* Sessions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Sessions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {engagementSessionsLoading ? (
                    <div className="flex justify-center py-4">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : engagementSessions && engagementSessions.length > 0 ? (
                    <div className="space-y-4">
                      {engagementSessions.map((session) => (
                        <div key={session.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-medium">{session.title}</h4>
                              <p className="text-sm text-muted-foreground">{session.learnerName}</p>
                            </div>
                            <Badge className={getStatusColor(session.status)}>
                              {session.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {format(parseISO(session.scheduledDate), 'MMM dd, yyyy HH:mm')}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {session.duration} minutes
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No sessions scheduled for this engagement</p>
                  )}
                </CardContent>
              </Card>

              {/* Invoices */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Invoices
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {engagementInvoicesLoading ? (
                    <div className="flex justify-center py-4">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : (
                    <>
                      {getInvoicesByEngagement(selectedEngagement.id).length === 0 ? (
                        <p className="text-sm text-muted-foreground">No invoices for this engagement</p>
                      ) : (
                        <div className="space-y-4">
                          {getInvoicesByEngagement(selectedEngagement.id).map((invoice) => (
                            <div key={invoice.id} className="border rounded-lg p-4">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h4 className="font-medium">{invoice.invoiceNumber}</h4>
                                  <p className="text-sm text-muted-foreground">{invoice.description}</p>
                                </div>
                                <Badge className={getStatusColor(invoice.status)}>
                                  {invoice.status}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <DollarSign className="h-4 w-4" />
                                  {invoice.amount.toFixed(2)} {invoice.currency}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-4 w-4" />
                                  Due: {format(parseISO(invoice.dueDate), 'MMM dd, yyyy')}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}