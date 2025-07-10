import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useRoute, useNavigate } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/layouts/dashboard-layout';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Loader2, 
  Building2, 
  Briefcase, 
  Users, 
  FileText, 
  Plus, 
  Edit, 
  Trash2,
  Search,
  Calendar,
  DollarSign,
  MoreHorizontal,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Clock,
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  Eye,
  Download,
  Send
} from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { format, parseISO } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';

// Types
interface ClientCompany {
  id: number;
  name: string;
  description: string | null;
  industry: string | null;
  website: string | null;
  logo: string | null;
  address: any;
  contactInfo: any;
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
  contractDetails: any;
  financialInfo: any;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
}

interface EngagementCoachee {
  id: number;
  engagementId: number;
  userId: number;
  role: string | null;
  status: string;
  joinedAt: string;
  completedAt: string | null;
  notes: string | null;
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
  paidDate: string | null;
  lineItems: any;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
}

// Schemas
const clientCompanySchema = z.object({
  name: z.string().min(1, "Company name is required"),
  description: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    zipCode: z.string().optional(),
  }).optional(),
  contactInfo: z.object({
    primaryContact: z.string().optional(),
    email: z.string().email().optional().or(z.literal("")),
    phone: z.string().optional(),
  }).optional(),
  status: z.string().optional().default("active"),
});

const engagementSchema = z.object({
  coachId: z.number(),
  clientCompanyId: z.number(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  type: z.string().min(1, "Type is required"),
  status: z.string().optional().default("active"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().optional(),
  contractDetails: z.object({
    duration: z.string().optional(),
    deliverables: z.array(z.string()).optional(),
    terms: z.string().optional(),
  }).optional(),
  financialInfo: z.object({
    totalAmount: z.number().optional(),
    currency: z.string().optional(),
    paymentTerms: z.string().optional(),
  }).optional(),
  notes: z.string().optional(),
});

const invoiceSchema = z.object({
  engagementId: z.number(),
  invoiceNumber: z.string().min(1, "Invoice number is required"),
  description: z.string().optional(),
  amount: z.number().min(0.01, "Amount must be greater than 0"),
  currency: z.string().optional().default("USD"),
  status: z.string().optional().default("draft"),
  issueDate: z.string().min(1, "Issue date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  lineItems: z.array(z.object({
    description: z.string(),
    quantity: z.number(),
    unitPrice: z.number(),
    total: z.number(),
  })).optional(),
  notes: z.string().optional(),
});

export default function CoachEngagementManagement() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location, navigate] = useLocation();
  
  const [selectedTab, setSelectedTab] = useState("companies");
  const [showCompanyDialog, setShowCompanyDialog] = useState(false);
  const [showEngagementDialog, setShowEngagementDialog] = useState(false);
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false);
  const [editingCompany, setEditingCompany] = useState<ClientCompany | null>(null);
  const [editingEngagement, setEditingEngagement] = useState<Engagement | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<EngagementInvoice | null>(null);
  const [selectedEngagement, setSelectedEngagement] = useState<Engagement | null>(null);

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

  // Forms
  const companyForm = useForm<z.infer<typeof clientCompanySchema>>({
    resolver: zodResolver(clientCompanySchema),
    defaultValues: {
      name: "",
      description: "",
      industry: "",
      website: "",
      status: "active",
    },
  });

  const engagementForm = useForm<z.infer<typeof engagementSchema>>({
    resolver: zodResolver(engagementSchema),
    defaultValues: {
      coachId: user?.id || 0,
      clientCompanyId: 0,
      title: "",
      description: "",
      type: "",
      status: "active",
      startDate: "",
      endDate: "",
    },
  });

  const invoiceForm = useForm<z.infer<typeof invoiceSchema>>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      engagementId: 0,
      invoiceNumber: "",
      description: "",
      amount: 0,
      currency: "USD",
      status: "draft",
      issueDate: "",
      dueDate: "",
    },
  });

  // Mutations
  const createCompanyMutation = useMutation({
    mutationFn: (data: z.infer<typeof clientCompanySchema>) =>
      apiRequest('/api/engagement/client-companies', {
        method: 'POST',
        body: data,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      setShowCompanyDialog(false);
      companyForm.reset();
      toast({
        title: "Success",
        description: "Client company created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create client company",
        variant: "destructive",
      });
    },
  });

  const updateCompanyMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: z.infer<typeof clientCompanySchema> }) =>
      apiRequest(`/api/engagement/client-companies/${id}`, {
        method: 'PUT',
        body: data,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      setShowCompanyDialog(false);
      setEditingCompany(null);
      companyForm.reset();
      toast({
        title: "Success",
        description: "Client company updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update client company",
        variant: "destructive",
      });
    },
  });

  const createEngagementMutation = useMutation({
    mutationFn: (data: z.infer<typeof engagementSchema>) =>
      apiRequest('/api/engagement/engagements', {
        method: 'POST',
        body: data,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      setShowEngagementDialog(false);
      engagementForm.reset();
      toast({
        title: "Success",
        description: "Engagement created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create engagement",
        variant: "destructive",
      });
    },
  });

  const updateEngagementMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: z.infer<typeof engagementSchema> }) =>
      apiRequest(`/api/engagement/engagements/${id}`, {
        method: 'PUT',
        body: data,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      setShowEngagementDialog(false);
      setEditingEngagement(null);
      engagementForm.reset();
      toast({
        title: "Success",
        description: "Engagement updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update engagement",
        variant: "destructive",
      });
    },
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (data: z.infer<typeof invoiceSchema>) =>
      apiRequest(`/api/engagement/engagements/${data.engagementId}/invoices`, {
        method: 'POST',
        body: data,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/invoices'] });
      setShowInvoiceDialog(false);
      invoiceForm.reset();
      toast({
        title: "Success",
        description: "Invoice created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create invoice",
        variant: "destructive",
      });
    },
  });

  // Handlers
  const handleCreateCompany = (data: z.infer<typeof clientCompanySchema>) => {
    // Clean up the data to ensure proper serialization
    const cleanData = {
      ...data,
      address: data.address || {},
      contactInfo: data.contactInfo || {},
    };
    createCompanyMutation.mutate(cleanData);
  };

  const handleUpdateCompany = (data: z.infer<typeof clientCompanySchema>) => {
    if (editingCompany) {
      // Clean up the data to ensure proper serialization
      const cleanData = {
        ...data,
        address: data.address || {},
        contactInfo: data.contactInfo || {},
      };
      updateCompanyMutation.mutate({ id: editingCompany.id, data: cleanData });
    }
  };

  const handleEditCompany = (company: ClientCompany) => {
    setEditingCompany(company);
    companyForm.reset({
      name: company.name,
      description: company.description || "",
      industry: company.industry || "",
      website: company.website || "",
      status: company.status,
      address: company.address || {},
      contactInfo: company.contactInfo || {},
    });
    setShowCompanyDialog(true);
  };

  const handleCreateEngagement = (data: z.infer<typeof engagementSchema>) => {
    // Clean up the data to ensure proper serialization
    const cleanData = {
      ...data,
      contractDetails: data.contractDetails || {},
      financialInfo: data.financialInfo || {},
    };
    createEngagementMutation.mutate(cleanData);
  };

  const handleUpdateEngagement = (data: z.infer<typeof engagementSchema>) => {
    if (editingEngagement) {
      // Clean up the data to ensure proper serialization
      const cleanData = {
        ...data,
        contractDetails: data.contractDetails || {},
        financialInfo: data.financialInfo || {},
      };
      updateEngagementMutation.mutate({ id: editingEngagement.id, data: cleanData });
    }
  };

  const handleEditEngagement = (engagement: Engagement) => {
    setEditingEngagement(engagement);
    engagementForm.reset({
      coachId: engagement.coachId,
      clientCompanyId: engagement.clientCompanyId,
      title: engagement.title,
      description: engagement.description || "",
      type: engagement.type,
      status: engagement.status,
      startDate: engagement.startDate?.split('T')[0] || "",
      endDate: engagement.endDate?.split('T')[0] || "",
      contractDetails: engagement.contractDetails || {},
      financialInfo: engagement.financialInfo || {},
      notes: engagement.notes || "",
    });
    setShowEngagementDialog(true);
  };

  const handleCreateInvoice = (data: z.infer<typeof invoiceSchema>) => {
    createInvoiceMutation.mutate(data);
  };

  const getCompanyName = (companyId: number) => {
    const company = companies?.find(c => c.id === companyId);
    return company?.name || "Unknown Company";
  };

  const getEngagementTitle = (engagementId: number) => {
    const engagement = engagements?.find(e => e.id === engagementId);
    return engagement?.title || "Unknown Engagement";
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      case 'paused':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'sent':
        return 'bg-blue-100 text-blue-800';
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'overdue':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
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
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="companies">Client Companies</TabsTrigger>
            <TabsTrigger value="engagements">Engagements</TabsTrigger>
            <TabsTrigger value="coachees">Coachees</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
          </TabsList>

          {/* Client Companies Tab */}
          <TabsContent value="companies" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Client Companies</h2>
              <Button
                onClick={() => {
                  setEditingCompany(null);
                  companyForm.reset();
                  setShowCompanyDialog(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Company
              </Button>
            </div>

            {companiesLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {companies?.map((company) => (
                  <Card key={company.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <Building2 className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{company.name}</CardTitle>
                            <CardDescription>{company.industry}</CardDescription>
                          </div>
                        </div>
                        <Badge className={getStatusColor(company.status)}>
                          {company.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {company.website && (
                          <div className="flex items-center text-sm text-muted-foreground">
                            <Globe className="h-4 w-4 mr-2" />
                            {company.website}
                          </div>
                        )}
                        {company.contactInfo?.email && (
                          <div className="flex items-center text-sm text-muted-foreground">
                            <Mail className="h-4 w-4 mr-2" />
                            {company.contactInfo.email}
                          </div>
                        )}
                        {company.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {company.description}
                          </p>
                        )}
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditCompany(company)}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Engagements Tab */}
          <TabsContent value="engagements" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Engagements</h2>
              <Button
                onClick={() => {
                  setEditingEngagement(null);
                  engagementForm.reset();
                  setShowEngagementDialog(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Engagement
              </Button>
            </div>

            {engagementsLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {engagements?.map((engagement) => (
                  <Card key={engagement.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-purple-100 rounded-lg">
                            <Briefcase className="h-5 w-5 text-purple-600" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{engagement.title}</CardTitle>
                            <CardDescription>{getCompanyName(engagement.clientCompanyId)}</CardDescription>
                          </div>
                        </div>
                        <Badge className={getStatusColor(engagement.status)}>
                          {engagement.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4 mr-2" />
                          {format(parseISO(engagement.startDate), 'MMM dd, yyyy')}
                          {engagement.endDate && (
                            <span> - {format(parseISO(engagement.endDate), 'MMM dd, yyyy')}</span>
                          )}
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Badge variant="outline">{engagement.type}</Badge>
                        </div>
                        {engagement.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {engagement.description}
                          </p>
                        )}
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditEngagement(engagement)}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Coachees Tab */}
          <TabsContent value="coachees" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Engagement Coachees</h2>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Coachee Management</CardTitle>
                <CardDescription>
                  Manage coachees assigned to your engagements
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    Select an engagement to view and manage coachees
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Invoices Tab */}
          <TabsContent value="invoices" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Invoices</h2>
              <Button
                onClick={() => {
                  setEditingInvoice(null);
                  invoiceForm.reset();
                  setShowInvoiceDialog(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Invoice
              </Button>
            </div>

            {invoicesLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {invoices?.map((invoice) => (
                  <Card key={invoice.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <FileText className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{invoice.invoiceNumber}</CardTitle>
                            <CardDescription>{getEngagementTitle(invoice.engagementId)}</CardDescription>
                          </div>
                        </div>
                        <Badge className={getStatusColor(invoice.status)}>
                          {invoice.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex items-center text-sm text-muted-foreground">
                          <DollarSign className="h-4 w-4 mr-2" />
                          {invoice.amount.toLocaleString()} {invoice.currency}
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4 mr-2" />
                          Due: {format(parseISO(invoice.dueDate), 'MMM dd, yyyy')}
                        </div>
                        {invoice.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {invoice.description}
                          </p>
                        )}
                      </div>
                    </CardContent>
                    <CardFooter>
                      <div className="flex space-x-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          View
                        </Button>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Company Dialog */}
        <Dialog open={showCompanyDialog} onOpenChange={setShowCompanyDialog}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>
                {editingCompany ? 'Edit Company' : 'Add Client Company'}
              </DialogTitle>
              <DialogDescription>
                {editingCompany ? 'Update company information' : 'Create a new client company'}
              </DialogDescription>
            </DialogHeader>
            <Form {...companyForm}>
              <form onSubmit={companyForm.handleSubmit(editingCompany ? handleUpdateCompany : handleCreateCompany)}>
                <div className="space-y-4">
                  <FormField
                    control={companyForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter company name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={companyForm.control}
                    name="industry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Industry</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter industry" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={companyForm.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="https://example.com" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={companyForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Enter company description" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={companyForm.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                            <SelectItem value="prospective">Prospective</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <DialogFooter className="mt-6">
                  <Button type="button" variant="outline" onClick={() => setShowCompanyDialog(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createCompanyMutation.isPending || updateCompanyMutation.isPending}>
                    {(createCompanyMutation.isPending || updateCompanyMutation.isPending) && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {editingCompany ? 'Update Company' : 'Create Company'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Engagement Dialog */}
        <Dialog open={showEngagementDialog} onOpenChange={setShowEngagementDialog}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>
                {editingEngagement ? 'Edit Engagement' : 'Add Engagement'}
              </DialogTitle>
              <DialogDescription>
                {editingEngagement ? 'Update engagement information' : 'Create a new engagement'}
              </DialogDescription>
            </DialogHeader>
            <Form {...engagementForm}>
              <form onSubmit={engagementForm.handleSubmit(editingEngagement ? handleUpdateEngagement : handleCreateEngagement)}>
                <div className="space-y-4">
                  <FormField
                    control={engagementForm.control}
                    name="clientCompanyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client Company</FormLabel>
                        <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select client company" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {companies?.map((company) => (
                              <SelectItem key={company.id} value={company.id.toString()}>
                                {company.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={engagementForm.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter engagement title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={engagementForm.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select engagement type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="executive-coaching">Executive Coaching</SelectItem>
                            <SelectItem value="team-coaching">Team Coaching</SelectItem>
                            <SelectItem value="leadership-development">Leadership Development</SelectItem>
                            <SelectItem value="skills-training">Skills Training</SelectItem>
                            <SelectItem value="consulting">Consulting</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={engagementForm.control}
                      name="startDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start Date</FormLabel>
                          <FormControl>
                            <Input {...field} type="date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={engagementForm.control}
                      name="endDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>End Date</FormLabel>
                          <FormControl>
                            <Input {...field} type="date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={engagementForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Enter engagement description" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={engagementForm.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="paused">Paused</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <DialogFooter className="mt-6">
                  <Button type="button" variant="outline" onClick={() => setShowEngagementDialog(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createEngagementMutation.isPending || updateEngagementMutation.isPending}>
                    {(createEngagementMutation.isPending || updateEngagementMutation.isPending) && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {editingEngagement ? 'Update Engagement' : 'Create Engagement'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Invoice Dialog */}
        <Dialog open={showInvoiceDialog} onOpenChange={setShowInvoiceDialog}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create Invoice</DialogTitle>
              <DialogDescription>
                Create a new invoice for an engagement
              </DialogDescription>
            </DialogHeader>
            <Form {...invoiceForm}>
              <form onSubmit={invoiceForm.handleSubmit(handleCreateInvoice)}>
                <div className="space-y-4">
                  <FormField
                    control={invoiceForm.control}
                    name="engagementId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Engagement</FormLabel>
                        <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select engagement" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {engagements?.map((engagement) => (
                              <SelectItem key={engagement.id} value={engagement.id.toString()}>
                                {engagement.title} - {getCompanyName(engagement.clientCompanyId)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={invoiceForm.control}
                    name="invoiceNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Invoice Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="INV-001" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={invoiceForm.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Amount</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0.01" placeholder="0.00" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={invoiceForm.control}
                      name="issueDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Issue Date</FormLabel>
                          <FormControl>
                            <Input {...field} type="date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={invoiceForm.control}
                      name="dueDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Due Date</FormLabel>
                          <FormControl>
                            <Input {...field} type="date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={invoiceForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Enter invoice description" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <DialogFooter className="mt-6">
                  <Button type="button" variant="outline" onClick={() => setShowInvoiceDialog(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createInvoiceMutation.isPending}>
                    {createInvoiceMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Create Invoice
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}