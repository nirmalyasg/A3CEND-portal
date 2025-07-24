import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  CreditCard, 
  FileText, 
  Calendar,
  AlertCircle,
  CheckCircle,
  Building,
  Clock
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachMonthOfInterval } from 'date-fns';

interface FinancialReportsProps {
  dateRange: {
    start: string;
    end: string;
  };
}

export default function FinancialReports({ dateRange }: FinancialReportsProps) {
  // Fetch financial data
  const { data: invoicesResponse, isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/engagement/invoices/all', dateRange],
  });

  const { data: engagementsResponse } = useQuery({
    queryKey: ['/api/engagement/engagements'],
  });

  const { data: clientsResponse } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
  });

  const { data: transactionsResponse } = useQuery({
    queryKey: ['/api/payment-gateway/transactions', dateRange],
  });

  const invoices = invoicesResponse?.data || [];
  const engagements = engagementsResponse?.data || [];
  const clients = clientsResponse?.data || [];
  const transactions = transactionsResponse?.data || [];

  // Calculate financial analytics
  const analytics = useMemo(() => {
    if (!invoices.length) return null;

    const totalInvoices = invoices.length;
    const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
    const paidInvoices = invoices.filter(inv => inv.paymentStatus === 'paid');
    const pendingInvoices = invoices.filter(inv => inv.paymentStatus === 'pending');
    const overdueInvoices = invoices.filter(inv => inv.paymentStatus === 'overdue');
    
    const paidRevenue = paidInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
    const pendingRevenue = pendingInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
    const overdueRevenue = overdueInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);

    // Payment method analysis
    const paymentMethods = transactions.reduce((acc, transaction) => {
      const method = transaction.paymentMethod || 'unknown';
      acc[method] = (acc[method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Monthly revenue trend
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);
    const monthlyData = [];
    
    let currentMonth = startOfMonth(startDate);
    while (currentMonth <= endDate) {
      const monthEnd = endOfMonth(currentMonth);
      const monthInvoices = invoices.filter(invoice => {
        const invoiceDate = new Date(invoice.createdAt);
        return invoiceDate >= currentMonth && invoiceDate <= monthEnd;
      });
      
      const monthRevenue = monthInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
      const monthPaid = monthInvoices.filter(inv => inv.paymentStatus === 'paid').reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
      
      monthlyData.push({
        month: format(currentMonth, 'MMM yyyy'),
        revenue: monthRevenue,
        paid: monthPaid,
        invoices: monthInvoices.length
      });
      
      currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
    }

    // Average invoice value
    const avgInvoiceValue = totalInvoices > 0 ? totalRevenue / totalInvoices : 0;
    
    // Collection rate
    const collectionRate = totalRevenue > 0 ? (paidRevenue / totalRevenue) * 100 : 0;

    return {
      totalInvoices,
      totalRevenue,
      paidRevenue,
      pendingRevenue,
      overdueRevenue,
      paidInvoices: paidInvoices.length,
      pendingInvoices: pendingInvoices.length,
      overdueInvoices: overdueInvoices.length,
      avgInvoiceValue,
      collectionRate,
      paymentMethods,
      monthlyData
    };
  }, [invoices, transactions, dateRange]);

  // Enhanced invoice data with client and engagement info
  const enhancedInvoices = useMemo(() => {
    return invoices.map(invoice => {
      const client = clients.find(c => c.id === invoice.clientCompanyId);
      const engagement = engagements.find(e => e.id === invoice.engagementId);
      
      return {
        ...invoice,
        client,
        engagement
      };
    });
  }, [invoices, clients, engagements]);

  if (invoicesLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground">Loading financial reports...</div>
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
                  <p className="text-sm text-muted-foreground">Paid Revenue</p>
                  <p className="text-2xl font-bold text-green-600">${analytics.paidRevenue.toLocaleString()}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Collection Rate</p>
                  <p className="text-2xl font-bold">{analytics.collectionRate.toFixed(1)}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Invoice</p>
                  <p className="text-2xl font-bold">${analytics.avgInvoiceValue.toLocaleString()}</p>
                </div>
                <FileText className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="invoices">Invoice Details</TabsTrigger>
          <TabsTrigger value="payments">Payment Analysis</TabsTrigger>
          <TabsTrigger value="trends">Revenue Trends</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Payment Status Distribution</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Paid</span>
                      <Badge variant="default">${analytics.paidRevenue.toLocaleString()}</Badge>
                    </div>
                    <Progress value={(analytics.paidRevenue / analytics.totalRevenue) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Pending</span>
                      <Badge variant="secondary">${analytics.pendingRevenue.toLocaleString()}</Badge>
                    </div>
                    <Progress value={(analytics.pendingRevenue / analytics.totalRevenue) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Overdue</span>
                      <Badge variant="destructive">${analytics.overdueRevenue.toLocaleString()}</Badge>
                    </div>
                    <Progress value={(analytics.overdueRevenue / analytics.totalRevenue) * 100} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Invoice Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Invoices</p>
                      <p className="text-xl font-bold">{analytics.totalInvoices}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Paid</p>
                      <p className="text-xl font-bold text-green-600">{analytics.paidInvoices}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Pending</p>
                      <p className="text-xl font-bold text-yellow-600">{analytics.pendingInvoices}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Overdue</p>
                      <p className="text-xl font-bold text-red-600">{analytics.overdueInvoices}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="invoices" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Invoice Details</CardTitle>
              <CardDescription>Detailed view of all invoices with payment status and client information</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {enhancedInvoices.map((invoice) => (
                  <Card key={invoice.id} className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">Invoice #{invoice.invoiceNumber || invoice.id}</h3>
                          <Badge variant={
                            invoice.paymentStatus === 'paid' ? 'default' :
                            invoice.paymentStatus === 'pending' ? 'secondary' :
                            invoice.paymentStatus === 'overdue' ? 'destructive' : 'outline'
                          }>
                            {invoice.paymentStatus}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Building className="h-4 w-4" />
                            {invoice.client?.name || 'Unknown Client'}
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {format(new Date(invoice.createdAt), 'MMM dd, yyyy')}
                          </div>
                          {invoice.dueDate && (
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              Due: {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}
                            </div>
                          )}
                        </div>

                        {invoice.engagement && (
                          <p className="text-sm text-muted-foreground">
                            Engagement: {invoice.engagement.title}
                          </p>
                        )}
                      </div>
                      
                      <div className="text-right space-y-2">
                        <div className="text-lg font-bold">${(invoice.totalAmount || invoice.amount || 0).toLocaleString()}</div>
                        
                        {invoice.paymentStatus === 'paid' && invoice.paidAt && (
                          <div className="flex items-center gap-1 text-green-600 text-sm">
                            <CheckCircle className="h-4 w-4" />
                            Paid {format(new Date(invoice.paidAt), 'MMM dd')}
                          </div>
                        )}
                        
                        {invoice.paymentStatus === 'overdue' && (
                          <div className="flex items-center gap-1 text-red-600 text-sm">
                            <AlertCircle className="h-4 w-4" />
                            Overdue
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

        <TabsContent value="payments" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Payment Methods</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analytics && Object.entries(analytics.paymentMethods).map(([method, count]) => (
                    <div key={method} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{method.replace('_', ' ')}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{count}</Badge>
                        <span className="text-xs text-muted-foreground">
                          ({((count / transactions.length) * 100).toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Collection Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analytics && (
                    <>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Collection Rate</span>
                          <span className="font-bold">{analytics.collectionRate.toFixed(1)}%</span>
                        </div>
                        <Progress value={analytics.collectionRate} className="h-2" />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 pt-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Outstanding</p>
                          <p className="text-lg font-bold text-yellow-600">
                            ${(analytics.pendingRevenue + analytics.overdueRevenue).toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Collected</p>
                          <p className="text-lg font-bold text-green-600">
                            ${analytics.paidRevenue.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Revenue Trends</CardTitle>
              <CardDescription>Revenue and payment trends over time</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics && (
                <div className="space-y-4">
                  {analytics.monthlyData.map((month, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{month.month}</span>
                        <div className="text-right">
                          <span className="text-sm font-bold">${month.revenue.toLocaleString()}</span>
                          <div className="text-xs text-muted-foreground">
                            ${month.paid.toLocaleString()} paid ({month.invoices} invoices)
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Progress value={month.revenue > 0 ? (month.paid / month.revenue) * 100 : 0} className="h-2" />
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{month.invoices} invoices</span>
                          <span>{month.revenue > 0 ? ((month.paid / month.revenue) * 100).toFixed(0) : 0}% collected</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}