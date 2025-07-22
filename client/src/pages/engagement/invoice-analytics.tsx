import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  DollarSign, 
  Search,
  Filter,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Receipt,
  TrendingUp,
  Calendar,
  Eye,
  Download,
  Mail,
  Building2,
  Users,
  PieChart,
  BarChart3
} from "lucide-react";
import { format, parseISO, isAfter, subDays, subMonths } from "date-fns";

interface Invoice {
  id: number;
  invoiceNumber: string;
  engagementId: number;
  engagementTitle: string;
  description: string;
  amount: number;
  totalAmount: number;
  currency: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  recipientName: string;
  recipientEmail: string;
  recipientType: 'company_contact' | 'individual_client';
  clientCompanyId?: number;
  clientCompanyName?: string;
  createdAt: string;
  updatedAt: string;
}

interface InvoiceAnalytics {
  totalInvoices: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  overdueAmount: number;
  invoicesByStatus: Record<string, number>;
  invoicesByClient: Array<{
    clientName: string;
    totalInvoices: number;
    totalAmount: number;
    paidAmount: number;
    pendingAmount: number;
  }>;
  invoicesByEngagement: Array<{
    engagementTitle: string;
    totalInvoices: number;
    totalAmount: number;
    paidAmount: number;
    pendingAmount: number;
  }>;
  monthlyInvoiceData: Array<{
    month: string;
    totalInvoices: number;
    totalAmount: number;
    paidAmount: number;
  }>;
  recentInvoices: Invoice[];
}

export default function InvoiceAnalytics() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [clientFilter, setClientFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("all");
  const [selectedView, setSelectedView] = useState<string>("overview");

  // Queries
  const { data: invoices = [], isLoading: invoicesLoading } = useQuery<Invoice[]>({
    queryKey: ['/api/engagement/invoices/all'],
    queryFn: async () => {
      const response = await fetch('/api/engagement/invoices/all', {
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

  const { data: engagements = [] } = useQuery({
    queryKey: ['/api/engagement/engagements'],
    queryFn: async () => {
      const response = await fetch('/api/engagement/engagements', {
        credentials: 'include'
      });
      const result = await response.json();
      return result.data || [];
    },
  });

  // Calculate comprehensive analytics
  const analytics = useMemo(() => {
    if (!invoices.length) return null;

    const now = new Date();
    const filteredInvoices = invoices.filter((invoice: Invoice) => {
      const issueDate = parseISO(invoice.issueDate);
      
      // Date range filter
      if (dateRange === "last30days" && !isAfter(issueDate, subDays(now, 30))) return false;
      if (dateRange === "last90days" && !isAfter(issueDate, subDays(now, 90))) return false;
      if (dateRange === "last6months" && !isAfter(issueDate, subMonths(now, 6))) return false;
      if (dateRange === "last12months" && !isAfter(issueDate, subMonths(now, 12))) return false;
      
      // Search filter
      if (searchTerm && !invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) &&
          !invoice.engagementTitle.toLowerCase().includes(searchTerm.toLowerCase()) &&
          !invoice.recipientName.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      
      // Status filter
      if (statusFilter !== "all" && invoice.status !== statusFilter) return false;
      
      // Client filter
      if (clientFilter !== "all" && invoice.recipientName !== clientFilter) return false;
      
      return true;
    });

    const totalAmount = filteredInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount), 0);
    const paidAmount = filteredInvoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + (inv.totalAmount || inv.amount), 0);
    const pendingAmount = filteredInvoices.filter(inv => inv.status === 'sent').reduce((sum, inv) => sum + (inv.totalAmount || inv.amount), 0);
    const overdueAmount = filteredInvoices.filter(inv => inv.status === 'overdue').reduce((sum, inv) => sum + (inv.totalAmount || inv.amount), 0);

    // Group by status
    const invoicesByStatus = filteredInvoices.reduce((acc, inv) => {
      acc[inv.status] = (acc[inv.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Group by client
    const invoicesByClient = filteredInvoices.reduce((acc, inv) => {
      const clientName = inv.recipientName;
      if (!acc[clientName]) {
        acc[clientName] = { clientName, totalInvoices: 0, totalAmount: 0, paidAmount: 0, pendingAmount: 0 };
      }
      acc[clientName].totalInvoices++;
      acc[clientName].totalAmount += (inv.totalAmount || inv.amount);
      if (inv.status === 'paid') {
        acc[clientName].paidAmount += (inv.totalAmount || inv.amount);
      } else if (inv.status === 'sent') {
        acc[clientName].pendingAmount += (inv.totalAmount || inv.amount);
      }
      return acc;
    }, {} as Record<string, any>);

    // Group by engagement
    const invoicesByEngagement = filteredInvoices.reduce((acc, inv) => {
      const engagementTitle = inv.engagementTitle;
      if (!acc[engagementTitle]) {
        acc[engagementTitle] = { engagementTitle, totalInvoices: 0, totalAmount: 0, paidAmount: 0, pendingAmount: 0 };
      }
      acc[engagementTitle].totalInvoices++;
      acc[engagementTitle].totalAmount += (inv.totalAmount || inv.amount);
      if (inv.status === 'paid') {
        acc[engagementTitle].paidAmount += (inv.totalAmount || inv.amount);
      } else if (inv.status === 'sent') {
        acc[engagementTitle].pendingAmount += (inv.totalAmount || inv.amount);
      }
      return acc;
    }, {} as Record<string, any>);

    return {
      totalInvoices: filteredInvoices.length,
      totalAmount,
      paidAmount,
      pendingAmount,
      overdueAmount,
      invoicesByStatus,
      invoicesByClient: Object.values(invoicesByClient).sort((a: any, b: any) => b.totalAmount - a.totalAmount),
      invoicesByEngagement: Object.values(invoicesByEngagement).sort((a: any, b: any) => b.totalAmount - a.totalAmount),
      recentInvoices: filteredInvoices.slice(0, 10),
      filteredInvoices
    };
  }, [invoices, searchTerm, statusFilter, clientFilter, dateRange]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount / 100);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return <CheckCircle className="h-4 w-4" />;
      case 'sent': return <Mail className="h-4 w-4" />;
      case 'overdue': return <AlertCircle className="h-4 w-4" />;
      case 'draft': return <FileText className="h-4 w-4" />;
      case 'cancelled': return <AlertCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const uniqueClients = [...new Set(invoices.map(inv => inv.recipientName).filter(name => name && name.trim() !== ''))];

  if (invoicesLoading) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="text-center py-12">Loading invoice analytics...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Invoice Analytics</h1>
            <p className="text-muted-foreground">
              Comprehensive view of your invoice performance and financial analytics
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => window.location.href = '/coach-dashboard?tab=engagements'}>
              <FileText className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
          </div>
        </div>

        {/* Overview Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Invoices</p>
                    <p className="text-2xl font-bold">{analytics.totalInvoices}</p>
                  </div>
                  <Receipt className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Amount</p>
                    <p className="text-2xl font-bold">{formatCurrency(analytics.totalAmount)}</p>
                  </div>
                  <DollarSign className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Paid Amount</p>
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(analytics.paidAmount)}</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Pending</p>
                    <p className="text-2xl font-bold text-blue-600">{formatCurrency(analytics.pendingAmount)}</p>
                  </div>
                  <Clock className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Overdue</p>
                    <p className="text-2xl font-bold text-red-600">{formatCurrency(analytics.overdueAmount)}</p>
                  </div>
                  <AlertCircle className="h-8 w-8 text-red-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* View Selector */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={selectedView === "overview" ? "default" : "outline"}
            onClick={() => setSelectedView("overview")}
          >
            <BarChart3 className="h-4 w-4 mr-2" />
            Overview
          </Button>
          <Button
            variant={selectedView === "by-client" ? "default" : "outline"}
            onClick={() => setSelectedView("by-client")}
          >
            <Users className="h-4 w-4 mr-2" />
            By Client
          </Button>
          <Button
            variant={selectedView === "by-engagement" ? "default" : "outline"}
            onClick={() => setSelectedView("by-engagement")}
          >
            <Building2 className="h-4 w-4 mr-2" />
            By Engagement
          </Button>
          <Button
            variant={selectedView === "all-invoices" ? "default" : "outline"}
            onClick={() => setSelectedView("all-invoices")}
          >
            <FileText className="h-4 w-4 mr-2" />
            All Invoices
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search invoices..."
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
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={clientFilter} onValueChange={setClientFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by client" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Clients</SelectItem>
              {uniqueClients.map(client => (
                <SelectItem key={client} value={client || 'unknown'}>{client || 'Unknown Client'}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="last30days">Last 30 Days</SelectItem>
              <SelectItem value="last90days">Last 90 Days</SelectItem>
              <SelectItem value="last6months">Last 6 Months</SelectItem>
              <SelectItem value="last12months">Last 12 Months</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Content based on selected view */}
      {analytics && (
        <>
          {selectedView === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="h-5 w-5" />
                    Invoice Status Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(analytics.invoicesByStatus).map(([status, count]) => (
                      <div key={status} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(status)}
                          <Badge variant="secondary" className={getStatusColor(status)}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </Badge>
                        </div>
                        <div className="text-sm font-medium">{count} invoices</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Recent Invoices
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analytics.recentInvoices.slice(0, 5).map((invoice: Invoice) => (
                      <div key={invoice.id} className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{invoice.invoiceNumber}</div>
                          <div className="text-sm text-muted-foreground">{invoice.recipientName}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{formatCurrency(invoice.totalAmount || invoice.amount)}</div>
                          <Badge variant="secondary" className={getStatusColor(invoice.status)} size="sm">
                            {invoice.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {selectedView === "by-client" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Invoices by Client
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Client Name</TableHead>
                        <TableHead>Total Invoices</TableHead>
                        <TableHead>Total Amount</TableHead>
                        <TableHead>Paid Amount</TableHead>
                        <TableHead>Pending Amount</TableHead>
                        <TableHead>Payment Rate</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.invoicesByClient.map((client: any) => (
                        <TableRow key={client.clientName}>
                          <TableCell className="font-medium">{client.clientName}</TableCell>
                          <TableCell>{client.totalInvoices}</TableCell>
                          <TableCell>{formatCurrency(client.totalAmount)}</TableCell>
                          <TableCell className="text-green-600">{formatCurrency(client.paidAmount)}</TableCell>
                          <TableCell className="text-blue-600">{formatCurrency(client.pendingAmount)}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {client.totalAmount > 0 ? Math.round((client.paidAmount / client.totalAmount) * 100) : 0}%
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {selectedView === "by-engagement" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Invoices by Engagement
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Engagement Title</TableHead>
                        <TableHead>Total Invoices</TableHead>
                        <TableHead>Total Amount</TableHead>
                        <TableHead>Paid Amount</TableHead>
                        <TableHead>Pending Amount</TableHead>
                        <TableHead>Completion Rate</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.invoicesByEngagement.map((engagement: any) => (
                        <TableRow key={engagement.engagementTitle}>
                          <TableCell className="font-medium">{engagement.engagementTitle}</TableCell>
                          <TableCell>{engagement.totalInvoices}</TableCell>
                          <TableCell>{formatCurrency(engagement.totalAmount)}</TableCell>
                          <TableCell className="text-green-600">{formatCurrency(engagement.paidAmount)}</TableCell>
                          <TableCell className="text-blue-600">{formatCurrency(engagement.pendingAmount)}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {engagement.totalAmount > 0 ? Math.round((engagement.paidAmount / engagement.totalAmount) * 100) : 0}%
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {selectedView === "all-invoices" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  All Invoices
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice #</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Engagement</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Issue Date</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.filteredInvoices.map((invoice: Invoice) => (
                        <TableRow key={invoice.id}>
                          <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                          <TableCell>{invoice.recipientName}</TableCell>
                          <TableCell>{invoice.engagementTitle}</TableCell>
                          <TableCell>{formatCurrency(invoice.totalAmount || invoice.amount)}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className={getStatusColor(invoice.status)}>
                              {getStatusIcon(invoice.status)}
                              {invoice.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{format(parseISO(invoice.issueDate), 'MMM d, yyyy')}</TableCell>
                          <TableCell>{format(parseISO(invoice.dueDate), 'MMM d, yyyy')}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const invoiceRoute = user?.userType === 'coaching_company' 
                                    ? `/coaching-company/dashboard/invoice-details/${invoice.id}`
                                    : `/coach-dashboard/invoice-details/${invoice.id}`;
                                  window.location.href = invoiceRoute;
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.open(`/api/engagement/invoices/${invoice.id}/pdf`, '_blank')}
                              >
                                <Download className="h-4 w-4" />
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
        </>
      )}

      {(!analytics || analytics.totalInvoices === 0) && (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No invoices found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm || statusFilter !== "all" || clientFilter !== "all" || dateRange !== "all"
              ? "Try adjusting your search or filter criteria"
              : "Get started by creating your first invoice"
            }
          </p>
          <Button 
            onClick={() => window.location.href = '/coach-dashboard?tab=engagements'}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <FileText className="h-4 w-4 mr-2" />
            Create Your First Invoice
          </Button>
        </div>
      )}
    </div>
  );
}