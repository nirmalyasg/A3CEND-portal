import React, { useState, useEffect } from 'react';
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
import SimpleEngagementForm from '@/components/engagement/simple-engagement-form';
import InvoiceManagement from '@/components/engagement/invoice-management';
import EnhancedInvoiceManagement from '@/components/engagement/enhanced-invoice-management';
import EngagementSetupFlow from '@/components/engagement/EngagementSetupFlow';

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

// Edit Form Components
function AddClientForm({ onSave, onCancel, isLoading }: {
  onSave: (data: Partial<ClientCompany>) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    industry: '',
    website: '',
    status: 'active',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Company Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="industry">Industry</Label>
        <Input
          id="industry"
          value={formData.industry}
          onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          value={formData.website}
          onChange={(e) => setFormData({ ...formData, website: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add Company'}
        </Button>
      </div>
    </form>
  );
}

function EditClientForm({ client, onSave, onCancel, isLoading }: {
  client: ClientCompany;
  onSave: (updates: Partial<ClientCompany>) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    name: client.name,
    description: client.description || '',
    industry: client.industry || '',
    website: client.website || '',
    status: client.status,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Company Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="industry">Industry</Label>
        <Input
          id="industry"
          value={formData.industry}
          onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          value={formData.website}
          onChange={(e) => setFormData({ ...formData, website: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}

function EditEngagementForm({ engagement, companies, onSave, onCancel, isLoading }: {
  engagement: Engagement;
  companies: ClientCompany[];
  onSave: (updates: Partial<Engagement>) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    title: engagement.title,
    description: engagement.description || '',
    type: engagement.type,
    status: engagement.status,
    clientCompanyId: engagement.clientCompanyId.toString(),
    startDate: engagement.startDate ? engagement.startDate.split('T')[0] : '',
    endDate: engagement.endDate ? engagement.endDate.split('T')[0] : '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      clientCompanyId: parseInt(formData.clientCompanyId),
      startDate: formData.startDate ? new Date(formData.startDate).toISOString() : undefined,
      endDate: formData.endDate ? new Date(formData.endDate).toISOString() : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Engagement Title</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="client">Client Company</Label>
        <Select value={formData.clientCompanyId} onValueChange={(value) => setFormData({ ...formData, clientCompanyId: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select client company" />
          </SelectTrigger>
          <SelectContent>
            {companies.map((company) => (
              <SelectItem key={company.id} value={company.id.toString()}>
                {company.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="type">Type</Label>
        <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="consulting">Consulting</SelectItem>
            <SelectItem value="training">Training</SelectItem>
            <SelectItem value="coaching">Coaching</SelectItem>
            <SelectItem value="assessment">Assessment</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}

function EditInvoiceForm({ invoice, onSave, onCancel, isLoading }: {
  invoice: EngagementInvoice;
  onSave: (updates: Partial<EngagementInvoice>) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    invoiceNumber: invoice.invoiceNumber,
    description: invoice.description || '',
    amount: invoice.amount.toString(),
    currency: invoice.currency,
    status: invoice.status,
    issueDate: invoice.issueDate ? invoice.issueDate.split('T')[0] : '',
    dueDate: invoice.dueDate ? invoice.dueDate.split('T')[0] : '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      amount: parseFloat(formData.amount),
      issueDate: formData.issueDate ? new Date(formData.issueDate).toISOString() : undefined,
      dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="invoiceNumber">Invoice Number</Label>
        <Input
          id="invoiceNumber"
          value={formData.invoiceNumber}
          onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount</Label>
          <Input
            id="amount"
            type="number"
            step="0.01"
            value={formData.amount}
            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Select value={formData.currency} onValueChange={(value) => setFormData({ ...formData, currency: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Select currency" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="EUR">EUR</SelectItem>
              <SelectItem value="GBP">GBP</SelectItem>
              <SelectItem value="INR">INR</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="issueDate">Issue Date</Label>
          <Input
            id="issueDate"
            type="date"
            value={formData.issueDate}
            onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dueDate">Due Date</Label>
          <Input
            id="dueDate"
            type="date"
            value={formData.dueDate}
            onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}

export default function CoachEngagementManagement({ initialTab }: CoachEngagementManagementProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Edit dialog states
  const [editClientOpen, setEditClientOpen] = useState(false);
  const [editEngagementOpen, setEditEngagementOpen] = useState(false);
  const [editInvoiceOpen, setEditInvoiceOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientCompany | null>(null);
  const [editingEngagement, setEditingEngagement] = useState<Engagement | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<EngagementInvoice | null>(null);
  const [showEnhancedForm, setShowEnhancedForm] = useState(false);
  const [showInvoiceManagement, setShowInvoiceManagement] = useState(false);
  const [selectedEngagementForInvoice, setSelectedEngagementForInvoice] = useState<Engagement | null>(null);
  const [showFlowDialog, setShowFlowDialog] = useState(false);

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

  // Update selected tab when initialTab changes
  useEffect(() => {
    setSelectedTab(getEngagementTab(initialTab));
  }, [initialTab]);

  // Queries with proper data extraction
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
    queryFn: () => apiRequest('/api/engagement/invoices/all'),
    enabled: !!user,
  });

  // Extract data from response objects
  const companies = companiesResponse?.data || [];
  const engagements = engagementsResponse?.data || [];
  const invoices = invoicesResponse?.data || [];

  // Removed detailed view queries - now handled by separate pages

  const getCompanyName = (companyId: number) => {
    const company = companies?.find(c => c.id === companyId);
    return company?.name || "Unknown Company";
  };

  const getCompanyEmail = (companyId: number) => {
    const company = companies?.find(c => c.id === companyId);
    return company?.email || "contact@company.com";
  };

  const getCompanyType = (companyId: number) => {
    const company = companies?.find(c => c.id === companyId);
    return company?.type || "company";
  };

  // Edit mutations
  const addClientMutation = useMutation({
    mutationFn: async (data: Partial<ClientCompany>) => {
      return apiRequest('/api/engagement/client-companies', {
        method: 'POST',
        body: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      setEditClientOpen(false);
      setEditingClient(null);
      toast({ title: 'Client company added successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error adding client company', description: error.message, variant: 'destructive' });
    },
  });

  const editClientMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<ClientCompany> }) => {
      return apiRequest(`/api/engagement/client-companies/${data.id}`, {
        method: 'PUT',
        body: data.updates,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      setEditClientOpen(false);
      setEditingClient(null);
      toast({ title: 'Client company updated successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error updating client company', description: error.message, variant: 'destructive' });
    },
  });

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

  const editInvoiceMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<EngagementInvoice> }) => {
      return apiRequest(`/api/engagement/invoices/${data.id}`, {
        method: 'PUT',
        body: data.updates,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/invoices/all'] });
      setEditInvoiceOpen(false);
      setEditingInvoice(null);
      toast({ title: 'Invoice updated successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error updating invoice', description: error.message, variant: 'destructive' });
    },
  });

  // Edit handlers
  const handleEditClient = (client: ClientCompany) => {
    setEditingClient(client);
    setEditClientOpen(true);
  };

  const handleEditEngagement = (engagement: Engagement) => {
    setEditingEngagement(engagement);
    setEditEngagementOpen(true);
  };

  const handleEditInvoice = (invoice: EngagementInvoice) => {
    setEditingInvoice(invoice);
    setEditInvoiceOpen(true);
  };

  // Handlers for detailed views - now using navigation
  const handleViewClientDetails = (client: ClientCompany) => {
    navigate(`/client-details/${client.id}`);
  };

  const handleViewEngagementDetails = (engagement: Engagement) => {
    // Set context for navigation routing
    sessionStorage.setItem('navigationContext', 'coach-dashboard');
    navigate(`/engagement-details/${engagement.id}`);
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
            <Button onClick={() => {
              setEditingClient(null);
              setEditClientOpen(true);
            }}>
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
                        <Button variant="ghost" size="sm" onClick={() => handleEditClient(company)}>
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
            <div className="flex gap-2">
              <Button onClick={() => setShowFlowDialog(true)} className="bg-green-600 hover:bg-green-700">
                <Plus className="h-4 w-4 mr-2" />
                Setup New Engagement
              </Button>
              <Button onClick={() => setShowEnhancedForm(true)} variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Quick Add
              </Button>
              <Button variant="outline" onClick={() => setShowInvoiceManagement(true)}>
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
                          <button
                            onClick={() => {
                              const invoiceRoute = user?.userType === 'coaching_company' 
                                ? `/coaching-company/dashboard/invoice-details/${invoice.id}`
                                : `/coach-dashboard/invoice-details/${invoice.id}`;
                              navigate(invoiceRoute);
                            }}
                            className="text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            {invoice.invoiceNumber}
                          </button>
                        </CardTitle>
                        <CardDescription>
                          {invoice.description}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(invoice.status)}>
                          {invoice.status}
                        </Badge>
                        <Button variant="ghost" size="sm" onClick={() => {
                          const invoiceRoute = user?.userType === 'coaching_company' 
                            ? `/coaching-company/dashboard/invoice-details/${invoice.id}`
                            : `/coach-dashboard/invoice-details/${invoice.id}`;
                          navigate(invoiceRoute);
                        }}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleEditInvoice(invoice)}>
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

      {/* Edit Client Dialog */}
      <Dialog open={editClientOpen} onOpenChange={setEditClientOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingClient ? 'Edit Client Company' : 'Add Client Company'}</DialogTitle>
            <DialogDescription>
              {editingClient ? 'Update the client company information.' : 'Add a new client company to your engagement management.'}
            </DialogDescription>
          </DialogHeader>
          {editingClient ? (
            <EditClientForm 
              client={editingClient} 
              onSave={(updates) => editClientMutation.mutate({ id: editingClient.id, updates })}
              onCancel={() => setEditClientOpen(false)}
              isLoading={editClientMutation.isPending}
            />
          ) : (
            <AddClientForm 
              onSave={(data) => addClientMutation.mutate(data)}
              onCancel={() => setEditClientOpen(false)}
              isLoading={addClientMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Engagement Dialog */}
      <Dialog open={editEngagementOpen} onOpenChange={setEditEngagementOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Engagement</DialogTitle>
            <DialogDescription>
              Update the engagement information.
            </DialogDescription>
          </DialogHeader>
          {editingEngagement && (
            <EditEngagementForm 
              engagement={editingEngagement} 
              companies={companies || []}
              onSave={(updates) => editEngagementMutation.mutate({ id: editingEngagement.id, updates })}
              onCancel={() => setEditEngagementOpen(false)}
              isLoading={editEngagementMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Invoice Dialog */}
      <Dialog open={editInvoiceOpen} onOpenChange={setEditInvoiceOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Invoice</DialogTitle>
            <DialogDescription>
              Update the invoice information.
            </DialogDescription>
          </DialogHeader>
          {editingInvoice && (
            <EditInvoiceForm 
              invoice={editingInvoice} 
              onSave={(updates) => editInvoiceMutation.mutate({ id: editingInvoice.id, updates })}
              onCancel={() => setEditInvoiceOpen(false)}
              isLoading={editInvoiceMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Simple Engagement Form Dialog */}
      <Dialog open={showEnhancedForm} onOpenChange={setShowEnhancedForm}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <SimpleEngagementForm
            coachId={user?.id || 0}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
              setShowEnhancedForm(false);
              toast({ title: "Success", description: "Engagement created successfully" });
            }}
            onCancel={() => setShowEnhancedForm(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Invoice Management Dialog */}
      <Dialog open={showInvoiceManagement} onOpenChange={setShowInvoiceManagement}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice Management</DialogTitle>
            <DialogDescription>
              {selectedEngagementForInvoice 
                ? `Manage invoices for: ${selectedEngagementForInvoice.title}`
                : "Manage invoices for all engagements"
              }
            </DialogDescription>
          </DialogHeader>
          {selectedEngagementForInvoice ? (
            <EnhancedInvoiceManagement
              engagementId={selectedEngagementForInvoice.id}
              engagementTitle={selectedEngagementForInvoice.title}
              engagementType={selectedEngagementForInvoice.type}
              clientName={getCompanyName(selectedEngagementForInvoice.clientCompanyId)}
              clientEmail={getCompanyEmail(selectedEngagementForInvoice.clientCompanyId)}
              clientType={getCompanyType(selectedEngagementForInvoice.clientCompanyId)}
            />
          ) : (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Select an engagement to manage invoices</h3>
              {engagements.length > 0 ? (
                <div className="grid gap-4">
                  {engagements.map((engagement) => (
                    <Card key={engagement.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setSelectedEngagementForInvoice(engagement)}>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FileText className="h-5 w-5" />
                          {engagement.title}
                        </CardTitle>
                        <CardDescription>
                          {getCompanyName(engagement.clientCompanyId)} • {engagement.type}
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No engagements available</p>
                  <p className="text-sm mt-2">Create an engagement first to manage invoices</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Flow Dialog */}
      <Dialog open={showFlowDialog} onOpenChange={setShowFlowDialog}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <EngagementSetupFlow
            coachId={user?.id || 0}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
              queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
              setShowFlowDialog(false);
              toast({ title: "Success", description: "Engagement setup completed successfully" });
            }}
            onCancel={() => setShowFlowDialog(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
