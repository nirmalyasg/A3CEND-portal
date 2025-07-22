import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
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
  ArrowLeft,
  Download,
  Send,
  Edit,
  Calendar,
  DollarSign,
  FileText,
  Building,
  User,
  MapPin,
  Phone,
  Mail,
  Globe,
  CreditCard,
  Calculator,
  Receipt
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface EnhancedInvoice {
  id: number;
  invoiceNumber: string;
  description: string | null;
  amount: number; // in cents from database
  currency: string;
  status: string | null;
  issueDate: string;
  dueDate: string;
  paidDate?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  
  // Client Information
  recipientEmail: string;
  recipientName: string;
  recipientType: 'company_contact' | 'individual_client';
  
  // Business Details
  businessName: string;
  businessAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  } | null;
  businessPhone?: string | null;
  businessEmail?: string | null;
  businessWebsite?: string | null;
  
  // Service Provider Details
  providerName: string;
  providerAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  } | null;
  providerPhone?: string | null;
  providerEmail?: string | null;
  providerWebsite?: string | null;
  
  // Financial Details - amounts are in cents from database
  subtotalAmount: number;
  taxRate?: number | null;
  taxAmount?: number | null;
  totalAmount: number;
  
  // Payment Details
  paymentAccountName?: string | null;
  paymentAccountNumber?: string | null;
  paymentBankName?: string | null;
  paymentBankCode?: string | null;
  paymentInstructions?: string | null;
  
  // Tax Information
  gstNumber?: string | null;
  taxNumber?: string | null;
  
  // Additional Details
  termsAndConditions?: string | null;
  notes?: string | null;
  
  // Line Items
  lineItems?: Array<{
    description: string;
    quantity: number;
    rate: number;
    amount: number;
    taxable: boolean;
  }> | null;
  
  // Engagement Details
  engagementTitle?: string | null;
  engagementType?: string | null;
  serviceDescription?: string | null;
  
  createdAt: string;
  updatedAt: string;
}

export default function InvoiceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  console.log('🧾 InvoiceDetailsPage - URL param ID:', id);
  console.log('🧾 InvoiceDetailsPage - User:', user?.username, user?.userType, user?.id);

  // Helper function to safely format dates
  const formatDate = (dateString: string | null | undefined, formatString: string = 'MMM dd, yyyy') => {
    if (!dateString) return 'Not specified';
    try {
      return format(parseISO(dateString), formatString);
    } catch {
      return 'Invalid date';
    }
  };

  // Helper function to convert cents to dollars and format currency
  const formatCurrency = (amountInCents: number | null | undefined, currency: string = 'USD') => {
    if (!amountInCents && amountInCents !== 0) return '$0.00';
    const amount = amountInCents / 100;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const { data: invoice, isLoading, error } = useQuery<EnhancedInvoice>({
    queryKey: ['/api/engagement/invoices', id],
    queryFn: async () => {
      console.log('🧾 Fetching invoice details for ID:', id);
      console.log('🧾 User details:', user?.username, user?.userType, user?.id);
      try {
        const response = await apiRequest(`/api/engagement/invoices/${id}`);
        console.log('🧾 Invoice API response:', response);
        if (!response.success) {
          throw new Error(response.error || 'Failed to fetch invoice');
        }
        return response.data; // Extract the data field from the API response
      } catch (error) {
        console.error('🧾 Error fetching invoice:', error);
        throw error;
      }
    },
    enabled: !!id,
  });

  // Debug logging
  if (invoice) {
    console.log('Invoice loaded successfully:', invoice.invoiceNumber);
  }

  const handleDownloadPDF = async () => {
    try {
      const response = await fetch(`/api/engagement/invoices/${id}/pdf`);
      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${invoice?.invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "PDF Downloaded",
        description: "Invoice PDF has been downloaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Download Error",
        description: "Failed to download invoice PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSendEmail = async () => {
    try {
      const response = await apiRequest(`/api/engagement/invoices/${id}/send-email`, {
        method: 'POST',
      });
      
      if (response.success) {
        toast({
          title: "Email Sent",
          description: "Invoice has been sent successfully.",
        });
      } else {
        throw new Error(response.error || 'Failed to send email');
      }
    } catch (error) {
      toast({
        title: "Send Error",
        description: "Failed to send invoice email. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string | null | undefined) => {
    if (!status) return 'bg-gray-100 text-gray-800';
    
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'paid': return 'bg-green-100 text-green-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatAddress = (address: any) => {
    if (!address) return '';
    return [
      address.street,
      `${address.city}, ${address.state} ${address.zipCode}`,
      address.country
    ].filter(Boolean).join(', ');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error || !invoice) {
    console.error('🧾 Invoice error or not found:', error);
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Invoice Not Found</h1>
            <p className="text-gray-600 mb-6">
              {error ? `Error: ${error.message}` : 'The invoice you\'re looking for doesn\'t exist or you don\'t have permission to view it.'}
            </p>
            <div className="text-sm text-gray-500 mb-4">
              Invoice ID: {id} | User: {user?.username} ({user?.userType})
            </div>
            <Button onClick={() => {
              const backRoute = user?.userType === 'coaching_company' 
                ? '/coaching-company/dashboard?tab=invoices'
                : '/coach-dashboard?tab=invoices';
              navigate(backRoute);
            }} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Invoices
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button onClick={() => navigate(-1)} variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Invoice #{invoice.invoiceNumber}</h1>
                <p className="text-gray-600">
                  Issued on {formatDate(invoice.issueDate, 'MMMM dd, yyyy')}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className={getStatusColor(invoice.status)}>
                {invoice.status ? invoice.status.toUpperCase() : 'UNKNOWN'}
              </Badge>
              <Button onClick={handleDownloadPDF} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
              <Button onClick={handleSendEmail} size="sm">
                <Send className="h-4 w-4 mr-2" />
                Send Email
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Invoice Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Invoice Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Receipt className="h-5 w-5 mr-2" />
                  Invoice Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Invoice Number</p>
                    <p className="font-medium">{invoice.invoiceNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Amount</p>
                    <p className="font-medium text-lg">{formatCurrency(invoice.totalAmount, invoice.currency)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Issue Date</p>
                    <p className="font-medium">{formatDate(invoice.issueDate)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Due Date</p>
                    <p className="font-medium">{formatDate(invoice.dueDate)}</p>
                  </div>
                  {invoice.paidDate && (
                    <>
                      <div>
                        <p className="text-sm text-gray-600">Paid Date</p>
                        <p className="font-medium text-green-600">{formatDate(invoice.paidDate)}</p>
                      </div>
                    </>
                  )}
                  {invoice.periodStart && invoice.periodEnd && (
                    <>
                      <div>
                        <p className="text-sm text-gray-600">Service Period</p>
                        <p className="font-medium">
                          {formatDate(invoice.periodStart)} - {formatDate(invoice.periodEnd)}
                        </p>
                      </div>
                    </>
                  )}
                </div>
                {invoice.description && (
                  <div className="mt-4">
                    <p className="text-sm text-gray-600">Description</p>
                    <p className="font-medium">{invoice.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Line Items */}
            {invoice.lineItems && invoice.lineItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <FileText className="h-5 w-5 mr-2" />
                    Line Items
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-2">Description</th>
                          <th className="text-right py-2">Quantity</th>
                          <th className="text-right py-2">Rate</th>
                          <th className="text-right py-2">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoice.lineItems.map((item) => (
                          <tr key={item.id} className="border-b">
                            <td className="py-2">{item.description}</td>
                            <td className="text-right py-2">{item.quantity}</td>
                            <td className="text-right py-2">{formatCurrency(item.rate * 100, invoice.currency)}</td>
                            <td className="text-right py-2">{formatCurrency(item.amount * 100, invoice.currency)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>{formatCurrency(invoice.subtotalAmount, invoice.currency)}</span>
                    </div>
                    {invoice.taxRate && invoice.taxRate > 0 && (
                      <div className="flex justify-between">
                        <span>Tax ({invoice.taxRate}%):</span>
                        <span>{formatCurrency(invoice.taxAmount || 0, invoice.currency)}</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total:</span>
                      <span>{formatCurrency(invoice.totalAmount, invoice.currency)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notes and Terms */}
            {(invoice.notes || invoice.termsAndConditions) && (
              <Card>
                <CardHeader>
                  <CardTitle>Additional Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {invoice.notes && (
                    <div>
                      <h4 className="font-medium mb-2">Notes</h4>
                      <p className="text-gray-600">{invoice.notes}</p>
                    </div>
                  )}
                  {invoice.termsAndConditions && (
                    <div>
                      <h4 className="font-medium mb-2">Terms and Conditions</h4>
                      <p className="text-gray-600">{invoice.termsAndConditions}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Client Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="h-5 w-5 mr-2" />
                  Client Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Business Name</p>
                    <p className="font-medium">{invoice.businessName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Contact</p>
                    <p className="font-medium">{invoice.recipientName}</p>
                  </div>
                  {invoice.businessAddress && (
                    <div>
                      <p className="text-sm text-gray-600">Address</p>
                      <p className="font-medium">{formatAddress(invoice.businessAddress)}</p>
                    </div>
                  )}
                  {invoice.businessEmail && (
                    <div className="flex items-center space-x-2">
                      <Mail className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{invoice.businessEmail}</span>
                    </div>
                  )}
                  {invoice.businessPhone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{invoice.businessPhone}</span>
                    </div>
                  )}
                  {invoice.businessWebsite && (
                    <div className="flex items-center space-x-2">
                      <Globe className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{invoice.businessWebsite}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Service Provider */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building className="h-5 w-5 mr-2" />
                  Service Provider
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Provider Name</p>
                    <p className="font-medium">{invoice.providerName}</p>
                  </div>
                  {invoice.providerAddress && (
                    <div>
                      <p className="text-sm text-gray-600">Address</p>
                      <p className="font-medium">{formatAddress(invoice.providerAddress)}</p>
                    </div>
                  )}
                  {invoice.providerEmail && (
                    <div className="flex items-center space-x-2">
                      <Mail className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{invoice.providerEmail}</span>
                    </div>
                  )}
                  {invoice.providerPhone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{invoice.providerPhone}</span>
                    </div>
                  )}
                  {invoice.providerWebsite && (
                    <div className="flex items-center space-x-2">
                      <Globe className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{invoice.providerWebsite}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Payment Information */}
            {(invoice.paymentAccountNumber || invoice.paymentBankName) && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="h-5 w-5 mr-2" />
                    Payment Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {invoice.paymentAccountName && (
                      <div>
                        <p className="text-sm text-gray-600">Account Name</p>
                        <p className="font-medium">{invoice.paymentAccountName}</p>
                      </div>
                    )}
                    {invoice.paymentAccountNumber && (
                      <div>
                        <p className="text-sm text-gray-600">Account Number</p>
                        <p className="font-medium">{invoice.paymentAccountNumber}</p>
                      </div>
                    )}
                    {invoice.paymentBankName && (
                      <div>
                        <p className="text-sm text-gray-600">Bank Name</p>
                        <p className="font-medium">{invoice.paymentBankName}</p>
                      </div>
                    )}
                    {invoice.paymentBankCode && (
                      <div>
                        <p className="text-sm text-gray-600">Bank Code</p>
                        <p className="font-medium">{invoice.paymentBankCode}</p>
                      </div>
                    )}
                    {invoice.paymentInstructions && (
                      <div>
                        <p className="text-sm text-gray-600">Instructions</p>
                        <p className="font-medium">{invoice.paymentInstructions}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Tax Information */}
            {(invoice.gstNumber || invoice.taxNumber) && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calculator className="h-5 w-5 mr-2" />
                    Tax Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {invoice.gstNumber && (
                      <div>
                        <p className="text-sm text-gray-600">GST Number</p>
                        <p className="font-medium">{invoice.gstNumber}</p>
                      </div>
                    )}
                    {invoice.taxNumber && (
                      <div>
                        <p className="text-sm text-gray-600">Tax Number</p>
                        <p className="font-medium">{invoice.taxNumber}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}