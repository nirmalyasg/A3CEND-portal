import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  Calendar, 
  DollarSign, 
  Clock, 
  TrendingUp,
  Plus,
  Edit,
  Eye,
  Search,
  Building2,
  Users,
  Activity,
  CheckCircle,
  AlertCircle,
  PauseCircle
} from "lucide-react";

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

interface EngagementAnalytics {
  totalEngagements: number;
  activeEngagements: number;
  completedEngagements: number;
  totalRevenue: number;
  averageEngagementValue: number;
  engagementsByStatus: Record<string, number>;
  engagementsByType: Record<string, number>;
  monthlyRevenue: Array<{
    month: string;
    revenue: number;
  }>;
  topEngagementsByValue: Engagement[];
}

export default function EngagementsManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEngagement, setSelectedEngagement] = useState<number | null>(null);
  const [showEngagementDialog, setShowEngagementDialog] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  // Queries
  const { data: engagements = [], isLoading: engagementsLoading } = useQuery<Engagement[]>({
    queryKey: ['/api/engagement/engagements'],
    queryFn: async () => {
      const response = await fetch('/api/engagement/engagements', {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data || [];
    },
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
    queryFn: async () => {
      const response = await fetch('/api/engagement/client-companies', {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data || [];
    },
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ['/api/engagement/invoices/all'],
    queryFn: async () => {
      const response = await fetch('/api/engagement/invoices/all', {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data || [];
    },
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['/api/coach/sessions'],
    queryFn: async () => {
      const response = await fetch('/api/coach/sessions', {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data || [];
    },
  });

  // Calculate analytics
  const analytics = useMemo(() => {
    if (!engagements.length) return null;

    const totalEngagements = engagements.length;
    const activeEngagements = engagements.filter(e => e.status === 'active').length;
    const completedEngagements = engagements.filter(e => e.status === 'completed').length;
    const totalRevenue = engagements.reduce((sum, e) => sum + (e.totalAmount || 0), 0);
    const averageEngagementValue = totalRevenue / totalEngagements;

    const engagementsByStatus = engagements.reduce((acc, e) => {
      acc[e.status] = (acc[e.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const engagementsByType = engagements.reduce((acc, e) => {
      const type = e.offerings?.[0] || 'other';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topEngagementsByValue = [...engagements]
      .sort((a, b) => (b.totalAmount || 0) - (a.totalAmount || 0))
      .slice(0, 5);

    return {
      totalEngagements,
      activeEngagements,
      completedEngagements,
      totalRevenue,
      averageEngagementValue,
      engagementsByStatus,
      engagementsByType,
      topEngagementsByValue
    };
  }, [engagements]);

  // Filter engagements
  const filteredEngagements = engagements.filter((engagement: Engagement) => {
    const matchesSearch = engagement.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         engagement.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || engagement.status === statusFilter;
    const matchesType = typeFilter === "all" || engagement.offerings?.includes(typeFilter);
    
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
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'on_hold': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <Activity className="h-4 w-4" />;
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      case 'on_hold': return <PauseCircle className="h-4 w-4" />;
      case 'cancelled': return <AlertCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getClientName = (clientCompanyId: number) => {
    if (!Array.isArray(clients) || !clients.length) return 'Unknown Client';
    const client = clients.find(c => c.id === clientCompanyId);
    return client?.name || 'Unknown Client';
  };

  if (engagementsLoading) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="text-center py-12">Loading engagements...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Engagements Management</h1>
            <p className="text-muted-foreground">
              Track and manage your coaching engagements and client relationships
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => window.location.href = '/coach/engagement-setup'}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Engagement
            </Button>
          </div>
        </div>

        {/* Analytics Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Engagements</p>
                    <p className="text-2xl font-bold">{analytics.totalEngagements}</p>
                  </div>
                  <Building2 className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Active Engagements</p>
                    <p className="text-2xl font-bold">{analytics.activeEngagements}</p>
                  </div>
                  <Activity className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                    <p className="text-2xl font-bold">{formatCurrency(analytics.totalRevenue)}</p>
                  </div>
                  <DollarSign className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Avg. Value</p>
                    <p className="text-2xl font-bold">{formatCurrency(analytics.averageEngagementValue)}</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search engagements..."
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
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="individual">Individual Coaching</SelectItem>
              <SelectItem value="group">Group Coaching</SelectItem>
              <SelectItem value="corporate_training">Corporate Training</SelectItem>
              <SelectItem value="consulting">Consulting</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Engagements Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredEngagements.map((engagement) => (
          <Card key={engagement.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle className="text-lg mb-1">{engagement.title}</CardTitle>
                  <p className="text-sm text-muted-foreground mb-2">
                    {getClientName(engagement.clientCompanyId)}
                  </p>
                </div>
                <Badge variant="secondary" className={getStatusColor(engagement.status)}>
                  {getStatusIcon(engagement.status)}
                  {engagement.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p className="text-sm text-gray-600 line-clamp-2">
                  {engagement.description}
                </p>
                
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {new Date(engagement.startDate).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {engagement.duration} weeks
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-lg font-semibold">
                    {formatCurrency(engagement.totalAmount || 0)}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.href = `/engagement-details/${engagement.id}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.href = `/coach/engagement-setup?engagementId=${engagement.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Offerings */}
                {engagement.offerings && engagement.offerings.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {engagement.offerings.slice(0, 3).map((offering, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {offering}
                      </Badge>
                    ))}
                    {engagement.offerings.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{engagement.offerings.length - 3} more
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {filteredEngagements.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No engagements found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm || statusFilter !== "all" || typeFilter !== "all"
              ? "Try adjusting your search or filter criteria"
              : "Get started by creating your first engagement"
            }
          </p>
          <Button 
            onClick={() => window.location.href = '/coach-dashboard?tab=engagements'}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Your First Engagement
          </Button>
        </div>
      )}
    </div>
  );
}