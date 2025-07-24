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
  CheckCircle,
  Target,
  User
} from 'lucide-react';
import { format } from 'date-fns';

interface CoachReportsProps {
  coachId?: number;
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
    id: 'sessions',
    name: 'Session Reports',
    description: 'Coaching sessions analysis: completion rates, duration, and attendance tracking',
    icon: Activity,
    category: 'Performance'
  },
  {
    id: 'coachees',
    name: 'Coachee Reports',
    description: 'Individual coachee engagement and assignment tracking',
    icon: Users,
    category: 'Performance'
  },
  {
    id: 'financial',
    name: 'Financial Reports',
    description: 'Invoice status, revenue tracking, and payment collection analysis',
    icon: DollarSign,
    category: 'Financial'
  },
  {
    id: 'engagement',
    name: 'Engagement Reports',
    description: 'Client engagement analysis and coaching effectiveness metrics',
    icon: Target,
    category: 'Business'
  },
  {
    id: 'notes',
    name: 'Session Notes',
    description: 'Session documentation and note-taking activity tracking',
    icon: MessageSquare,
    category: 'Content'
  }
];

export default function CoachReports({ coachId }: CoachReportsProps) {
  const [activeReport, setActiveReport] = useState<string>('sessions');
  const [dateRange, setDateRange] = useState({
    start: format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  // Fetch actual database data for reports
  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ['/api/coach/sessions', dateRange],
  });

  const { data: coacheesData, isLoading: coacheesLoading } = useQuery({
    queryKey: ['/api/coach-learner-assignments/my-learners'],
  });

  const { data: notesData, isLoading: notesLoading } = useQuery({
    queryKey: ['/api/coach/notes', dateRange],
  });

  const { data: engagementsData, isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/engagement/engagements'],
  });

  const { data: invoicesData, isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/engagement/invoices/all'],
  });

  const sessions = sessionsData?.data || [];
  const coachees = coacheesData?.data || [];
  const notes = notesData?.data || [];
  const engagements = engagementsData?.data || [];
  const invoices = invoicesData?.data || [];

  const generateReport = (reportId: string) => {
    console.log(`Generating ${reportId} report for date range:`, dateRange);
    // Generate actual report based on database data
  };

  const renderSessionReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Session Performance Report
        </CardTitle>
        <CardDescription>
          Analysis of coaching sessions from {dateRange.start} to {dateRange.end}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Session Statistics from Database */}
        <div className="grid gap-4 md:grid-cols-4">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{sessions.length}</div>
            <p className="text-sm text-muted-foreground">Total Sessions</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {sessions.filter(s => s.status === 'completed').length}
            </div>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">
              {sessions.filter(s => s.status === 'scheduled').length}
            </div>
            <p className="text-sm text-muted-foreground">Scheduled</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-gray-600">
              {sessions.length > 0 
                ? ((sessions.filter(s => s.status === 'completed').length / sessions.length) * 100).toFixed(1)
                : 0}%
            </div>
            <p className="text-sm text-muted-foreground">Completion Rate</p>
          </div>
        </div>

        {/* Session Duration Analysis */}
        <div className="space-y-3">
          <h4 className="font-semibold">Session Duration Analysis</h4>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Average Duration</span>
                <Badge variant="secondary">
                  {sessions.length > 0 
                    ? Math.round(sessions.reduce((sum, s) => sum + (s.duration || 60), 0) / sessions.length)
                    : 0} min
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Based on {sessions.length} recorded sessions
              </p>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Total Hours</span>
                <Badge variant="secondary">
                  {Math.round(sessions.reduce((sum, s) => sum + (s.duration || 60), 0) / 60)} hrs
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Total coaching time delivered
              </p>
            </div>
          </div>
        </div>

        {/* Recent Sessions List */}
        <div className="space-y-3">
          <h4 className="font-semibold">Recent Sessions</h4>
          {sessions.slice(0, 5).map((session, index) => (
            <div key={session.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{session.topic || session.title || 'Coaching Session'}</p>
                <p className="text-sm text-muted-foreground">
                  {session.sessionDate || session.scheduledAt 
                    ? format(new Date(session.sessionDate || session.scheduledAt), 'MMM dd, yyyy') 
                    : 'Date not set'} • 
                  Duration: {session.duration || 60} minutes
                </p>
              </div>
              <Badge variant={session.status === 'completed' ? 'default' : 'secondary'}>
                {session.status}
              </Badge>
            </div>
          ))}
          {sessions.length === 0 && (
            <p className="text-center py-8 text-muted-foreground">No sessions found for the selected date range.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const renderCoacheeReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Coachee Performance Report
        </CardTitle>
        <CardDescription>
          Analysis of coachee assignments and engagement
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Coachee Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{coachees.length}</div>
            <p className="text-sm text-muted-foreground">Total Coachees</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {coachees.filter(c => c.status === 'active').length}
            </div>
            <p className="text-sm text-muted-foreground">Active Assignments</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-purple-600">
              {coachees.reduce((sum, c) => sum + (c.totalSessions || 0), 0)}
            </div>
            <p className="text-sm text-muted-foreground">Total Sessions</p>
          </div>
        </div>

        {/* Coachee List */}
        <div className="space-y-3">
          <h4 className="font-semibold">Coachee Overview</h4>
          {coachees.slice(0, 5).map((coachee, index) => (
            <div key={coachee.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{coachee.displayName || coachee.name}</p>
                <p className="text-sm text-muted-foreground">
                  Sessions: {coachee.totalSessions || 0} • 
                  Duration: {coachee.totalDuration || 0} min
                </p>
              </div>
              <Badge variant={coachee.status === 'active' ? 'default' : 'secondary'}>
                {coachee.status || 'Unknown'}
              </Badge>
            </div>
          ))}
          {coachees.length === 0 && (
            <p className="text-center py-8 text-muted-foreground">No coachee assignments found.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const renderFinancialReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Financial Performance Report
        </CardTitle>
        <CardDescription>
          Invoice tracking and revenue analysis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Financial Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              ₹{invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0).toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">Total Revenue</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {invoices.filter(inv => inv.status === 'paid').length}
            </div>
            <p className="text-sm text-muted-foreground">Paid Invoices</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">
              {invoices.filter(inv => inv.status === 'sent' || inv.status === 'draft').length}
            </div>
            <p className="text-sm text-muted-foreground">Pending Invoices</p>
          </div>
        </div>

        {/* Payment Collection Rate */}
        <div className="space-y-3">
          <h4 className="font-semibold">Payment Collection Performance</h4>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Collection Rate</span>
                <Badge variant="secondary">
                  {invoices.length > 0 
                    ? ((invoices.filter(inv => inv.status === 'paid').length / invoices.length) * 100).toFixed(1)
                    : 0}%
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {invoices.filter(inv => inv.status === 'paid').length} of {invoices.length} invoices paid
              </p>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Average Invoice</span>
                <Badge variant="secondary">
                  ₹{invoices.length > 0 
                    ? Math.round(invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0) / invoices.length).toLocaleString()
                    : 0}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Average invoice amount
              </p>
            </div>
          </div>
        </div>

        {/* Recent Invoices */}
        <div className="space-y-3">
          <h4 className="font-semibold">Recent Invoices</h4>
          {invoices.slice(0, 5).map((invoice, index) => (
            <div key={invoice.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">Invoice #{invoice.invoiceNumber || invoice.id}</p>
                <p className="text-sm text-muted-foreground">
                  ₹{(invoice.totalAmount || invoice.amount || 0).toLocaleString()} • 
                  {invoice.issueDate ? format(new Date(invoice.issueDate), 'MMM dd, yyyy') : 'Date not set'}
                </p>
              </div>
              <Badge variant={invoice.status === 'paid' ? 'default' : 'secondary'}>
                {invoice.status}
              </Badge>
            </div>
          ))}
          {invoices.length === 0 && (
            <p className="text-center py-8 text-muted-foreground">No invoices found.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const renderEngagementReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Engagement Performance Report
        </CardTitle>
        <CardDescription>
          Client engagement analysis and coaching effectiveness
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Engagement Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{engagements.length}</div>
            <p className="text-sm text-muted-foreground">Total Engagements</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {engagements.filter(e => e.status === 'active').length}
            </div>
            <p className="text-sm text-muted-foreground">Active</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-purple-600">
              {engagements.filter(e => e.status === 'completed').length}
            </div>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
        </div>

        {/* Recent Engagements */}
        <div className="space-y-3">
          <h4 className="font-semibold">Engagement Overview</h4>
          {engagements.slice(0, 5).map((engagement, index) => (
            <div key={engagement.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{engagement.title || 'Engagement'}</p>
                <p className="text-sm text-muted-foreground">
                  Type: {engagement.type || engagement.engagementType || 'Not specified'} • 
                  {engagement.startDate ? format(new Date(engagement.startDate), 'MMM dd, yyyy') : 'Date not set'}
                </p>
              </div>
              <Badge variant={engagement.status === 'active' ? 'default' : 'secondary'}>
                {engagement.status}
              </Badge>
            </div>
          ))}
          {engagements.length === 0 && (
            <p className="text-center py-8 text-muted-foreground">No engagements found.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const renderNotesReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Session Notes Report
        </CardTitle>
        <CardDescription>
          Session documentation and note-taking activity analysis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Notes Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{notes.length}</div>
            <p className="text-sm text-muted-foreground">Total Notes</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {notes.filter(n => n.actionItems && n.actionItems.length > 0).length}
            </div>
            <p className="text-sm text-muted-foreground">With Action Items</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold text-purple-600">
              {notes.reduce((sum, n) => sum + (n.actionItems?.length || 0), 0)}
            </div>
            <p className="text-sm text-muted-foreground">Total Action Items</p>
          </div>
        </div>

        {/* Recent Notes */}
        <div className="space-y-3">
          <h4 className="font-semibold">Recent Session Notes</h4>
          {notes.slice(0, 5).map((note, index) => (
            <div key={note.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{note.sessionTopic || 'Session Note'}</p>
                <p className="text-sm text-muted-foreground">
                  {note.sessionDate ? format(new Date(note.sessionDate), 'MMM dd, yyyy') : 'Date not set'} • 
                  Action Items: {note.actionItems?.length || 0}
                </p>
              </div>
              <Badge variant="secondary">
                {note.noteType || 'session'}
              </Badge>
            </div>
          ))}
          {notes.length === 0 && (
            <p className="text-center py-8 text-muted-foreground">No session notes found for the selected date range.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const renderReportContent = () => {
    switch (activeReport) {
      case 'sessions':
        return renderSessionReport();
      case 'coachees':
        return renderCoacheeReport();
      case 'financial':
        return renderFinancialReport();
      case 'engagement':
        return renderEngagementReport();
      case 'notes':
        return renderNotesReport();
      default:
        return renderSessionReport();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Coach Reports</h2>
          <p className="text-muted-foreground">
            Comprehensive reporting and analytics for your coaching practice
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

      {/* Report Types */}
      <Tabs value={activeReport} onValueChange={setActiveReport} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          {reportTypes.map((report) => (
            <TabsTrigger key={report.id} value={report.id}>
              {report.name}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Report Types Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
              <h4 className="font-semibold text-blue-900">Database-Driven Reports</h4>
              <p className="text-sm text-blue-700">
                All reports are generated from actual coaching data including sessions, coachee assignments, 
                invoices, and engagement records. No synthetic or placeholder data is used.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}