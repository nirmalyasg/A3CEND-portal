import { useState, useMemo } from 'react';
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
  Building,
  UserCheck
} from 'lucide-react';
import { format } from 'date-fns';
import EngagementReports from './EngagementReports';
import ClientReports from './ClientReports';
import CoachReports from './CoachReports';
import SessionReports from './SessionReports';
import FinancialReports from './FinancialReports';
import NotesReports from './NotesReports';
import FeedbackReports from './FeedbackReports';
import AnalyticsReports from './AnalyticsReports';

interface ReportType {
  id: string;
  name: string;
  description: string;
  icon: any;
  category: string;
}

const reportTypes: ReportType[] = [
  {
    id: 'engagement',
    name: 'Engagement Reports',
    description: 'Comprehensive engagement status, progress, and completion reports',
    icon: Users,
    category: 'Business'
  },
  {
    id: 'client',
    name: 'Client Reports',
    description: 'Client company analysis, engagement history, and satisfaction metrics',
    icon: Building,
    category: 'Business'
  },
  {
    id: 'coach',
    name: 'Coach Reports',
    description: 'Coach performance, utilization, and engagement effectiveness',
    icon: UserCheck,
    category: 'Performance'
  },
  {
    id: 'session',
    name: 'Session Reports',
    description: 'Session analytics, attendance, completion rates, and scheduling insights',
    icon: Activity,
    category: 'Performance'
  },
  {
    id: 'financial',
    name: 'Financial Reports',
    description: 'Revenue analysis, invoice tracking, payment status, and financial summaries',
    icon: DollarSign,
    category: 'Financial'
  },
  {
    id: 'notes',
    name: 'Notes & Actions',
    description: 'Session notes analysis, action items tracking, and completion reports',
    icon: MessageSquare,
    category: 'Content'
  },
  {
    id: 'feedback',
    name: 'Feedback Reports',
    description: 'Client feedback analysis, ratings, and satisfaction trends',
    icon: TrendingUp,
    category: 'Content'
  },
  {
    id: 'analytics',
    name: 'Analytics Dashboard',
    description: 'Comprehensive business intelligence and data visualization',
    icon: BarChart3,
    category: 'Analytics'
  }
];

export default function CustomReportsManagement() {
  const [activeReport, setActiveReport] = useState<string>('engagement');
  const [dateRange, setDateRange] = useState({
    start: format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  // Fetch company profile
  const { data: companyProfile } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
  });

  const categories = useMemo(() => {
    const cats = Array.from(new Set(reportTypes.map(r => r.category)));
    return cats.map(cat => ({
      name: cat,
      reports: reportTypes.filter(r => r.category === cat)
    }));
  }, []);

  const renderReportContent = () => {
    switch (activeReport) {
      case 'engagement':
        return <EngagementReports dateRange={dateRange} />;
      case 'client':
        return <ClientReports dateRange={dateRange} />;
      case 'coach':
        return <CoachReports dateRange={dateRange} />;
      case 'session':
        return <SessionReports dateRange={dateRange} />;
      case 'financial':
        return <FinancialReports dateRange={dateRange} />;
      case 'notes':
        return <NotesReports dateRange={dateRange} />;
      case 'feedback':
        return <FeedbackReports dateRange={dateRange} />;
      case 'analytics':
        return <AnalyticsReports dateRange={dateRange} />;
      default:
        return <EngagementReports dateRange={dateRange} />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Custom Reports</h1>
          <p className="text-muted-foreground">
            Generate comprehensive reports and analytics for your coaching business
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
            className="px-3 py-1 border rounded-md text-sm"
          />
          <span className="text-sm text-muted-foreground">to</span>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
            className="px-3 py-1 border rounded-md text-sm"
          />
          <Button variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Report Categories Sidebar */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Report Categories</CardTitle>
              <CardDescription>Select a report type to generate</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {categories.map((category) => (
                <div key={category.name} className="space-y-2">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                    {category.name}
                  </h3>
                  <div className="space-y-1">
                    {category.reports.map((report) => {
                      const Icon = report.icon;
                      return (
                        <button
                          key={report.id}
                          onClick={() => setActiveReport(report.id)}
                          className={`w-full text-left p-3 rounded-lg transition-colors ${
                            activeReport === report.id
                              ? 'bg-primary text-primary-foreground'
                              : 'hover:bg-muted'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon className="h-4 w-4" />
                            <div>
                              <div className="font-medium text-sm">{report.name}</div>
                              <div className="text-xs text-muted-foreground line-clamp-2">
                                {report.description}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Main Report Content */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>
                    {reportTypes.find(r => r.id === activeReport)?.name}
                  </CardTitle>
                  <CardDescription>
                    {reportTypes.find(r => r.id === activeReport)?.description}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Filter className="h-4 w-4 mr-2" />
                    Filters
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {renderReportContent()}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}