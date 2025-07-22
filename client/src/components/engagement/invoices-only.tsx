import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Loader2, 
  Building2, 
  Briefcase, 
  FileText, 
  Plus, 
  Edit,
  DollarSign,
  Calendar,
  Eye
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';
import EnhancedInvoiceManagement from '@/components/engagement/enhanced-invoice-management';

// Types
interface EngagementInvoice {
  id: number;
  invoiceNumber: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  issueDate: string;
  dueDate: string;
  engagementId: number;
}

interface Engagement {
  id: number;
  title: string;
  description: string;
  clientCompanyId: number;
  type: string;
  status: string;
  startDate: string;
  endDate: string;
}

interface ClientCompany {
  id: number;
  name: string;
  email: string;
  type: 'company' | 'individual';
}

export default function InvoicesOnly() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editingInvoice, setEditingInvoice] = useState<EngagementInvoice | null>(null);
  const [editInvoiceOpen, setEditInvoiceOpen] = useState(false);
  const [showCreateInvoiceDialog, setShowCreateInvoiceDialog] = useState(false);
  const [selectedEngagement, setSelectedEngagement] = useState<Engagement | null>(null);

  // Get coaching company profile first
  const { data: coachingCompanyResponse } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
    queryFn: () => apiRequest('GET', '/api/coaching-companies/profile/me'),
    enabled: !!user && user.userType === 'coaching_company',
  });

  const coachingCompany = coachingCompanyResponse?.data;



  // Queries - use general engagement endpoints that filter automatically based on user
  const { data: invoicesResponse, isLoading: invoicesLoading } = useQuery<{ success: boolean; data: EngagementInvoice[] }>({
    queryKey: ['/api/engagement/all-invoices', coachingCompany?.id],
    queryFn: () => {
      // Use the correct endpoint for fetching all invoices
      return apiRequest('GET', '/api/engagement/all-invoices');
    },
    enabled: !!user && !!coachingCompany?.id,
  });

  const { data: engagementsResponse, isLoading: engagementsLoading } = useQuery<{ success: boolean; data: Engagement[] }>({
    queryKey: ['/api/engagement/engagements', coachingCompany?.id],
    queryFn: () => {
      // Use the general engagement endpoint that should filter for coaching company automatically
      return apiRequest('GET', '/api/engagement/engagements');
    },
    enabled: !!user && !!coachingCompany?.id,
  });

  const { data: companiesResponse, isLoading: companiesLoading } = useQuery<{ success: boolean; data: ClientCompany[] }>({
    queryKey: ['/api/engagement/client-companies', coachingCompany?.id],
    queryFn: () => {
      // Use the general client companies endpoint that should filter automatically
      return apiRequest('GET', '/api/engagement/client-companies');
    },
    enabled: !!user && !!coachingCompany?.id,
  });

  const invoices = invoicesResponse?.data || [];
  const engagements = engagementsResponse?.data || [];
  const companies = companiesResponse?.data || [];

  console.log('🧾 InvoicesOnly - User:', user?.username, user?.userType, user?.id);
  console.log('🧾 InvoicesOnly - Invoices Response:', invoicesResponse);
  console.log('🧾 InvoicesOnly - All Invoices Count:', invoices.length);
  console.log('🧾 InvoicesOnly - Coaching Company:', coachingCompany);







  const getCompanyName = (companyId: number) => {
    const company = companies?.find(c => c.id === companyId);
    return company?.name || "Unknown Company";
  };

  const getCompanyEmail = (companyId: number) => {
    const company = companies?.find(c => c.id === companyId);
    return company?.email || "contact@company.com";
  };

  const getCompanyType = (companyId: number) => {
    const company = companies?.find(c => c.id === companyId);
    return company?.type || "company";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleEditInvoice = (invoice: EngagementInvoice) => {
    setEditingInvoice(invoice);
    setEditInvoiceOpen(true);
  };

  const editInvoiceMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<EngagementInvoice> }) => {
      return apiRequest(`/api/engagement/invoices/${data.id}`, {
        method: 'PUT',
        body: data.updates,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/all-invoices'] });
      setEditInvoiceOpen(false);
      setEditingInvoice(null);
      toast({ title: 'Invoice updated successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error updating invoice', description: error.message, variant: 'destructive' });
    },
  });

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex justify-between items-center">
        <div className="flex gap-4">
          <Button onClick={() => navigate('/coach-dashboard?tab=engagements')}>
            <Briefcase className="h-4 w-4 mr-2" />
            Manage Engagements
          </Button>
          <Button onClick={() => navigate('/coach-dashboard?tab=clients')}>
            <Building2 className="h-4 w-4 mr-2" />
            Manage Clients
          </Button>
        </div>
        <Button onClick={() => setShowCreateInvoiceDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      {/* Invoices List */}
      {invoicesLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : invoices.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Invoices Yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first invoice by selecting an engagement above.
            </p>
            <Button onClick={() => setShowCreateInvoiceDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create First Invoice
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {invoices?.map((invoice) => (
            <Card key={invoice.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      <button
                        onClick={() => {
                          console.log('🧾 Navigating to invoice ID:', invoice.id, 'Invoice:', invoice);
                          const invoiceRoute = user?.userType === 'coaching_company' 
                            ? `/coaching-company/dashboard/invoice-details/${invoice.id}`
                            : `/coach-dashboard/invoice-details/${invoice.id}`;
                          navigate(invoiceRoute);
                        }}
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        {invoice.invoiceNumber}
                      </button>
                    </CardTitle>
                    <CardDescription>
                      {invoice.description}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(invoice.status)}>
                      {invoice.status}
                    </Badge>
                    <Button variant="ghost" size="sm" onClick={() => {
                      console.log('🧾 View button - Navigating to invoice ID:', invoice.id);
                      const invoiceRoute = user?.userType === 'coaching_company' 
                        ? `/coaching-company/dashboard/invoice-details/${invoice.id}`
                        : `/coach-dashboard/invoice-details/${invoice.id}`;
                      navigate(invoiceRoute);
                    }}>
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleEditInvoice(invoice)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-4 w-4" />
                      {invoice.amount.toFixed(2)} {invoice.currency}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Due: {format(parseISO(invoice.dueDate), 'MMM dd, yyyy')}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Invoice Dialog */}
      <Dialog open={showCreateInvoiceDialog} onOpenChange={(open) => {
        setShowCreateInvoiceDialog(open);
        if (!open) {
          setSelectedEngagement(null);
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Invoice</DialogTitle>
            <DialogDescription>
              {selectedEngagement ? 
                `Create invoice for: ${selectedEngagement.title}` : 
                "Select an engagement to create an invoice for"
              }
            </DialogDescription>
          </DialogHeader>
          
          {!selectedEngagement ? (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Select an Engagement</h3>
              {engagementsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : engagements.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No engagements found.</p>
                  <p className="text-sm mt-2">Create an engagement first to generate invoices.</p>
                </div>
              ) : (
                <div className="grid gap-3 max-h-96 overflow-y-auto">
                  {engagements.map((engagement) => (
                    <Card 
                      key={engagement.id} 
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => setSelectedEngagement(engagement)}
                    >
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">{engagement.title}</CardTitle>
                        <CardDescription className="text-sm">
                          {getCompanyName(engagement.clientCompanyId)} • {engagement.type}
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setSelectedEngagement(null)}
                >
                  ← Back to Engagements
                </Button>
              </div>
              
              <EnhancedInvoiceManagement
                engagementId={selectedEngagement.id}
                engagementTitle={selectedEngagement.title}
                engagementType={selectedEngagement.type}
                clientName={getCompanyName(selectedEngagement.clientCompanyId)}
                clientEmail={getCompanyEmail(selectedEngagement.clientCompanyId)}
                clientType={getCompanyType(selectedEngagement.clientCompanyId)}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}