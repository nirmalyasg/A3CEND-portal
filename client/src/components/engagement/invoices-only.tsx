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

export default function InvoicesOnly() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editingInvoice, setEditingInvoice] = useState<EngagementInvoice | null>(null);
  const [editInvoiceOpen, setEditInvoiceOpen] = useState(false);

  // Queries
  const { data: invoicesResponse, isLoading: invoicesLoading } = useQuery<{ success: boolean; data: EngagementInvoice[] }>({
    queryKey: ['/api/engagement/invoices/all'],
    queryFn: () => apiRequest('/api/engagement/invoices/all'),
    enabled: !!user,
  });

  const invoices = invoicesResponse?.data || [];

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
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/invoices/all'] });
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
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      {/* Invoices List */}
      {invoicesLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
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
                        onClick={() => navigate(`/invoice-details/${invoice.id}`)}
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
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/invoice-details/${invoice.id}`)}>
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
    </div>
  );
}