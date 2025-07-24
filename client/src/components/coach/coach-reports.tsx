import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  Target
} from 'lucide-react';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
    id: 'session',
    name: 'Session Reports',
    description: 'Detailed analysis of coaching sessions, attendance, and completion rates',
    icon: Activity,
    category: 'Performance'
  },
  {
    id: 'learner',
    name: 'Coachee Reports',
    description: 'Individual learner progress, engagement levels, and outcomes',
    icon: Users,
    category: 'Performance'
  },
  {
    id: 'financial',
    name: 'Financial Reports',
    description: 'Revenue analysis, billing summaries, and payment tracking',
    icon: DollarSign,
    category: 'Financial'
  },
  {
    id: 'productivity',
    name: 'Productivity Reports',
    description: 'Session notes, action items completion, and coaching effectiveness',
    icon: Target,
    category: 'Productivity'
  },
  {
    id: 'engagement',
    name: 'Engagement Reports',
    description: 'Client engagement analysis and satisfaction metrics',
    icon: TrendingUp,
    category: 'Engagement'
  },
  {
    id: 'notes',
    name: 'Notes & Actions',
    description: 'Session documentation and action items tracking',
    icon: MessageSquare,
    category: 'Content'
  }
];

export default function CoachReports({ coachId }: CoachReportsProps) {
  const [activeReport, setActiveReport] = useState<string>('session');
  const [dateRange, setDateRange] = useState({
    start: format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  // Fetch data for reports
  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ['/api/coach/sessions', dateRange, coachId],
  });

  const { data: learnersData, isLoading: learnersLoading } = useQuery({
    queryKey: ['/api/coach/learners', coachId],
  });

  const { data: engagementsData, isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/coach/engagements', coachId],
  });

  const { data: invoicesData, isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/coach/invoices', dateRange, coachId],
  });

  const { data: notesData, isLoading: notesLoading } = useQuery({
    queryKey: ['/api/coach/notes', dateRange, coachId],
  });

  const sessions = sessionsData?.data || [];
  const learners = learnersData?.data || [];
  const engagements = engagementsData?.data || [];
  const invoices = invoicesData?.data || [];
  const notes = notesData?.data || [];

  const categories = useMemo(() => {
    const cats = Array.from(new Set(reportTypes.map(r => r.category)));
    return cats.map(cat => ({
      name: cat,
      reports: reportTypes.filter(r => r.category === cat)
    }));
  }, []);

  const generateReport = (reportId: string) => {
    // This would typically generate and download a report
    console.log(`Generating ${reportId} report for date range:`, dateRange);
    // Implement actual report generation logic here
  };

  const renderSessionReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Session Analysis Report
        </CardTitle>
        <CardDescription>
          Comprehensive overview of coaching sessions from {dateRange.start} to {dateRange.end}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Session Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">{sessions.length}</div>
            <p className="text-sm text-muted-foreground">Total Sessions</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {sessions.filter(s => s.status === 'completed').length}
            </div>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {sessions.length > 0 
                ? ((sessions.filter(s => s.status === 'completed').length / sessions.length) * 100).toFixed(1)
                : 0}%
            </div>
            <p className="text-sm text-muted-foreground">Completion Rate</p>
          </div>
        </div>

        {/* Session List */}
        <div className="space-y-3">
          <h4 className="font-semibold">Recent Sessions</h4>
          {sessions.slice(0, 5).map((session, index) => (
            <div key={session.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{session.topic || 'Coaching Session'}</p>
                <p className="text-sm text-muted-foreground">
                  {session.sessionDate ? format(new Date(session.sessionDate), 'MMM dd, yyyy') : 'Date not set'}
                </p>
              </div>
              <Badge variant={session.status === 'completed' ? 'default' : 'secondary'}>
                {session.status || 'scheduled'}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const renderLearnerReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Coachee Progress Report
        </CardTitle>
        <CardDescription>
          Individual learner progress and engagement metrics
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Learner Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">{learners.length}</div>
            <p className="text-sm text-muted-foreground">Total Coachees</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {learners.filter(l => l.status === 'active').length}
            </div>
            <p className="text-sm text-muted-foreground">Active</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {learners.length > 0 
                ? ((learners.filter(l => l.status === 'active').length / learners.length) * 100).toFixed(1)
                : 0}%
            </div>
            <p className="text-sm text-muted-foreground">Engagement Rate</p>
          </div>
        </div>

        {/* Learner List */}
        <div className="space-y-3">
          <h4 className="font-semibold">Coachee Overview</h4>
          {learners.slice(0, 5).map((learner, index) => (
            <div key={learner.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{learner.displayName || learner.email}</p>
                <p className="text-sm text-muted-foreground">
                  {learner.totalSessions || 0} sessions • {learner.totalDuration || 0} minutes
                </p>
              </div>
              <Badge variant={learner.status === 'active' ? 'default' : 'secondary'}>
                {learner.status || 'inactive'}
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
          Financial Summary Report
        </CardTitle>
        <CardDescription>
          Revenue, billing, and financial performance analysis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Financial Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              ₹{invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0).toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">Total Revenue</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">{invoices.length}</div>
            <p className="text-sm text-muted-foreground">Total Invoices</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              ₹{invoices.length > 0 
                ? (invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0) / invoices.length).toFixed(0)
                : 0}
            </div>
            <p className="text-sm text-muted-foreground">Avg Invoice Value</p>
          </div>
        </div>

        {/* Recent Invoices */}
        <div className="space-y-3">
          <h4 className="font-semibold">Recent Invoices</h4>
          {invoices.slice(0, 5).map((invoice, index) => (
            <div key={invoice.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">Invoice #{invoice.invoiceNumber || `INV-${index + 1}`}</p>
                <p className="text-sm text-muted-foreground">
                  {invoice.createdAt ? format(new Date(invoice.createdAt), 'MMM dd, yyyy') : 'Date not set'}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium">₹{(invoice.totalAmount || invoice.amount || 0).toLocaleString()}</p>
                <Badge variant={invoice.status === 'paid' ? 'default' : 'secondary'}>
                  {invoice.status || 'pending'}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const renderProductivityReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Productivity & Quality Report
        </CardTitle>
        <CardDescription>
          Session documentation, action items, and coaching effectiveness
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Productivity Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">{notes.length}</div>
            <p className="text-sm text-muted-foreground">Session Notes</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {sessions.length > 0 ? (notes.length / sessions.length).toFixed(1) : 0}
            </div>
            <p className="text-sm text-muted-foreground">Notes per Session</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {sessions.length > 0 
                ? (sessions.reduce((sum, s) => sum + (s.duration || 60), 0) / sessions.length).toFixed(0)
                : 0}
            </div>
            <p className="text-sm text-muted-foreground">Avg Duration (min)</p>
          </div>
        </div>

        {/* Quality Metrics */}
        <div className="space-y-3">
          <h4 className="font-semibold">Quality Metrics</h4>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="p-3 border rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm">Documentation Rate</span>
                <Badge variant="outline">
                  {notes.length > 0 && sessions.length > 0 
                    ? (notes.length / sessions.length) >= 0.8 ? 'Excellent' : 'Good'
                    : 'Starting'}
                </Badge>
              </div>
            </div>
            <div className="p-3 border rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm">Session Completion</span>
                <Badge variant="outline">
                  {sessions.length > 0 
                    ? ((sessions.filter(s => s.status === 'completed').length / sessions.length) * 100) >= 90 ? 'Excellent' : 'Good'
                    : 'Starting'}
                </Badge>
              </div>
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
          <TrendingUp className="h-5 w-5" />
          Engagement Analysis Report
        </CardTitle>
        <CardDescription>
          Client engagement levels and satisfaction metrics
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Engagement Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">{engagements.length}</div>
            <p className="text-sm text-muted-foreground">Total Engagements</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {engagements.filter(e => e.status === 'active').length}
            </div>
            <p className="text-sm text-muted-foreground">Active</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {engagements.length > 0 
                ? ((engagements.filter(e => e.status === 'completed').length / engagements.length) * 100).toFixed(1)
                : 0}%
            </div>
            <p className="text-sm text-muted-foreground">Success Rate</p>
          </div>
        </div>

        {/* Engagement List */}
        <div className="space-y-3">
          <h4 className="font-semibold">Recent Engagements</h4>
          {engagements.slice(0, 5).map((engagement, index) => (
            <div key={engagement.id || index} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">{engagement.title || `Engagement ${index + 1}`}</p>
                <p className="text-sm text-muted-foreground">
                  {engagement.clientCompanyName || 'Client Company'}
                </p>
              </div>
              <Badge variant={engagement.status === 'active' ? 'default' : 'secondary'}>
                {engagement.status || 'pending'}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const renderNotesReport = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Notes & Actions Report
        </CardTitle>
        <CardDescription>
          Session documentation and action items tracking
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Notes Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">{notes.length}</div>
            <p className="text-sm text-muted-foreground">Total Notes</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {notes.filter(n => new Date(n.createdAt) >= new Date(dateRange.start)).length}
            </div>
            <p className="text-sm text-muted-foreground">Recent Notes</p>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <div className="text-2xl font-bold">
              {sessions.length > 0 ? (notes.length / sessions.length).toFixed(1) : 0}
            </div>
            <p className="text-sm text-muted-foreground">Notes per Session</p>
          </div>
        </div>

        {/* Recent Notes */}
        <div className="space-y-3">
          <h4 className="font-semibold">Recent Session Notes</h4>
          {notes.slice(0, 5).map((note, index) => (
            <div key={note.id || index} className="p-3 border rounded-lg">
              <div className="flex justify-between items-start mb-2">
                <p className="font-medium">{note.title || 'Session Note'}</p>
                <span className="text-xs text-muted-foreground">
                  {note.createdAt ? format(new Date(note.createdAt), 'MMM dd') : 'Recent'}
                </span>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {note.content || note.description || 'Session documentation and insights...'}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const renderReportContent = () => {
    switch (activeReport) {
      case 'session':
        return renderSessionReport();
      case 'learner':
        return renderLearnerReport();
      case 'financial':
        return renderFinancialReport();
      case 'productivity':
        return renderProductivityReport();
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
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold">Reports & Analytics</h2>
          <p className="text-muted-foreground">
            Generate detailed reports on your coaching performance
          </p>
        </div>
        <Button onClick={() => generateReport(activeReport)} className="gap-2">
          <Download className="h-4 w-4" />
          Export Report
        </Button>
      </div>

      {/* Date Range Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Report Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="start-date">Start Date</Label>
              <Input
                id="start-date"
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-date">End Date</Label>
              <Input
                id="end-date"
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Categories */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Card key={category.name}>
            <CardHeader>
              <CardTitle className="text-lg">{category.name}</CardTitle>
              <CardDescription>{category.reports.length} report types available</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {category.reports.map((report) => {
                const Icon = report.icon;
                return (
                  <div
                    key={report.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      activeReport === report.id ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
                    }`}
                    onClick={() => setActiveReport(report.id)}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      <div>
                        <p className="font-medium text-sm">{report.name}</p>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {report.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Report Content */}
      <div className="mt-8">
        {renderReportContent()}
      </div>
    </div>
  );
}