import React from 'react';
import { useParams, useLocation } from "wouter";
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { apiRequest } from '@/lib/queryClient';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Loader2, 
  Building2, 
  ArrowLeft,
  Calendar,
  DollarSign,
  Activity,
  CheckCircle,
  FileText,
  Globe,
  MapPin,
  Mail,
  Phone
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface ClientCompany {
  id: number;
  name: string;
  description: string | null;
  industry: string | null;
  website: string | null;
  status: string;
  createdAt: string;
  updatedAt: string | null;
}

interface Engagement {
  id: number;
  coachId: number;
  clientCompanyId: number;
  title: string;
  description: string | null;
  type: string;
  status: string;
  startDate: string;
  endDate: string | null;
  createdAt: string;
  updatedAt: string | null;
}

interface EngagementInvoice {
  id: number;
  engagementId: number;
  invoiceNumber: string;
  description: string | null;
  amount: number;
  currency: string;
  status: string;
  issueDate: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string | null;
}

export default function ClientDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const { data: client, isLoading: clientLoading, error: clientError } = useQuery<ClientCompany>({
    queryKey: ['/api/engagement/client-companies', id],
    queryFn: async () => {
      const response = await fetch(`/api/engagement/client-companies/${id}`, {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to fetch client company');
      }
      const result = await response.json();
      return result.data || result;
    },
    enabled: !!user && !!id,
  });

  const { data: engagements, isLoading: engagementsLoading, error: engagementsError } = useQuery<Engagement[]>({
    queryKey: ['/api/engagement/client-engagements', id],
    queryFn: async () => {
      const response = await fetch(`/api/engagement/client-engagements/${id}`, {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to fetch client engagements');
      }
      const result = await response.json();
      return result.data || result || [];
    },
    enabled: !!user && !!id,
  });

  const { data: invoices, isLoading: invoicesLoading } = useQuery<EngagementInvoice[]>({
    queryKey: ['/api/engagement/invoices/all'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/engagement/invoices/all');
      return response.data || response || [];
    },
    enabled: !!user,
  });

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'paid': return 'bg-green-100 text-green-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getActiveEngagements = () => {
    return engagements?.filter(e => e.status === 'active') || [];
  };

  const getPastEngagements = () => {
    return engagements?.filter(e => e.status === 'completed' || e.status === 'cancelled') || [];
  };

  const getInvoicesByEngagement = (engagementId: number) => {
    return invoices?.filter(i => i.engagementId === engagementId) || [];
  };

  const getTotalInvoiceAmount = (engagementId: number) => {
    const engagementInvoices = getInvoicesByEngagement(engagementId);
    return engagementInvoices.reduce((sum, invoice) => sum + (invoice.amount || 0), 0);
  };

  const getAllClientInvoices = () => {
    if (!engagements || !invoices || !Array.isArray(invoices)) return [];
    const engagementIds = engagements.map(e => e.id);
    return invoices.filter(invoice => engagementIds.includes(invoice.engagementId));
  };

  if (clientLoading || engagementsLoading || invoicesLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading client details...</p>
        </div>
      </div>
    );
  }

  if (clientError || engagementsError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Error Loading Client</h2>
          <p className="text-muted-foreground mb-4">
            {clientError?.message || engagementsError?.message}
          </p>
          <Button onClick={() => setLocation('/coach-dashboard?tab=clients')}>
            Back to Clients
          </Button>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Client Not Found</h2>
          <Button onClick={() => setLocation('/coach-dashboard?tab=clients')}>
            Back to Clients
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/coach-dashboard?tab=clients')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Clients
        </Button>
        <div className="flex items-center gap-4">
          <Building2 className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">{client.name}</h1>
            <p className="text-muted-foreground">Client Company Details</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Company Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Company Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Name</label>
                  <p className="text-sm">{client.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Industry</label>
                  <p className="text-sm">{client.industry || 'Not specified'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Status</label>
                  <Badge className={getStatusColor(client.status)}>
                    {client.status}
                  </Badge>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Website</label>
                  {client.website ? (
                    <a href={client.website} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                      <Globe className="h-4 w-4" />
                      {client.website}
                    </a>
                  ) : (
                    <p className="text-sm text-muted-foreground">Not provided</p>
                  )}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Description</label>
                <p className="text-sm">{client.description || 'No description available'}</p>
              </div>
            </CardContent>
          </Card>

          {/* Active Engagements */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Active Engagements ({getActiveEngagements().length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {getActiveEngagements().length === 0 ? (
                <p className="text-sm text-muted-foreground">No active engagements</p>
              ) : (
                <div className="space-y-4">
                  {getActiveEngagements().map((engagement) => (
                    <div key={engagement.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-medium">{engagement.title}</h4>
                          <p className="text-sm text-muted-foreground">{engagement.description}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(engagement.status)}>
                            {engagement.status}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setLocation(`/engagement-details/${engagement.id}`)}
                          >
                            View Details
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          Started: {engagement.startDate ? format(parseISO(engagement.startDate), 'MMM dd, yyyy') : 'Not specified'}
                        </span>
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4" />
                          Revenue: ${getTotalInvoiceAmount(engagement.id).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Past Engagements */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Past Engagements ({getPastEngagements().length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {getPastEngagements().length === 0 ? (
                <p className="text-sm text-muted-foreground">No past engagements</p>
              ) : (
                <div className="space-y-4">
                  {getPastEngagements().map((engagement) => (
                    <div key={engagement.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-medium">{engagement.title}</h4>
                          <p className="text-sm text-muted-foreground">{engagement.description}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(engagement.status)}>
                            {engagement.status}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setLocation(`/engagement-details/${engagement.id}`)}
                          >
                            View Details
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {engagement.startDate ? format(parseISO(engagement.startDate), 'MMM dd, yyyy') : 'Not specified'} - 
                          {engagement.endDate ? format(parseISO(engagement.endDate), 'MMM dd, yyyy') : 'Ongoing'}
                        </span>
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4" />
                          Total: ${getTotalInvoiceAmount(engagement.id).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Engagements</span>
                <span className="font-medium">{engagements?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Active Engagements</span>
                <span className="font-medium">{getActiveEngagements().length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Revenue</span>
                <span className="font-medium">
                  ${getAllClientInvoices().reduce((sum, invoice) => sum + invoice.amount, 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Invoices</span>
                <span className="font-medium">{getAllClientInvoices().length}</span>
              </div>
            </CardContent>
          </Card>

          {/* Recent Invoices */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Recent Invoices
              </CardTitle>
            </CardHeader>
            <CardContent>
              {getAllClientInvoices().length === 0 ? (
                <p className="text-sm text-muted-foreground">No invoices found</p>
              ) : (
                <div className="space-y-3">
                  {getAllClientInvoices().slice(0, 5).map((invoice) => (
                    <div key={invoice.id} className="border rounded-lg p-3">
                      <div className="flex justify-between items-start mb-1">
                        <div>
                          <button
                            onClick={() => {
                              const invoiceRoute = user?.userType === 'coaching_company' 
                                ? `/coaching-company/dashboard/invoice-details/${invoice.id}`
                                : `/coach-dashboard/invoice-details/${invoice.id}`;
                              setLocation(invoiceRoute);
                            }}
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            {invoice.invoiceNumber}
                          </button>
                          <p className="text-xs text-muted-foreground">{invoice.description}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(invoice.status)}>
                            {invoice.status}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const invoiceRoute = user?.userType === 'coaching_company' 
                                ? `/coaching-company/dashboard/invoice-details/${invoice.id}`
                                : `/coach-dashboard/invoice-details/${invoice.id}`;
                              setLocation(invoiceRoute);
                            }}
                            className="h-6 w-6 p-0"
                          >
                            <FileText className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {invoice.amount.toFixed(2)} {invoice.currency}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Due: {invoice.dueDate ? format(parseISO(invoice.dueDate), 'MMM dd') : 'Not specified'}
                        </span>
                      </div>
                    </div>
                  ))}
                  {getAllClientInvoices().length > 5 && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-full"
                      onClick={() => setLocation('/coach-dashboard?tab=invoices')}
                    >
                      View All Invoices
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}