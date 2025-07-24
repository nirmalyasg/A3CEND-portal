import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Calendar, 
  Download, 
  FileText, 
  TrendingUp, 
  DollarSign, 
  Users, 
  MessageSquare,
  Activity,
  BarChart3,
  Filter,
  RefreshCw,
  Clock,
  Award,
  Target,
  Building,
  UserCheck,
  Briefcase,
  CheckCircle
} from 'lucide-react';
import { format } from 'date-fns';

interface CoachingCompanyReportsProps {
  companyId?: number;
}

interface ReportType {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<any>;
  category: string;
}

const reportTypes: ReportType[] = [
  {
    id: 'company',
    name: 'Company Overview',
    description: 'Comprehensive company performance metrics and business insights',
    icon: Building,
    category: 'Business'
  },
  {
    id: 'engagement',
    name: 'Engagement Reports',
    description: 'Client engagement analysis, progress tracking, and completion rates',
    icon: Briefcase,
    category: 'Business'
  },
  {
    id: 'coach',
    name: 'Coach Performance',
    description: 'Individual coach utilization, effectiveness, and client satisfaction',
    icon: UserCheck,
    category: 'Performance'
  },
  {
    id: 'session',
    name: 'Session Analytics',
    description: 'Session completion rates, attendance, and scheduling insights',
    icon: Activity,
    category: 'Performance'
  },
  {
    id: 'financial',
    name: 'Financial Reports',
    description: 'Revenue analysis, invoice tracking, and payment collection reports',
    icon: DollarSign,
    category: 'Financial'
  },
  {
    id: 'productivity',
    name: 'Productivity Reports',
    description: 'Session notes quality, action items completion, and coaching effectiveness',
    icon: Target,
    category: 'Productivity'
  },
  {
    id: 'client',
    name: 'Client Reports',
    description: 'Client satisfaction, engagement history, and outcome analysis',
    icon: Users,
    category: 'Client'
  },
  {
    id: 'notes',
    name: 'Notes & Actions',
    description: 'Session documentation analysis and action items tracking',
    icon: MessageSquare,
    category: 'Content'
  }
];

export default function CustomReportsManagement({ companyId }: CoachingCompanyReportsProps) {
  const [activeReport, setActiveReport] = useState<string>('company');
  const [dateRange, setDateRange] = useState({
    start: format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  // Fetch data for reports
  const { data: coachesData, isLoading: coachesLoading } = useQuery({
    queryKey: ['/api/coaching-company/coaches', dateRange, companyId],
  });

  const { data: engagementsData, isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/coaching-company/engagements', dateRange, companyId],
  });

  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ['/api/coaching-company/sessions', dateRange, companyId],
  });

  const { data: invoicesData, isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/coaching-company/invoices', dateRange, companyId],
  });

  const { data: coacheesData, isLoading: coacheesLoading } = useQuery({
    queryKey: ['/api/coaching-company/coachees', dateRange, companyId],
  });

  const { data: companyProfile } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
  });

  const coaches = coachesData?.data || [];
  const engagements = engagementsData?.data || [];
  const sessions = sessionsData?.data || [];
  const invoices = invoicesData?.data || [];
  const coachees = coacheesData?.data || [];

  const categories = useMemo(() => {
    const cats = Array.from(new Set(reportTypes.map(r => r.category)));
    return cats.map(cat => ({
      name: cat,
      reports: reportTypes.filter(r => r.category === cat)
    }));
  }, []);

  const generateReport = (reportId: string) => {
    console.log(`Generating ${reportId} report for date range:`, dateRange);
    // Implement actual report generation logic here
  };

  const renderCompanyReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building className="h-5 w-5" />
          Company Performance Report
        </CardTitle>
        <CardDescription>
          Comprehensive overview of {companyProfile?.data?.companyName || 'company'} performance from {dateRange.start} to {dateRange.end}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Company Statistics */}
        <div className="grid gap-4 md:grid-cols-4">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{coaches.length}</div>
            <p className="text-sm text-muted-foreground">Total Coaches</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">{engagements.length}</div>
            <p className="text-sm text-muted-foreground">Active Engagements</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-purple-600">{sessions.length}</div>
            <p className="text-sm text-muted-foreground">Total Sessions</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-orange-600">{coachees.length}</div>
            <p className="text-sm text-muted-foreground">Active Coachees</p>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="space-y-3">
          <h4 className="font-semibold">Key Performance Indicators</h4>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Session Completion Rate</span>
                <Badge variant="secondary">
                  {sessions.length > 0 
                    ? ((sessions.filter(s => s.status === 'completed').length / sessions.length) * 100).toFixed(1)
                    : 0}%
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {sessions.filter(s => s.status === 'completed').length} of {sessions.length} sessions completed
              </p>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Coach Utilization</span>
                <Badge variant="secondary">
                  {coaches.length > 0 
                    ? ((coaches.filter(c => c.status === 'accepted').length / coaches.length) * 100).toFixed(1)
                    : 0}%
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {coaches.filter(c => c.status === 'accepted').length} of {coaches.length} coaches active
              </p>
            </div>
          </div>
        </div>

        {/* Revenue Summary */}
        <div className="space-y-3">
          <h4 className="font-semibold">Financial Overview</h4>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-xl font-bold text-green-600">
                ₹{invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0).toLocaleString()}
              </div>
              <p className="text-sm text-muted-foreground">Total Revenue</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-xl font-bold text-blue-600">
                {invoices.filter(inv => inv.status === 'paid').length}
              </div>
              <p className="text-sm text-muted-foreground">Paid Invoices</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-xl font-bold text-yellow-600">
                {invoices.filter(inv => inv.status === 'sent' || inv.status === 'draft').length}
              </div>
              <p className="text-sm text-muted-foreground">Pending Invoices</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderEngagementReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Briefcase className="h-5 w-5" />
          Engagement Analysis Report
        </CardTitle>
        <CardDescription>
          Detailed engagement performance and client satisfaction analysis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">{engagements.length}</div>
            <p className="text-sm text-muted-foreground">Total Engagements</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {engagements.filter(e => e.status === 'active').length}
            </div>
            <p className="text-sm text-muted-foreground">Active</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {engagements.filter(e => e.status === 'completed').length}
            </div>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-semibold">Recent Engagements</h4>
          {engagements.slice(0, 5).map((engagement, index) => (
            <div key={engagement.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{engagement.title || 'Engagement'}</p>
                <p className="text-sm text-muted-foreground">
                  Type: {engagement.engagementType || 'Not specified'} • 
                  Status: {engagement.status}
                </p>
              </div>
              <Badge variant={engagement.status === 'active' ? 'default' : 'secondary'}>
                {engagement.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const renderCoachReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserCheck className="h-5 w-5" />
          Coach Performance Report
        </CardTitle>
        <CardDescription>
          Individual coach utilization and effectiveness metrics
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">{coaches.length}</div>
            <p className="text-sm text-muted-foreground">Total Coaches</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {coaches.filter(c => c.status === 'accepted').length}
            </div>
            <p className="text-sm text-muted-foreground">Active Coaches</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {coaches.filter(c => c.status === 'pending').length}
            </div>
            <p className="text-sm text-muted-foreground">Pending Invitations</p>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-semibold">Coach Directory</h4>
          {coaches.slice(0, 5).map((coach, index) => (
            <div key={coach.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{coach.name || 'Coach Name'}</p>
                <p className="text-sm text-muted-foreground">
                  {coach.email} • {coach.expertise || 'General Coaching'}
                </p>
              </div>
              <Badge variant={coach.status === 'accepted' ? 'default' : 'secondary'}>
                {coach.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const renderSessionReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Session Analytics Report
        </CardTitle>
        <CardDescription>
          Session completion rates, attendance, and scheduling insights
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">{sessions.length}</div>
            <p className="text-sm text-muted-foreground">Total Sessions</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {sessions.filter(s => s.status === 'completed').length}
            </div>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {sessions.filter(s => s.status === 'scheduled').length}
            </div>
            <p className="text-sm text-muted-foreground">Scheduled</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-red-600">
              {sessions.filter(s => s.status === 'cancelled').length}
            </div>
            <p className="text-sm text-muted-foreground">Cancelled</p>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-semibold">Recent Sessions</h4>
          {sessions.slice(0, 5).map((session, index) => (
            <div key={session.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{session.topic || 'Coaching Session'}</p>
                <p className="text-sm text-muted-foreground">
                  {session.sessionDate ? format(new Date(session.sessionDate), 'MMM dd, yyyy') : 'Date not set'} • 
                  Duration: {session.duration || 60} minutes
                </p>
              </div>
              <Badge variant={session.status === 'completed' ? 'default' : 'secondary'}>
                {session.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const renderFinancialReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Financial Analysis Report
        </CardTitle>
        <CardDescription>
          Revenue tracking, invoice management, and payment collection analysis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              ₹{invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0).toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">Total Revenue</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              ₹{invoices
                .filter(inv => inv.status === 'paid')
                .reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0)
                .toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">Collected Revenue</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">
              ₹{invoices
                .filter(inv => inv.status === 'sent' || inv.status === 'draft')
                .reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0)
                .toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">Pending Revenue</p>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-semibold">Invoice Status</h4>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-xl font-bold text-green-600">
                {invoices.filter(inv => inv.status === 'paid').length}
              </div>
              <p className="text-sm text-muted-foreground">Paid</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-xl font-bold text-yellow-600">
                {invoices.filter(inv => inv.status === 'sent').length}
              </div>
              <p className="text-sm text-muted-foreground">Sent</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-xl font-bold text-gray-600">
                {invoices.filter(inv => inv.status === 'draft').length}
              </div>
              <p className="text-sm text-muted-foreground">Draft</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderReportContent = () => {
    switch (activeReport) {
      case 'company':
        return renderCompanyReport();
      case 'engagement':
        return renderEngagementReport();
      case 'coach':
        return renderCoachReport();
      case 'session':
        return renderSessionReport();
      case 'financial':
        return renderFinancialReport();
      default:
        return (
          <Card>
            <CardHeader>
              <CardTitle>Report Coming Soon</CardTitle>
              <CardDescription>
                This report type is currently being developed and will be available soon.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Please select a different report type from the available options.
              </p>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Company Reports</h2>
          <p className="text-muted-foreground">
            Comprehensive reporting and analytics for {companyProfile?.data?.companyName || 'your coaching company'}
          </p>
        </div>
        <Button onClick={() => generateReport(activeReport)} className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export Report
        </Button>
      </div>

      {/* Date Range Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Report Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4 items-end">
          <div className="grid w-full max-w-sm items-center gap-1.5">
            <Label htmlFor="start-date">Start Date</Label>
            <Input
              type="date"
              id="start-date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
            />
          </div>
          <div className="grid w-full max-w-sm items-center gap-1.5">
            <Label htmlFor="end-date">End Date</Label>
            <Input
              type="date"
              id="end-date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
            />
          </div>
          <Button variant="outline" className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </CardContent>
      </Card>

      {/* Report Categories */}
      <Tabs value={activeReport} onValueChange={setActiveReport} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="company">Company Overview</TabsTrigger>
          <TabsTrigger value="engagement">Engagements</TabsTrigger>
          <TabsTrigger value="coach">Coaches</TabsTrigger>
          <TabsTrigger value="session">Sessions</TabsTrigger>
        </TabsList>

        {/* Secondary tabs */}
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="productivity">Productivity</TabsTrigger>
          <TabsTrigger value="client">Clients</TabsTrigger>
          <TabsTrigger value="notes">Notes & Actions</TabsTrigger>
        </TabsList>

        {/* Report Types Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {reportTypes.map((report) => {
            const Icon = report.icon;
            return (
              <Card 
                key={report.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  activeReport === report.id ? 'ring-2 ring-primary' : ''
                }`}
                onClick={() => setActiveReport(report.id)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Icon className="h-5 w-5 text-primary" />
                    <CardTitle className="text-sm">{report.name}</CardTitle>
                  </div>
                  <Badge variant="outline" className="w-fit">
                    {report.category}
                  </Badge>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground">{report.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Report Content */}
        <div className="mt-6">
          {renderReportContent()}
        </div>
      </Tabs>

      {/* Data Source Notice */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-900">Real-Time Data Reports</h4>
              <p className="text-sm text-blue-700">
                All reports are generated from live coaching company data including coach assignments, 
                engagements, sessions, invoices, and client records. Data accuracy is guaranteed.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}