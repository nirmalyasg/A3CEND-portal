import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Building2, 
  Users, 
  Calendar, 
  DollarSign, 
  FileText, 
  Clock, 
  TrendingUp,
  Plus,
  Edit,
  Trash2,
  Eye,
  Search,
  Filter
} from "lucide-react";

interface ClientCompany {
  id: number;
  name: string;
  industry: string;
  size: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  address?: string;
  website?: string;
  notes?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface Engagement {
  id: number;
  title: string;
  description: string;
  clientCompanyId: number;
  coachId: number;
  offerings: string[];
  duration: number;
  startDate: string;
  endDate: string;
  status: string;
  hourlyRate: number;
  totalAmount: number;
  billingFrequency: string;
  paymentTerms: string;
  deliverables: string[];
  successMetrics: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface EngagementCoachee {
  id: number;
  engagementId: number;
  userId: number;
  name: string;
  email: string;
  role: string;
  department: string;
  startDate: string;
  endDate?: string;
  status: string;
  hourlyRate: number;
  totalSessions: number;
  completedSessions: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export default function EngagementManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState("clients");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClient, setSelectedClient] = useState<number | null>(null);
  const [selectedEngagement, setSelectedEngagement] = useState<number | null>(null);
  const [showClientDialog, setShowClientDialog] = useState(false);
  const [showEngagementDialog, setShowEngagementDialog] = useState(false);
  const [showCoacheeDialog, setShowCoacheeDialog] = useState(false);

  // Queries
  const { data: clients = [], isLoading: clientsLoading } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
    enabled: selectedTab === "clients"
  });

  const { data: engagements = [], isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/engagement/engagements'],
    enabled: selectedTab === "engagements"
  });

  const { data: selectedEngagementData } = useQuery({
    queryKey: ['/api/engagement/engagements', selectedEngagement],
    enabled: !!selectedEngagement
  });

  const { data: engagementCoachees = [] } = useQuery({
    queryKey: ['/api/engagement/engagements', selectedEngagement, 'coachees'],
    enabled: !!selectedEngagement
  });

  const { data: engagementAnalytics } = useQuery({
    queryKey: ['/api/engagement/engagements', selectedEngagement, 'analytics'],
    enabled: !!selectedEngagement
  });

  // Mutations
  const createClientMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/engagement/client-companies`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      setShowClientDialog(false);
      toast({ title: "Client created successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error creating client", description: error.message, variant: "destructive" });
    }
  });

  const createEngagementMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/engagement/engagements`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      setShowEngagementDialog(false);
      toast({ title: "Engagement created successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error creating engagement", description: error.message, variant: "destructive" });
    }
  });

  const createCoacheeMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/engagement/engagements/${selectedEngagement}/coachees`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements', selectedEngagement, 'coachees'] });
      setShowCoacheeDialog(false);
      toast({ title: "Coachee added successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error adding coachee", description: error.message, variant: "destructive" });
    }
  });

  const filteredClients = clients.filter((client: ClientCompany) =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.industry.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredEngagements = engagements.filter((engagement: Engagement) =>
    engagement.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    engagement.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderClientCard = (client: ClientCompany) => (
    <Card key={client.id} className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {client.name}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">{client.industry} • {client.size}</p>
          </div>
          <Badge variant={client.status === 'active' ? 'default' : 'secondary'}>
            {client.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span>{client.contactName}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">✉</span>
            <span>{client.contactEmail}</span>
          </div>
          {client.contactPhone && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">📞</span>
              <span>{client.contactPhone}</span>
            </div>
          )}
        </div>
        <div className="flex gap-2 mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedClient(client.id)}
          >
            <Eye className="h-4 w-4 mr-1" />
            View
          </Button>
          <Button variant="outline" size="sm">
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderEngagementCard = (engagement: Engagement) => (
    <Card key={engagement.id} className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">{engagement.title}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">{engagement.description}</p>
          </div>
          <Badge variant={engagement.status === 'active' ? 'default' : 'secondary'}>
            {engagement.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span>{new Date(engagement.startDate).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span>{engagement.duration} months</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            <span>${engagement.hourlyRate}/hour</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <span>${engagement.totalAmount} total</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedEngagement(engagement.id)}
          >
            <Eye className="h-4 w-4 mr-1" />
            View Details
          </Button>
          <Button variant="outline" size="sm">
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderCoacheeCard = (coachee: EngagementCoachee) => (
    <Card key={coachee.id} className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">{coachee.name}</CardTitle>
            <p className="text-sm text-muted-foreground">{coachee.role} • {coachee.department}</p>
          </div>
          <Badge variant={coachee.status === 'active' ? 'default' : 'secondary'}>
            {coachee.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="text-sm">
            <span className="text-muted-foreground">Sessions:</span>
            <span className="ml-2">{coachee.completedSessions}/{coachee.totalSessions}</span>
          </div>
          <div className="text-sm">
            <span className="text-muted-foreground">Rate:</span>
            <span className="ml-2">${coachee.hourlyRate}/hour</span>
          </div>
          <div className="text-sm">
            <span className="text-muted-foreground">Start:</span>
            <span className="ml-2">{new Date(coachee.startDate).toLocaleDateString()}</span>
          </div>
          {coachee.endDate && (
            <div className="text-sm">
              <span className="text-muted-foreground">End:</span>
              <span className="ml-2">{new Date(coachee.endDate).toLocaleDateString()}</span>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Eye className="h-4 w-4 mr-1" />
            View Sessions
          </Button>
          <Button variant="outline" size="sm">
            <FileText className="h-4 w-4 mr-1" />
            Notes
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Engagement Management</h1>
        <p className="text-muted-foreground">
          Manage client companies, engagements, and coachee relationships
        </p>
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-medium text-blue-900 mb-2">New to engagement setup?</h3>
          <p className="text-sm text-blue-700 mb-3">
            Try our guided setup flow to create your first engagement step by step
          </p>
          <Button 
            onClick={() => window.location.href = '/coach-dashboard?tab=engagements'}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Start Setup Flow
          </Button>
        </div>
      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="clients">Client Companies</TabsTrigger>
          <TabsTrigger value="engagements">Engagements</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="clients" className="space-y-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search clients..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-64"
                />
              </div>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline"
                onClick={() => window.location.href = '/coach-dashboard?tab=engagements'}
              >
                <Plus className="h-4 w-4 mr-2" />
                Quick Setup Flow
              </Button>
              <Dialog open={showClientDialog} onOpenChange={setShowClientDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Client
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Add New Client Company</DialogTitle>
                  </DialogHeader>
                  <ClientForm onSubmit={createClientMutation.mutate} />
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {clientsLoading ? (
            <div className="text-center py-8">Loading clients...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredClients.map(renderClientCard)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="engagements" className="space-y-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search engagements..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-64"
                />
              </div>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
            </div>
            <Dialog open={showEngagementDialog} onOpenChange={setShowEngagementDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Engagement
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Create New Engagement</DialogTitle>
                </DialogHeader>
                <EngagementForm onSubmit={createEngagementMutation.mutate} clients={clients} />
              </DialogContent>
            </Dialog>
          </div>

          {engagementsLoading ? (
            <div className="text-center py-8">Loading engagements...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEngagements.map(renderEngagementCard)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{clients.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Active Engagements</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {engagements.filter((e: Engagement) => e.status === 'active').length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${engagements.reduce((sum: number, e: Engagement) => sum + e.totalAmount, 0).toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Avg. Hourly Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${engagements.length > 0 ? Math.round(engagements.reduce((sum: number, e: Engagement) => sum + e.hourlyRate, 0) / engagements.length) : 0}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Engagement Details Modal */}
      {selectedEngagement && (
        <Dialog open={!!selectedEngagement} onOpenChange={() => setSelectedEngagement(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Engagement Details</DialogTitle>
            </DialogHeader>
            <EngagementDetails
              engagement={selectedEngagementData}
              coachees={engagementCoachees}
              analytics={engagementAnalytics}
              onAddCoachee={() => setShowCoacheeDialog(true)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Add Coachee Dialog */}
      <Dialog open={showCoacheeDialog} onOpenChange={setShowCoacheeDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Coachee to Engagement</DialogTitle>
          </DialogHeader>
          <CoacheeForm onSubmit={createCoacheeMutation.mutate} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Form Components
function ClientForm({ onSubmit }: { onSubmit: (data: any) => void }) {
  const [formData, setFormData] = useState({
    name: '',
    industry: '',
    size: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    website: '',
    notes: '',
    status: 'active'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="name">Company Name</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="industry">Industry</Label>
          <Input
            id="industry"
            value={formData.industry}
            onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="size">Company Size</Label>
          <Select value={formData.size} onValueChange={(value) => setFormData({ ...formData, size: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Select size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="startup">Startup (1-10)</SelectItem>
              <SelectItem value="small">Small (11-50)</SelectItem>
              <SelectItem value="medium">Medium (51-200)</SelectItem>
              <SelectItem value="large">Large (201-1000)</SelectItem>
              <SelectItem value="enterprise">Enterprise (1000+)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="prospect">Prospect</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="contactName">Contact Name</Label>
          <Input
            id="contactName"
            value={formData.contactName}
            onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="contactEmail">Contact Email</Label>
          <Input
            id="contactEmail"
            type="email"
            value={formData.contactEmail}
            onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="contactPhone">Contact Phone</Label>
          <Input
            id="contactPhone"
            value={formData.contactPhone}
            onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="website">Website</Label>
          <Input
            id="website"
            value={formData.website}
            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="address">Address</Label>
        <Textarea
          id="address"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          rows={2}
        />
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline">Cancel</Button>
        <Button type="submit">Create Client</Button>
      </div>
    </form>
  );
}

function EngagementForm({ onSubmit, clients }: { onSubmit: (data: any) => void; clients: ClientCompany[] }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    clientCompanyId: '',
    offerings: [],
    duration: '',
    startDate: '',
    endDate: '',
    hourlyRate: '',
    totalAmount: '',
    billingFrequency: 'monthly',
    paymentTerms: 'net30',
    deliverables: [],
    successMetrics: [],
    notes: '',
    status: 'active'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      clientCompanyId: parseInt(formData.clientCompanyId),
      duration: parseInt(formData.duration),
      hourlyRate: parseFloat(formData.hourlyRate),
      totalAmount: parseFloat(formData.totalAmount),
      offerings: formData.offerings.length > 0 ? formData.offerings : [],
      deliverables: formData.deliverables.length > 0 ? formData.deliverables : [],
      successMetrics: formData.successMetrics.length > 0 ? formData.successMetrics : []
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="title">Engagement Title</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="clientCompanyId">Client Company</Label>
          <Select value={formData.clientCompanyId} onValueChange={(value) => setFormData({ ...formData, clientCompanyId: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Select client" />
            </SelectTrigger>
            <SelectContent>
              {clients.map((client) => (
                <SelectItem key={client.id} value={client.id.toString()}>
                  {client.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="duration">Duration (months)</Label>
          <Input
            id="duration"
            type="number"
            value={formData.duration}
            onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="hourlyRate">Hourly Rate ($)</Label>
          <Input
            id="hourlyRate"
            type="number"
            step="0.01"
            value={formData.hourlyRate}
            onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="totalAmount">Total Amount ($)</Label>
          <Input
            id="totalAmount"
            type="number"
            step="0.01"
            value={formData.totalAmount}
            onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="billingFrequency">Billing Frequency</Label>
          <Select value={formData.billingFrequency} onValueChange={(value) => setFormData({ ...formData, billingFrequency: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
              <SelectItem value="milestone">Milestone-based</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="paymentTerms">Payment Terms</Label>
          <Select value={formData.paymentTerms} onValueChange={(value) => setFormData({ ...formData, paymentTerms: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="net15">Net 15</SelectItem>
              <SelectItem value="net30">Net 30</SelectItem>
              <SelectItem value="net60">Net 60</SelectItem>
              <SelectItem value="immediate">Immediate</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline">Cancel</Button>
        <Button type="submit">Create Engagement</Button>
      </div>
    </form>
  );
}

function CoacheeForm({ onSubmit }: { onSubmit: (data: any) => void }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '',
    department: '',
    startDate: '',
    endDate: '',
    hourlyRate: '',
    totalSessions: '',
    notes: '',
    status: 'active'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      hourlyRate: parseFloat(formData.hourlyRate),
      totalSessions: parseInt(formData.totalSessions)
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="role">Role</Label>
          <Input
            id="role"
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="department">Department</Label>
          <Input
            id="department"
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="hourlyRate">Hourly Rate ($)</Label>
          <Input
            id="hourlyRate"
            type="number"
            step="0.01"
            value={formData.hourlyRate}
            onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="totalSessions">Total Sessions</Label>
        <Input
          id="totalSessions"
          type="number"
          value={formData.totalSessions}
          onChange={(e) => setFormData({ ...formData, totalSessions: e.target.value })}
          required
        />
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline">Cancel</Button>
        <Button type="submit">Add Coachee</Button>
      </div>
    </form>
  );
}

function EngagementDetails({ engagement, coachees, analytics, onAddCoachee }: {
  engagement: any;
  coachees: any[];
  analytics: any;
  onAddCoachee: () => void;
}) {
  if (!engagement) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold mb-3">Engagement Information</h3>
          <div className="space-y-2 text-sm">
            <div><span className="font-medium">Title:</span> {engagement.title}</div>
            <div><span className="font-medium">Description:</span> {engagement.description}</div>
            <div><span className="font-medium">Duration:</span> {engagement.duration} months</div>
            <div><span className="font-medium">Start Date:</span> {new Date(engagement.startDate).toLocaleDateString()}</div>
            <div><span className="font-medium">End Date:</span> {new Date(engagement.endDate).toLocaleDateString()}</div>
            <div><span className="font-medium">Hourly Rate:</span> ${engagement.hourlyRate}</div>
            <div><span className="font-medium">Total Amount:</span> ${engagement.totalAmount}</div>
            <div><span className="font-medium">Status:</span> <Badge>{engagement.status}</Badge></div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold mb-3">Analytics</h3>
          {analytics && (
            <div className="space-y-2 text-sm">
              <div><span className="font-medium">Total Sessions:</span> {analytics.totalSessions}</div>
              <div><span className="font-medium">Billable Hours:</span> {analytics.totalBillableHours}</div>
              <div><span className="font-medium">Total Revenue:</span> ${analytics.totalRevenue}</div>
              <div><span className="font-medium">Active Coachees:</span> {analytics.activeCoachees}</div>
              <div><span className="font-medium">Completed Actions:</span> {analytics.completedActionItems}</div>
              <div><span className="font-medium">Avg. Rating:</span> {analytics.averageSessionRating.toFixed(1)}</div>
            </div>
          )}
        </div>
      </div>

      <Separator />

      <div>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Coachees ({coachees.length})</h3>
          <Button onClick={onAddCoachee} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Coachee
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {coachees.map((coachee) => (
            <Card key={coachee.id}>
              <CardContent className="pt-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium">{coachee.name}</h4>
                    <p className="text-sm text-muted-foreground">{coachee.role}</p>
                  </div>
                  <Badge variant={coachee.status === 'active' ? 'default' : 'secondary'}>
                    {coachee.status}
                  </Badge>
                </div>
                <div className="text-sm space-y-1">
                  <div>Sessions: {coachee.completedSessions}/{coachee.totalSessions}</div>
                  <div>Rate: ${coachee.hourlyRate}/hour</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}