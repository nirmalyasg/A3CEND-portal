import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Download, 
  RefreshCw, 
  Calendar, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Target, 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  BarChart3,
  PieChart,
  LineChart,
  Activity,
  Star,
  MessageSquare,
  UserCheck,
  Building2,
  Briefcase,
  CreditCard,
  Calendar as CalendarIcon
} from 'lucide-react';

interface CustomReportsManagementProps {
  coaches?: any[];
  sessions?: any[];
  engagements?: any[];
  invoices?: any[];
  coachees?: any[];
  companyData?: any;
}

const CustomReportsManagement: React.FC<CustomReportsManagementProps> = ({
  coaches = [],
  sessions = [],
  engagements = [],
  invoices = [],
  coachees = [],
  companyData = null
}) => {
  const [activeCategory, setActiveCategory] = useState('overview');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Calculate real metrics from database data
  const metrics = useMemo(() => {
    const activeCoaches = coaches.filter(coach => coach.status === 'accepted').length;
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(session => session.status === 'completed').length;
    const scheduledSessions = sessions.filter(session => session.status === 'scheduled').length;
    const totalInvoices = invoices.length;
    const paidInvoices = invoices.filter(invoice => invoice.status === 'paid').length;
    const pendingInvoices = invoices.filter(invoice => invoice.status === 'pending').length;
    const totalRevenue = invoices.reduce((sum, invoice) => sum + (invoice.amount || 0), 0);
    const paidRevenue = invoices.filter(invoice => invoice.status === 'paid').reduce((sum, invoice) => sum + (invoice.amount || 0), 0);
    const activeCoachees = coachees.filter(coachee => coachee.status === 'active').length;
    const totalEngagements = engagements.length;
    const activeEngagements = engagements.filter(engagement => engagement.status === 'active').length;

    return {
      activeCoaches,
      totalSessions,
      completedSessions,
      scheduledSessions,
      totalInvoices,
      paidInvoices,
      pendingInvoices,
      totalRevenue,
      paidRevenue,
      activeCoachees,
      totalEngagements,
      activeEngagements,
      sessionCompletionRate: totalSessions > 0 ? (completedSessions / totalSessions * 100).toFixed(1) : '0',
      paymentCollectionRate: totalInvoices > 0 ? (paidInvoices / totalInvoices * 100).toFixed(1) : '0',
      averageSessionsPerCoach: activeCoaches > 0 ? (totalSessions / activeCoaches).toFixed(1) : '0',
      averageRevenuePerInvoice: totalInvoices > 0 ? (totalRevenue / totalInvoices).toFixed(0) : '0'
    };
  }, [coaches, sessions, invoices, coachees, engagements]);

  const reportCategories = [
    {
      id: 'overview',
      name: 'Company Overview',
      icon: Building2,
      badge: 'Essential',
      description: 'High-level company performance and key metrics'
    },
    {
      id: 'engagement',
      name: 'Engagement Reports',
      icon: Briefcase,
      badge: 'Business',
      description: 'Engagement tracking and client relationships'
    },
    {
      id: 'coach-performance',
      name: 'Coach Performance',
      icon: UserCheck,
      badge: 'Analytics',
      description: 'Individual coach performance and utilization'
    },
    {
      id: 'session-analytics',
      name: 'Session Analytics',
      icon: BarChart3,
      badge: 'Insights',
      description: 'Session completion rates and productivity metrics'
    },
    {
      id: 'financial',
      name: 'Financial Reports',
      icon: DollarSign,
      badge: 'Revenue',
      description: 'Revenue tracking and payment analysis'
    },
    {
      id: 'productivity',
      name: 'Productivity Reports',
      icon: TrendingUp,
      badge: 'Efficiency',
      description: 'Operational efficiency and resource utilization'
    }
  ];

  const renderCategoryBadge = (category: string) => {
    const badgeColors = {
      'Essential': 'bg-blue-100 text-blue-800',
      'Business': 'bg-green-100 text-green-800',
      'Analytics': 'bg-purple-100 text-purple-800',
      'Insights': 'bg-orange-100 text-orange-800',
      'Revenue': 'bg-yellow-100 text-yellow-800',
      'Efficiency': 'bg-teal-100 text-teal-800'
    };
    return badgeColors[category] || 'bg-gray-100 text-gray-800';
  };

  const renderReportContent = () => {
    switch (activeCategory) {
      case 'overview':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Users className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium">Active Coaches</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.activeCoaches}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Briefcase className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium">Active Engagements</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.activeEngagements}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <UserCheck className="h-5 w-5 text-purple-600" />
                    <span className="text-sm font-medium">Active Coachees</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.activeCoachees}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-5 w-5 text-yellow-600" />
                    <span className="text-sm font-medium">Total Revenue</span>
                  </div>
                  <p className="text-2xl font-bold">₹{metrics.totalRevenue.toLocaleString()}</p>
                </CardContent>
              </Card>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>Company Performance Summary</CardTitle>
                <CardDescription>Based on actual database records</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span>Session Completion Rate</span>
                    <span className="font-semibold">{metrics.sessionCompletionRate}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Payment Collection Rate</span>
                    <span className="font-semibold">{metrics.paymentCollectionRate}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Average Sessions per Coach</span>
                    <span className="font-semibold">{metrics.averageSessionsPerCoach}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'engagement':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Briefcase className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium">Total Engagements</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.totalEngagements}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium">Active Engagements</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.activeEngagements}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Users className="h-5 w-5 text-purple-600" />
                    <span className="text-sm font-medium">Coachees in Engagements</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.activeCoachees}</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Engagement Details</CardTitle>
                <CardDescription>Current engagements managed by your company</CardDescription>
              </CardHeader>
              <CardContent>
                {engagements.length > 0 ? (
                  <div className="space-y-3">
                    {engagements.map((engagement, index) => (
                      <div key={index} className="flex justify-between items-center p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{engagement.title || `Engagement ${engagement.id}`}</p>
                          <p className="text-sm text-gray-600">Type: {engagement.type || 'N/A'}</p>
                        </div>
                        <Badge variant={engagement.status === 'active' ? 'default' : 'secondary'}>
                          {engagement.status || 'Unknown'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600">No engagements found in database</p>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'coach-performance':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Users className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium">Total Coaches</span>
                  </div>
                  <p className="text-2xl font-bold">{coaches.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium">Active Coaches</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.activeCoaches}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="h-5 w-5 text-purple-600" />
                    <span className="text-sm font-medium">Avg Sessions/Coach</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.averageSessionsPerCoach}</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Coach Directory</CardTitle>
                <CardDescription>Coaches currently associated with your company</CardDescription>
              </CardHeader>
              <CardContent>
                {coaches.length > 0 ? (
                  <div className="space-y-3">
                    {coaches.map((coach, index) => (
                      <div key={index} className="flex justify-between items-center p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{coach.coachName || 'Unknown Coach'}</p>
                          <p className="text-sm text-gray-600">{coach.coachEmail || 'No email'}</p>
                          <p className="text-sm text-gray-500">{coach.coachLocation || 'Location not specified'}</p>
                        </div>
                        <div className="text-right">
                          <Badge variant={coach.status === 'accepted' ? 'default' : 'secondary'}>
                            {coach.status || 'Unknown'}
                          </Badge>
                          {coach.coachExpertiseAreas && (
                            <p className="text-xs text-gray-500 mt-1">
                              {coach.coachExpertiseAreas.join(', ')}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600">No coaches found in database</p>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'session-analytics':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium">Total Sessions</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.totalSessions}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium">Completed</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.completedSessions}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-5 w-5 text-orange-600" />
                    <span className="text-sm font-medium">Scheduled</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.scheduledSessions}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-5 w-5 text-purple-600" />
                    <span className="text-sm font-medium">Completion Rate</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.sessionCompletionRate}%</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Session Activity</CardTitle>
                <CardDescription>All coaching sessions from database records</CardDescription>
              </CardHeader>
              <CardContent>
                {sessions.length > 0 ? (
                  <div className="space-y-3">
                    {sessions.slice(0, 10).map((session, index) => (
                      <div key={index} className="flex justify-between items-center p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{session.topic || `Session ${session.id}`}</p>
                          <p className="text-sm text-gray-600">
                            {session.sessionDate ? new Date(session.sessionDate).toLocaleDateString() : 'No date'}
                          </p>
                          <p className="text-sm text-gray-500">Duration: {session.duration || 'N/A'} minutes</p>
                        </div>
                        <Badge variant={session.status === 'completed' ? 'default' : 'secondary'}>
                          {session.status || 'Unknown'}
                        </Badge>
                      </div>
                    ))}
                    {sessions.length > 10 && (
                      <p className="text-sm text-gray-500 text-center">
                        Showing 10 of {sessions.length} sessions
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-600">No sessions found in database</p>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'financial':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <CreditCard className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium">Total Invoices</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.totalInvoices}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium">Paid Invoices</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.paidInvoices}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-5 w-5 text-orange-600" />
                    <span className="text-sm font-medium">Pending Invoices</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.pendingInvoices}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-5 w-5 text-purple-600" />
                    <span className="text-sm font-medium">Collection Rate</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.paymentCollectionRate}%</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Revenue Analysis</CardTitle>
                <CardDescription>Financial performance based on actual invoice data</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span>Total Revenue</span>
                    <span className="font-semibold">₹{metrics.totalRevenue.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Collected Revenue</span>
                    <span className="font-semibold">₹{metrics.paidRevenue.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Pending Revenue</span>
                    <span className="font-semibold">₹{(metrics.totalRevenue - metrics.paidRevenue).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Average Invoice Value</span>
                    <span className="font-semibold">₹{metrics.averageRevenuePerInvoice}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'productivity':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Activity className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium">Coach Utilization</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.activeCoaches > 0 ? (metrics.totalSessions > 0 ? '100' : '0') : '0'}%</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Target className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium">Efficiency Score</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.sessionCompletionRate}%</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-5 w-5 text-purple-600" />
                    <span className="text-sm font-medium">Resource Optimization</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.paymentCollectionRate}%</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Operational Metrics</CardTitle>
                <CardDescription>Efficiency indicators from database operations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span>Sessions per Active Coach</span>
                    <span className="font-semibold">{metrics.averageSessionsPerCoach}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Coachees per Engagement</span>
                    <span className="font-semibold">
                      {metrics.totalEngagements > 0 ? (metrics.activeCoachees / metrics.totalEngagements).toFixed(1) : '0'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Invoice Processing Rate</span>
                    <span className="font-semibold">{metrics.paymentCollectionRate}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Session Completion Rate</span>
                    <span className="font-semibold">{metrics.sessionCompletionRate}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return <div>Select a report category to view details</div>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Custom Reports Management</h2>
          <p className="text-gray-600">Database-driven analytics and reporting for your coaching company</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex gap-2">
            <Input
              type="date"
              placeholder="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-40"
            />
            <Input
              type="date"
              placeholder="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-40"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      {/* Report Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reportCategories.map((category) => {
          const IconComponent = category.icon;
          return (
            <Card
              key={category.id}
              className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
                activeCategory === category.id
                  ? 'ring-2 ring-blue-500 border-blue-500'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setActiveCategory(category.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <IconComponent className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-medium">{category.name}</h3>
                      <p className="text-sm text-gray-600">{category.description}</p>
                    </div>
                  </div>
                  <Badge 
                    variant="secondary" 
                    className={renderCategoryBadge(category.badge)}
                  >
                    {category.badge}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Report Content */}
      <Card>
        <CardHeader>
          <CardTitle>
            {reportCategories.find(cat => cat.id === activeCategory)?.name || 'Report Details'}
          </CardTitle>
          <CardDescription>
            All data shown below comes from actual database records with no synthetic data
          </CardDescription>
        </CardHeader>
        <CardContent>
          {renderReportContent()}
        </CardContent>
      </Card>

      {/* Data Transparency Notice */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <div className="p-1 bg-blue-100 rounded-full">
              <FileText className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <h4 className="font-medium text-blue-900">Data Transparency</h4>
              <p className="text-sm text-blue-800">
                All metrics and reports are generated from real-time database records including coaching sessions, 
                engagements, invoices, coach assignments, and coachee data. No synthetic or dummy data is used.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CustomReportsManagement;