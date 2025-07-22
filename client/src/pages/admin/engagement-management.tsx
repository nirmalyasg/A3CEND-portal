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
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Building2, 
  Briefcase, 
  FileText, 
  Plus, 
  Edit,
  Users,
  DollarSign,
  Calendar,
  Eye,
  Trash2,
  UserPlus,
  Settings,
  TrendingUp,
  Activity,
  Clock,
  CheckCircle,
  AlertCircle,
  Search,
  Filter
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
  offeringType: string;
  billingCycle: string;
  createdAt: string;
  updatedAt: string | null;
  clientCompany?: ClientCompany;
  coach?: any;
}

interface EngagementCoachee {
  id: number;
  engagementId: number;
  userId: number;
  role: string;
  status: string;
  joinedAt: string;
  notes: string | null;
  user?: any;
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

interface CoachingSession {
  id: number;
  coachId: number;
  learnerId: number;
  engagementId: number | null;
  topic: string;
  scheduledAt: string;
  duration: number;
  status: string;
  sessionRate: number | null;
  billableHours: number | null;
}

const AdminEngagementManagement: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // State
  const [selectedTab, setSelectedTab] = useState('overview');
  const [selectedEngagement, setSelectedEngagement] = useState<Engagement | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showCoacheeDialog, setShowCoacheeDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Queries
  const { data: companiesResponse, isLoading: companiesLoading } = useQuery<{ success: boolean; data: ClientCompany[] }>({
    queryKey: ['/api/engagement/client-companies'],
    enabled: !!user,
  });

  const { data: engagementsResponse, isLoading: engagementsLoading } = useQuery<{ success: boolean; data: Engagement[] }>({
    queryKey: ['/api/engagement/engagements'],
    enabled: !!user,
  });

  const { data: invoicesResponse, isLoading: invoicesLoading } = useQuery<{ success: boolean; data: EngagementInvoice[] }>({
    queryKey: ['/api/engagement/invoices/all'],
    queryFn: () => apiRequest('GET', '/api/engagement/invoices/all'),
    enabled: !!user,
  });

  const { data: allUsersResponse } = useQuery<{ success: boolean; data: any[] }>({
    queryKey: ['/api/admin/users'],
    enabled: !!user,
  });

  const { data: allCoachesResponse } = useQuery<{ success: boolean; data: any[] }>({
    queryKey: ['/api/admin/coaches'],
    enabled: !!user,
  });

  // Extract data from response objects
  const companies = companiesResponse?.data || [];
  const engagements = engagementsResponse?.data || [];
  const invoices = invoicesResponse?.data || [];
  const allUsers = allUsersResponse?.data || [];
  const allCoaches = allCoachesResponse?.data || [];

  // Filtered data
  const filteredEngagements = engagements.filter(engagement => {
    const matchesSearch = engagement.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         engagement.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         companies.find(c => c.id === engagement.clientCompanyId)?.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || engagement.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Create engagement mutation
  const createEngagementMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('/api/engagement/engagements', {
        method: 'POST',
        body: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      setShowCreateDialog(false);
      toast({ title: 'Engagement created successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error creating engagement', description: error.message, variant: 'destructive' });
    },
  });

  // Create client company mutation
  const createClientMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('/api/engagement/client-companies', {
        method: 'POST',
        body: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      toast({ title: 'Client company created successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error creating client company', description: error.message, variant: 'destructive' });
    },
  });

  // Add coachee to engagement mutation
  const addCoacheeMutation = useMutation({
    mutationFn: async ({ engagementId, coacheeData }: { engagementId: number; coacheeData: any }) => {
      return apiRequest(`/api/engagement/engagements/${engagementId}/coachees`, {
        method: 'POST',
        body: coacheeData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      setShowCoacheeDialog(false);
      toast({ title: 'Coachee added to engagement successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error adding coachee to engagement', description: error.message, variant: 'destructive' });
    },
  });

  // Helper functions
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCompanyName = (companyId: number) => {
    const company = companies.find(c => c.id === companyId);
    return company?.name || 'Unknown Company';
  };

  const getCoachName = (coachId: number) => {
    const coach = allCoaches.find(c => c.id === coachId);
    return coach?.name || 'Unknown Coach';
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount / 100);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Engagement Management</h1>
          <p className="text-muted-foreground">
            Manage client companies, engagements, coachees, and invoices
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Engagement
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Engagements</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{engagements.length}</div>
            <p className="text-xs text-muted-foreground">
              {engagements.filter(e => e.status === 'active').length} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Client Companies</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{companies.length}</div>
            <p className="text-xs text-muted-foreground">
              {companies.filter(c => c.status === 'active').length} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(invoices.reduce((sum, inv) => sum + inv.amount, 0))}
            </div>
            <p className="text-xs text-muted-foreground">
              {invoices.filter(i => i.status === 'paid').length} paid invoices
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Coaches</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(engagements.filter(e => e.status === 'active').map(e => e.coachId)).size}
            </div>
            <p className="text-xs text-muted-foreground">
              {allCoaches.length} total coaches
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="engagements">Engagements</TabsTrigger>
          <TabsTrigger value="companies">Companies</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>

        {/* Engagements Tab */}
        <TabsContent value="engagements" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search engagements..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Engagement
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Engagement List</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Client Company</TableHead>
                    <TableHead>Coach</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEngagements.map((engagement) => (
                    <TableRow key={engagement.id}>
                      <TableCell className="font-medium">{engagement.title}</TableCell>
                      <TableCell>{getCompanyName(engagement.clientCompanyId)}</TableCell>
                      <TableCell>{getCoachName(engagement.coachId)}</TableCell>
                      <TableCell>{engagement.offeringType}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(engagement.status)}>
                          {engagement.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(parseISO(engagement.startDate), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedEngagement(engagement);
                              setShowCoacheeDialog(true);
                            }}
                          >
                            <UserPlus className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Companies Tab */}
        <TabsContent value="companies" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Client Companies</h2>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Company
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Add New Client Company</DialogTitle>
                  <DialogDescription>
                    Create a new client company to manage engagements
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="company-name" className="text-right">
                      Name
                    </Label>
                    <Input
                      id="company-name"
                      placeholder="Company name"
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="company-industry" className="text-right">
                      Industry
                    </Label>
                    <Input
                      id="company-industry"
                      placeholder="Industry"
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="company-website" className="text-right">
                      Website
                    </Label>
                    <Input
                      id="company-website"
                      placeholder="https://example.com"
                      className="col-span-3"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit">Create Company</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {companies.map((company) => (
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
                      <Button variant="ghost" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium">Active Engagements</p>
                      <p className="text-2xl font-bold">
                        {engagements.filter(e => e.clientCompanyId === company.id && e.status === 'active').length}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Total Revenue</p>
                      <p className="text-2xl font-bold">
                        {formatCurrency(
                          invoices
                            .filter(i => engagements.find(e => e.id === i.engagementId && e.clientCompanyId === company.id))
                            .reduce((sum, inv) => sum + inv.amount, 0)
                        )}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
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

          <Card>
            <CardHeader>
              <CardTitle>Invoice List</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Engagement</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                      <TableCell>
                        {engagements.find(e => e.id === invoice.engagementId)?.title || 'Unknown'}
                      </TableCell>
                      <TableCell>{formatCurrency(invoice.amount, invoice.currency)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(invoice.status)}>
                          {invoice.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(parseISO(invoice.dueDate), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Coachee Dialog */}
      <Dialog open={showCoacheeDialog} onOpenChange={setShowCoacheeDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Coachee to Engagement</DialogTitle>
            <DialogDescription>
              Add a user as a coachee to {selectedEngagement?.title}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="coachee-user" className="text-right">
                User
              </Label>
              <Select>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select user" />
                </SelectTrigger>
                <SelectContent>
                  {allUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id.toString()}>
                      {user.displayName || user.username} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="coachee-role" className="text-right">
                Role
              </Label>
              <Select>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="participant">Participant</SelectItem>
                  <SelectItem value="lead">Lead</SelectItem>
                  <SelectItem value="sponsor">Sponsor</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit">Add Coachee</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminEngagementManagement;