import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Building, 
  Users, 
  TrendingUp, 
  DollarSign, 
  Calendar,
  Mail,
  Globe,
  Activity
} from 'lucide-react';
import { format } from 'date-fns';

interface ClientReportsProps {
  dateRange: {
    start: string;
    end: string;
  };
}

export default function ClientReports({ dateRange }: ClientReportsProps) {
  // Fetch client data
  const { data: clientsResponse, isLoading: clientsLoading } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
  });

  const { data: engagementsResponse } = useQuery({
    queryKey: ['/api/engagement/engagements'],
  });

  const { data: invoicesResponse } = useQuery({
    queryKey: ['/api/engagement/invoices/all'],
  });

  const { data: sessionsResponse } = useQuery({
    queryKey: ['/api/coach/sessions'],
  });

  const clients = clientsResponse?.data || [];
  const engagements = engagementsResponse?.data || [];
  const invoices = invoicesResponse?.data || [];
  const sessions = sessionsResponse?.data || [];

  // Calculate client analytics
  const analytics = useMemo(() => {
    if (!clients.length) return null;

    const totalClients = clients.length;
    const activeClients = clients.filter(c => c.status === 'active').length;
    const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
    const avgRevenuePerClient = totalClients > 0 ? totalRevenue / totalClients : 0;

    // Industry distribution
    const industries = clients.reduce((acc, client) => {
      const industry = client.industry || 'Other';
      acc[industry] = (acc[industry] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Client size distribution (based on engagement count)
    const clientSizes = clients.map(client => {
      const clientEngagements = engagements.filter(e => e.clientCompanyId === client.id);
      return {
        id: client.id,
        name: client.name,
        engagements: clientEngagements.length,
        size: clientEngagements.length > 5 ? 'Large' : clientEngagements.length > 2 ? 'Medium' : 'Small'
      };
    });

    const sizeDistribution = clientSizes.reduce((acc, client) => {
      acc[client.size] = (acc[client.size] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalClients,
      activeClients,
      totalRevenue,
      avgRevenuePerClient,
      industries,
      sizeDistribution
    };
  }, [clients, engagements, invoices]);

  // Enhanced client data with engagement and revenue info
  const enhancedClients = useMemo(() => {
    return clients.map(client => {
      const clientEngagements = engagements.filter(e => e.clientCompanyId === client.id);
      const clientInvoices = invoices.filter(i => i.clientCompanyId === client.id);
      const clientSessions = sessions.filter(s => 
        clientEngagements.some(e => e.id === s.engagementId)
      );
      
      const totalRevenue = clientInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
      const completedSessions = clientSessions.filter(s => s.status === 'completed').length;
      const totalSessions = clientSessions.length;
      
      const activeEngagements = clientEngagements.filter(e => e.status === 'active').length;
      const completedEngagements = clientEngagements.filter(e => e.status === 'completed').length;

      return {
        ...client,
        stats: {
          totalEngagements: clientEngagements.length,
          activeEngagements,
          completedEngagements,
          totalRevenue,
          totalSessions,
          completedSessions,
          sessionCompletionRate: totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0,
          avgEngagementValue: clientEngagements.length > 0 ? totalRevenue / clientEngagements.length : 0
        },
        engagements: clientEngagements,
        latestEngagement: clientEngagements.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )[0]
      };
    });
  }, [clients, engagements, invoices, sessions]);

  if (clientsLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground">Loading client reports...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Clients</p>
                  <p className="text-2xl font-bold">{analytics.totalClients}</p>
                </div>
                <Building className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Clients</p>
                  <p className="text-2xl font-bold text-green-600">{analytics.activeClients}</p>
                </div>
                <Activity className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold">${analytics.totalRevenue.toLocaleString()}</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg per Client</p>
                  <p className="text-2xl font-bold">${analytics.avgRevenuePerClient.toLocaleString()}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="details">Client Details</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="demographics">Demographics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Industry Distribution</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Object.entries(analytics.industries).map(([industry, count]) => (
                    <div key={industry} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">{industry}</span>
                        <Badge variant="outline">{count}</Badge>
                      </div>
                      <Progress value={(count / analytics.totalClients) * 100} className="h-2" />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Client Size Distribution</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Object.entries(analytics.sizeDistribution).map(([size, count]) => (
                    <div key={size} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">{size}</span>
                        <Badge variant="outline">{count}</Badge>
                      </div>
                      <Progress value={(count / analytics.totalClients) * 100} className="h-2" />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Client Details</CardTitle>
              <CardDescription>Detailed view of all clients with engagement and revenue information</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {enhancedClients.map((client) => (
                  <Card key={client.id} className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">{client.name}</h3>
                          <Badge variant={client.status === 'active' ? 'default' : 'secondary'}>
                            {client.status}
                          </Badge>
                          {client.industry && (
                            <Badge variant="outline">{client.industry}</Badge>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          {client.email && (
                            <div className="flex items-center gap-1">
                              <Mail className="h-4 w-4" />
                              {client.email}
                            </div>
                          )}
                          {client.website && (
                            <div className="flex items-center gap-1">
                              <Globe className="h-4 w-4" />
                              {client.website}
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {format(new Date(client.createdAt), 'MMM dd, yyyy')}
                          </div>
                        </div>

                        {client.description && (
                          <p className="text-sm text-muted-foreground">{client.description}</p>
                        )}

                        <div className="flex items-center gap-4 text-sm">
                          <span>{client.stats.totalEngagements} engagements</span>
                          <span>{client.stats.totalSessions} sessions</span>
                          <span>{client.stats.sessionCompletionRate.toFixed(0)}% completion</span>
                        </div>
                      </div>
                      
                      <div className="text-right space-y-2">
                        <div className="text-lg font-bold">${client.stats.totalRevenue.toLocaleString()}</div>
                        <div className="text-sm text-muted-foreground">
                          ${client.stats.avgEngagementValue.toLocaleString()} avg
                        </div>
                        
                        {client.latestEngagement && (
                          <div className="text-xs text-muted-foreground">
                            Latest: {client.latestEngagement.title}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Revenue Clients</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {enhancedClients
                    .sort((a, b) => b.stats.totalRevenue - a.stats.totalRevenue)
                    .slice(0, 5)
                    .map((client) => (
                      <div key={client.id} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{client.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {client.stats.totalEngagements} engagements
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">${client.stats.totalRevenue.toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground">
                            ${client.stats.avgEngagementValue.toLocaleString()} avg
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Most Active Clients</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {enhancedClients
                    .sort((a, b) => b.stats.totalEngagements - a.stats.totalEngagements)
                    .slice(0, 5)
                    .map((client) => (
                      <div key={client.id} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{client.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {client.stats.completedSessions}/{client.stats.totalSessions} sessions
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{client.stats.totalEngagements}</p>
                          <p className="text-xs text-muted-foreground">
                            {client.stats.sessionCompletionRate.toFixed(0)}% completion
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="demographics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Client Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(
                    clients.reduce((acc, client) => {
                      acc[client.status] = (acc[client.status] || 0) + 1;
                      return acc;
                    }, {} as Record<string, number>)
                  ).map(([status, count]) => (
                    <div key={status} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{status}</span>
                      <Badge variant="outline">{count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Geographic Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(
                    clients.reduce((acc, client) => {
                      const location = client.location || 'Unknown';
                      acc[location] = (acc[location] || 0) + 1;
                      return acc;
                    }, {} as Record<string, number>)
                  ).map(([location, count]) => (
                    <div key={location} className="flex items-center justify-between">
                      <span className="text-sm">{location}</span>
                      <Badge variant="outline">{count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Engagement Patterns</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Single Engagement</span>
                    <Badge variant="outline">
                      {enhancedClients.filter(c => c.stats.totalEngagements === 1).length}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Multiple Engagements</span>
                    <Badge variant="outline">
                      {enhancedClients.filter(c => c.stats.totalEngagements > 1).length}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Long-term Clients</span>
                    <Badge variant="outline">
                      {enhancedClients.filter(c => c.stats.totalEngagements > 3).length}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}