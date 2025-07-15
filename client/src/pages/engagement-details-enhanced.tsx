import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Calendar,
  Clock,
  DollarSign,
  FileText,
  Users,
  TrendingUp,
  Target,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  Send,
  Edit,
  Plus,
  User,
  Building,
  Mail,
  Phone,
  Globe,
  Star,
  BookOpen,
  Video,
  MessageSquare,
  BarChart3,
  FileText as Contract,
  FileSignature,
  Receipt,
  Loader2,
} from "lucide-react";

interface Engagement {
  id: number;
  coachId: number;
  clientCompanyId: number;
  title: string;
  description: string;
  type: string;
  status: string;
  startDate: string;
  endDate: string;
  contractDetails: {
    totalSessions: number;
    sessionDuration: number;
    sessionFrequency: string;
    totalAmount: number;
    currency: string;
    paymentTerms: string;
    deliverables: string[];
    milestones: {
      name: string;
      description: string;
      dueDate: string;
      amount: number;
      status: 'pending' | 'completed' | 'overdue';
    }[];
  };
  financialInfo: {
    totalRevenue: number;
    totalExpenses: number;
    invoicesSent: number;
    invoicesPaid: number;
    outstandingAmount: number;
    profitMargin: number;
  };
  notes: string;
  createdAt: string;
  updatedAt: string;
  clientCompany: {
    id: number;
    name: string;
    description: string;
    industry: string;
    website: string;
    logo: string;
    contactInfo: {
      primaryContact: {
        name: string;
        email: string;
        phone: string;
        title: string;
      };
      billingContact?: {
        name: string;
        email: string;
        phone: string;
        title: string;
      };
    };
  };
}

interface EngagementCoachee {
  id: number;
  engagementId: number;
  userId: number;
  role: string;
  status: string;
  joinedAt: string;
  completedAt: string;
  notes: string;
  user: {
    id: number;
    displayName: string;
    email: string;
    profileImage: string;
  };
  completedSessions: number;
  pendingSessions: number;
  totalSessions: number;
  lastSessionDate: string;
  nextSessionDate: string;
  progressPercentage: number;
}

interface EngagementSession {
  id: number;
  coachId: number;
  learnerId: number;
  title: string;
  description: string;
  scheduledDate: string;
  duration: number;
  status: string;
  createdAt: string;
  learnerName: string;
  learnerEmail: string;
  engagementId: number;
}

interface EngagementInvoice {
  id: number;
  engagementId: number;
  invoiceNumber: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  issueDate: string;
  dueDate: string;
  paidDate: string;
  lineItems: {
    description: string;
    quantity: number;
    rate: number;
    amount: number;
  }[];
  notes: string;
  createdAt: string;
}

interface EngagementContract {
  id: number;
  engagementId: number;
  contractNumber: string;
  title: string;
  content: string;
  status: string;
  sentDate: string;
  clientSignedDate: string;
  coachSignedDate: string;
  executedDate: string;
  completedDate: string;
  financialTerms: {
    totalAmount: number;
    currency: string;
    paymentSchedule: {
      milestone: string;
      amount: number;
      dueDate: string;
    }[];
    hourlyRate?: number;
    sessionRate?: number;
  };
  deliverables: {
    title: string;
    description: string;
    dueDate: string;
    status: 'pending' | 'in_progress' | 'completed' | 'overdue';
    acceptanceCriteria: string[];
  }[];
  notes: string;
  createdAt: string;
}

export default function EngagementDetailsEnhanced() {
  const { id } = useParams<{ id: string }>();
  const [location, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: engagement, isLoading: engagementLoading } = useQuery<Engagement>({
    queryKey: [`/api/engagement/engagements/${id}`],
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: coachees = [], isLoading: coacheesLoading } = useQuery<EngagementCoachee[]>({
    queryKey: [`/api/engagement/coachees/${id}`],
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  const { data: sessions = [], isLoading: sessionsLoading } = useQuery<EngagementSession[]>({
    queryKey: [`/api/engagement/sessions/${id}`],
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  const { data: invoices = [], isLoading: invoicesLoading } = useQuery<EngagementInvoice[]>({
    queryKey: [`/api/engagement/engagement-invoices/${id}`],
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  const { data: contracts = [], isLoading: contractsLoading } = useQuery<EngagementContract[]>({
    queryKey: [`/api/engagement/contracts/${id}`],
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  const { data: clientCompany } = useQuery({
    queryKey: [`/api/engagement/client-companies/${engagement?.clientCompanyId}`],
    enabled: !!engagement?.clientCompanyId,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  if (engagementLoading || !engagement) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="h-8 w-48 bg-gray-200 animate-pulse rounded"></div>
          <div className="h-10 w-32 bg-gray-200 animate-pulse rounded"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="h-32 bg-gray-200 animate-pulse rounded"></div>
          <div className="h-32 bg-gray-200 animate-pulse rounded"></div>
          <div className="h-32 bg-gray-200 animate-pulse rounded"></div>
        </div>
        <div className="flex items-center justify-center h-32">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2 text-gray-600">Loading engagement details...</span>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const calculateEngagementProgress = () => {
    if (!engagement?.contractDetails?.totalSessions) return 0;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    return (completedSessions / engagement.contractDetails.totalSessions) * 100;
  };

  const calculateFinancialHealth = () => {
    if (!engagement?.financialInfo) return { health: 'good', score: 85 };
    const { totalRevenue, totalExpenses, outstandingAmount } = engagement.financialInfo;
    const profitMargin = totalRevenue > 0 ? ((totalRevenue - totalExpenses) / totalRevenue) * 100 : 0;
    const outstandingRatio = totalRevenue > 0 ? (outstandingAmount / totalRevenue) * 100 : 0;
    
    let score = 100;
    if (profitMargin < 20) score -= 20;
    if (outstandingRatio > 30) score -= 30;
    
    return {
      health: score >= 80 ? 'excellent' : score >= 60 ? 'good' : score >= 40 ? 'fair' : 'poor',
      score: Math.max(0, score),
      profitMargin,
      outstandingRatio
    };
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount / 100);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not specified';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const progressPercentage = calculateEngagementProgress();
  const financialHealth = calculateFinancialHealth();

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/coach-engagement-management")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Engagements
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{engagement.title}</h1>
            <p className="text-gray-600">{engagement.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge className={getStatusColor(engagement.status)}>
            {engagement.status.toUpperCase()}
          </Badge>
          <Badge variant="outline">{engagement.type}</Badge>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Coachees</p>
                <p className="text-2xl font-bold">{coachees.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Target className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Progress</p>
                <p className="text-2xl font-bold">{Math.round(progressPercentage)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Sessions</p>
                <p className="text-2xl font-bold">
                  {sessions.filter(s => s.status === 'completed').length}/
                  {engagement.contractDetails?.totalSessions || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <DollarSign className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Revenue</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(engagement.financialInfo?.totalRevenue || 0, 
                    engagement.contractDetails?.currency)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="coachees">Coachees</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="financials">Financials</TabsTrigger>
          <TabsTrigger value="contracts">Contracts</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Engagement Details */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Engagement Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Start Date</Label>
                    <p className="text-sm text-gray-600">{formatDate(engagement.startDate)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">End Date</Label>
                    <p className="text-sm text-gray-600">{formatDate(engagement.endDate)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Session Duration</Label>
                    <p className="text-sm text-gray-600">
                      {engagement.contractDetails?.sessionDuration || 0} minutes
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Frequency</Label>
                    <p className="text-sm text-gray-600">
                      {engagement.contractDetails?.sessionFrequency || 'Not specified'}
                    </p>
                  </div>
                </div>

                <Separator />

                <div>
                  <Label className="text-sm font-medium mb-2 block">Progress Overview</Label>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Sessions Completed</span>
                      <span>{Math.round(progressPercentage)}%</span>
                    </div>
                    <Progress value={progressPercentage} className="h-2" />
                  </div>
                </div>

                <Separator />

                <div>
                  <Label className="text-sm font-medium mb-2 block">Deliverables</Label>
                  <div className="space-y-2">
                    {engagement.contractDetails?.deliverables?.map((deliverable, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm">{deliverable}</span>
                      </div>
                    )) || <p className="text-sm text-gray-500">No deliverables specified</p>}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Client Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Client Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold">{clientCompany?.name || 'Loading...'}</h3>
                  <p className="text-sm text-gray-600">{clientCompany?.industry}</p>
                </div>

                {clientCompany?.contactInfo?.primaryContact && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Primary Contact</Label>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {clientCompany.contactInfo.primaryContact.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {clientCompany.contactInfo.primaryContact.title}
                      </p>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Mail className="h-3 w-3" />
                        {clientCompany.contactInfo.primaryContact.email}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="h-3 w-3" />
                        {clientCompany.contactInfo.primaryContact.phone}
                      </div>
                    </div>
                  </div>
                )}

                {clientCompany?.website && (
                  <div className="flex items-center gap-2 text-sm text-blue-600">
                    <Globe className="h-3 w-3" />
                    <a href={clientCompany.website} target="_blank" rel="noopener noreferrer">
                      {clientCompany.website}
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Milestones */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Milestones & Payment Schedule
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {engagement.contractDetails?.milestones?.map((milestone, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${
                        milestone.status === 'completed' ? 'bg-green-100 text-green-600' :
                        milestone.status === 'overdue' ? 'bg-red-100 text-red-600' :
                        'bg-yellow-100 text-yellow-600'
                      }`}>
                        {milestone.status === 'completed' ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : milestone.status === 'overdue' ? (
                          <XCircle className="h-4 w-4" />
                        ) : (
                          <AlertCircle className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-medium">{milestone.name}</h4>
                        <p className="text-sm text-gray-600">{milestone.description}</p>
                        <p className="text-xs text-gray-500">Due: {formatDate(milestone.dueDate)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {formatCurrency(milestone.amount, engagement.contractDetails?.currency)}
                      </p>
                      <Badge variant={milestone.status === 'completed' ? 'default' : 'secondary'}>
                        {milestone.status}
                      </Badge>
                    </div>
                  </div>
                )) || <p className="text-gray-500 text-center py-4">No milestones defined</p>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Coachees Tab */}
        <TabsContent value="coachees" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Coachees Progress
                </span>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Coachee
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {coachees.map((coachee) => (
                  <div key={coachee.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <Avatar>
                        <AvatarImage src={coachee.user.profileImage} />
                        <AvatarFallback>
                          {coachee.user.displayName.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h4 className="font-medium">{coachee.user.displayName}</h4>
                        <p className="text-sm text-gray-600">{coachee.user.email}</p>
                        <div className="flex items-center gap-4 mt-1">
                          <Badge variant="outline">{coachee.role}</Badge>
                          <Badge className={getStatusColor(coachee.status)}>
                            {coachee.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-right space-y-2">
                      <div className="flex items-center gap-4">
                        <div className="text-sm">
                          <span className="font-medium">{coachee.completedSessions}</span>
                          <span className="text-gray-500">/{coachee.totalSessions}</span>
                          <span className="text-gray-500 ml-1">sessions</span>
                        </div>
                        <div className="w-24">
                          <Progress value={coachee.progressPercentage} className="h-2" />
                        </div>
                        <span className="text-sm font-medium w-12 text-right">
                          {Math.round(coachee.progressPercentage)}%
                        </span>
                      </div>
                      <div className="text-xs text-gray-500">
                        {coachee.lastSessionDate && (
                          <span>Last: {formatDate(coachee.lastSessionDate)}</span>
                        )}
                        {coachee.nextSessionDate && (
                          <span className="ml-2">Next: {formatDate(coachee.nextSessionDate)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {coachees.length === 0 && (
                  <p className="text-gray-500 text-center py-8">No coachees assigned yet</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sessions Tab */}
        <TabsContent value="sessions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Sessions Overview
                </span>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Schedule Session
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {sessions.map((session) => (
                  <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-lg ${
                        session.status === 'completed' ? 'bg-green-100 text-green-600' :
                        session.status === 'scheduled' ? 'bg-blue-100 text-blue-600' :
                        session.status === 'cancelled' ? 'bg-red-100 text-red-600' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        <Calendar className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="font-medium">{session.title}</h4>
                        <p className="text-sm text-gray-600">{session.description}</p>
                        <div className="flex items-center gap-4 mt-1">
                          <span className="text-sm text-gray-500">
                            {formatDate(session.scheduledDate)}
                          </span>
                          <span className="text-sm text-gray-500">
                            {session.duration} min
                          </span>
                          <span className="text-sm text-gray-500">
                            with {session.learnerName}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(session.status)}>
                        {session.status}
                      </Badge>
                      <Button variant="ghost" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {sessions.length === 0 && (
                  <p className="text-gray-500 text-center py-8">No sessions scheduled yet</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Financials Tab */}
        <TabsContent value="financials" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Financial Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Financial Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Total Revenue</Label>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCurrency(engagement.financialInfo?.totalRevenue || 0, 
                        engagement.contractDetails?.currency)}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Total Expenses</Label>
                    <p className="text-2xl font-bold text-red-600">
                      {formatCurrency(engagement.financialInfo?.totalExpenses || 0, 
                        engagement.contractDetails?.currency)}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Outstanding</Label>
                    <p className="text-2xl font-bold text-yellow-600">
                      {formatCurrency(engagement.financialInfo?.outstandingAmount || 0, 
                        engagement.contractDetails?.currency)}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Profit Margin</Label>
                    <p className="text-2xl font-bold text-blue-600">
                      {Math.round(financialHealth.profitMargin)}%
                    </p>
                  </div>
                </div>

                <Separator />

                <div>
                  <Label className="text-sm font-medium mb-2 block">Financial Health</Label>
                  <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-lg ${
                      financialHealth.health === 'excellent' ? 'bg-green-100 text-green-600' :
                      financialHealth.health === 'good' ? 'bg-blue-100 text-blue-600' :
                      financialHealth.health === 'fair' ? 'bg-yellow-100 text-yellow-600' :
                      'bg-red-100 text-red-600'
                    }`}>
                      <TrendingUp className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium capitalize">{financialHealth.health}</p>
                      <p className="text-sm text-gray-600">Score: {Math.round(financialHealth.score)}/100</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Invoices */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Receipt className="h-5 w-5" />
                    Invoices
                  </span>
                  <Button size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    New Invoice
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {invoices.map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <h4 className="font-medium">{invoice.invoiceNumber}</h4>
                        <p className="text-sm text-gray-600">{invoice.description}</p>
                        <p className="text-xs text-gray-500">Due: {formatDate(invoice.dueDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">
                          {formatCurrency(invoice.amount, invoice.currency)}
                        </p>
                        <Badge className={getStatusColor(invoice.status)}>
                          {invoice.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {invoices.length === 0 && (
                    <p className="text-gray-500 text-center py-4">No invoices created yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Contracts Tab */}
        <TabsContent value="contracts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Contract className="h-5 w-5" />
                  Contract Management
                </span>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  New Contract
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {contracts.map((contract) => (
                  <div key={contract.id} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-medium">{contract.title}</h4>
                        <p className="text-sm text-gray-600">{contract.contractNumber}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(contract.status)}>
                          {contract.status}
                        </Badge>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <Label className="font-medium">Total Amount</Label>
                        <p className="text-gray-600">
                          {formatCurrency(contract.financialTerms?.totalAmount || 0, 
                            contract.financialTerms?.currency)}
                        </p>
                      </div>
                      <div>
                        <Label className="font-medium">Session Rate</Label>
                        <p className="text-gray-600">
                          {contract.financialTerms?.sessionRate 
                            ? formatCurrency(contract.financialTerms.sessionRate, contract.financialTerms.currency)
                            : 'Not specified'}
                        </p>
                      </div>
                      <div>
                        <Label className="font-medium">Created</Label>
                        <p className="text-gray-600">{formatDate(contract.createdAt)}</p>
                      </div>
                    </div>

                    {contract.deliverables && contract.deliverables.length > 0 && (
                      <div className="mt-4">
                        <Label className="font-medium mb-2 block">Deliverables</Label>
                        <div className="space-y-2">
                          {contract.deliverables.map((deliverable, index) => (
                            <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                              <span className="text-sm">{deliverable.title}</span>
                              <Badge variant="outline" className={
                                deliverable.status === 'completed' ? 'border-green-500 text-green-600' :
                                deliverable.status === 'overdue' ? 'border-red-500 text-red-600' :
                                'border-gray-500 text-gray-600'
                              }>
                                {deliverable.status}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {contracts.length === 0 && (
                  <div className="text-center py-8">
                    <Contract className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No contracts created yet</p>
                    <p className="text-sm text-gray-400">Create your first contract to get started</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Engagement Reports
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium mb-3">Session Analytics</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm">Completed Sessions</span>
                      <span className="font-medium">
                        {sessions.filter(s => s.status === 'completed').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Scheduled Sessions</span>
                      <span className="font-medium">
                        {sessions.filter(s => s.status === 'scheduled').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Cancelled Sessions</span>
                      <span className="font-medium">
                        {sessions.filter(s => s.status === 'cancelled').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Total Duration</span>
                      <span className="font-medium">
                        {sessions.filter(s => s.status === 'completed').reduce((acc, s) => acc + s.duration, 0)} min
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Financial Summary</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm">Invoices Sent</span>
                      <span className="font-medium">
                        {engagement.financialInfo?.invoicesSent || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Invoices Paid</span>
                      <span className="font-medium">
                        {engagement.financialInfo?.invoicesPaid || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Payment Rate</span>
                      <span className="font-medium">
                        {engagement.financialInfo?.invoicesSent 
                          ? Math.round((engagement.financialInfo.invoicesPaid / engagement.financialInfo.invoicesSent) * 100)
                          : 0}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Profit Margin</span>
                      <span className="font-medium">
                        {Math.round(financialHealth.profitMargin)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}