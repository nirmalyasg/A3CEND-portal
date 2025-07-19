import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Building2, 
  Search,
  Plus,
  Filter,
  Users,
  Mail,
  Phone,
  MapPin,
  Calendar,
  DollarSign,
  FileText,
  Edit,
  Eye,
  Trash2,
  UserPlus,
  Building
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { toast } from "@/hooks/use-toast";
import { InviteLearner } from "@/pages/coach-dashboard-updated";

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
  description?: string;
  status: 'active' | 'inactive' | 'prospect';
  createdAt: string;
  updatedAt: string;
  engagements?: Engagement[];
  totalEngagements?: number;
  totalInvoices?: number;
  totalRevenue?: number;
}

interface Engagement {
  id: number;
  title: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  clientCompanyId: number;
  coachId: number;
}

interface IndividualClient {
  id: number;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  position?: string;
  industry?: string;
  location?: string;
  status: 'active' | 'inactive' | 'prospect';
  createdAt: string;
  updatedAt: string;
  engagements?: Engagement[];
  totalEngagements?: number;
  totalInvoices?: number;
  totalRevenue?: number;
}

export default function ClientsManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [clientTypeFilter, setClientTypeFilter] = useState<string>("all");
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [selectedClientType, setSelectedClientType] = useState<"company" | "individual">("individual");

  // Get coaching company profile first
  const { data: coachingCompany } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
    queryFn: async () => {
      const response = await fetch('/api/coaching-companies/profile/me', {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data;
    },
  });

  // Queries - use coaching company specific endpoints for filtered data
  const { data: clientCompanies = [], isLoading: companiesLoading } = useQuery<ClientCompany[]>({
    queryKey: ['/api/coaching-companies/clients', coachingCompany?.id],
    queryFn: async () => {
      if (!coachingCompany?.id) return [];
      const response = await fetch(`/api/coaching-companies/${coachingCompany.id}/clients`, {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data || [];
    },
    enabled: !!coachingCompany?.id
  });

  const { data: individualClients = [], isLoading: individualsLoading } = useQuery<IndividualClient[]>({
    queryKey: ['/api/engagement/individual-clients'],
    queryFn: async () => {
      const response = await fetch('/api/engagement/individual-clients', {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data || [];
    },
  });

  const { data: engagements = [] } = useQuery({
    queryKey: ['/api/coaching-companies/engagements', coachingCompany?.id],
    queryFn: async () => {
      if (!coachingCompany?.id) return [];
      const response = await fetch(`/api/coaching-companies/${coachingCompany.id}/engagements`, {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data || [];
    },
    enabled: !!coachingCompany?.id
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ['/api/coaching-companies/invoices', coachingCompany?.id],
    queryFn: async () => {
      if (!coachingCompany?.id) return [];
      const response = await fetch(`/api/coaching-companies/${coachingCompany.id}/invoices`, {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data || [];
    },
    enabled: !!coachingCompany?.id
  });

  // Calculate client analytics
  const enhancedCompanies = useMemo(() => {
    if (!Array.isArray(clientCompanies) || !Array.isArray(engagements) || !Array.isArray(invoices)) {
      return [];
    }
    
    return clientCompanies.map(company => {
      const companyEngagements = engagements.filter(e => e.clientCompanyId === company.id);
      const companyInvoices = invoices.filter(i => i.clientCompanyId === company.id);
      const totalRevenue = companyInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount), 0);
      
      return {
        ...company,
        engagements: companyEngagements,
        totalEngagements: companyEngagements.length,
        totalInvoices: companyInvoices.length,
        totalRevenue
      };
    });
  }, [clientCompanies, engagements, invoices]);

  const enhancedIndividuals = useMemo(() => {
    if (!Array.isArray(individualClients) || !Array.isArray(engagements) || !Array.isArray(invoices)) {
      return [];
    }
    
    return individualClients.map(client => {
      const clientEngagements = engagements.filter(e => e.clientType === 'individual' && e.recipientName === client.name);
      const clientInvoices = invoices.filter(i => i.recipientType === 'individual_client' && i.recipientName === client.name);
      const totalRevenue = clientInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount), 0);
      
      return {
        ...client,
        engagements: clientEngagements,
        totalEngagements: clientEngagements.length,
        totalInvoices: clientInvoices.length,
        totalRevenue
      };
    });
  }, [individualClients, engagements, invoices]);

  // Filter clients
  const filteredCompanies = enhancedCompanies.filter(company => {
    const matchesSearch = company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         company.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         company.industry.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || company.status === statusFilter;
    const matchesType = clientTypeFilter === "all" || clientTypeFilter === "company";
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const filteredIndividuals = enhancedIndividuals.filter(client => {
    const matchesSearch = client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (client.company && client.company.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === "all" || client.status === statusFilter;
    const matchesType = clientTypeFilter === "all" || clientTypeFilter === "individual";
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount / 100);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      case 'prospect': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const totalClients = filteredCompanies.length + filteredIndividuals.length;
  const activeClients = filteredCompanies.filter(c => c.status === 'active').length + 
                       filteredIndividuals.filter(c => c.status === 'active').length;
  const totalRevenue = [...filteredCompanies, ...filteredIndividuals].reduce((sum, client) => sum + (client.totalRevenue || 0), 0);

  if (companiesLoading || individualsLoading) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="text-center py-12">Loading clients...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Client Management</h1>
            <p className="text-muted-foreground">
              Manage your client relationships and business opportunities
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Invite Client
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Invite New Client</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Button
                      variant={selectedClientType === "individual" ? "default" : "outline"}
                      onClick={() => setSelectedClientType("individual")}
                      className="flex-1"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Individual
                    </Button>
                    <Button
                      variant={selectedClientType === "company" ? "default" : "outline"}
                      onClick={() => setSelectedClientType("company")}
                      className="flex-1"
                    >
                      <Building2 className="h-4 w-4 mr-2" />
                      Company
                    </Button>
                  </div>
                  <InviteLearner 
                    onClose={() => setShowInviteDialog(false)}
                    clientType={selectedClientType}
                  />
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Clients</p>
                  <p className="text-2xl font-bold">{totalClients}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Clients</p>
                  <p className="text-2xl font-bold">{activeClients}</p>
                </div>
                <Building2 className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold">{formatCurrency(totalRevenue)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search clients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 w-64"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="prospect">Prospect</SelectItem>
            </SelectContent>
          </Select>
          <Select value={clientTypeFilter} onValueChange={setClientTypeFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Client type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="company">Companies</SelectItem>
              <SelectItem value="individual">Individuals</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Client Tables */}
      <div className="space-y-8">
        {/* Company Clients */}
        {(clientTypeFilter === "all" || clientTypeFilter === "company") && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Company Clients ({filteredCompanies.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Company</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Industry</TableHead>
                      <TableHead>Engagements</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCompanies.map((company) => (
                      <TableRow key={company.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{company.name}</div>
                            <div className="text-sm text-muted-foreground">{company.size}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{company.contactName}</div>
                            <div className="text-sm text-muted-foreground">{company.contactEmail}</div>
                          </div>
                        </TableCell>
                        <TableCell>{company.industry}</TableCell>
                        <TableCell>{company.totalEngagements || 0}</TableCell>
                        <TableCell>{formatCurrency(company.totalRevenue || 0)}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={getStatusColor(company.status)}>
                            {company.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.location.href = `/client-details/${company.id}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.location.href = `/coach-dashboard?tab=engagements`}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Individual Clients */}
        {(clientTypeFilter === "all" || clientTypeFilter === "individual") && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Individual Clients ({filteredIndividuals.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Company</TableHead>
                      <TableHead>Engagements</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredIndividuals.map((client) => (
                      <TableRow key={client.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{client.name}</div>
                            <div className="text-sm text-muted-foreground">{client.position}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{client.email}</div>
                            <div className="text-sm text-muted-foreground">{client.phone}</div>
                          </div>
                        </TableCell>
                        <TableCell>{client.company}</TableCell>
                        <TableCell>{client.totalEngagements || 0}</TableCell>
                        <TableCell>{formatCurrency(client.totalRevenue || 0)}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={getStatusColor(client.status)}>
                            {client.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.location.href = `/client-details/${client.id}?type=individual`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.location.href = `/coach/engagement-setup?clientId=${client.id}&clientType=individual`}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {totalClients === 0 && (
          <div className="text-center py-12">
            <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No clients found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm || statusFilter !== "all" || clientTypeFilter !== "all"
                ? "Try adjusting your search or filter criteria"
                : "Get started by inviting your first client"
              }
            </p>
            <Button 
              onClick={() => setShowInviteDialog(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Invite Your First Client
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}