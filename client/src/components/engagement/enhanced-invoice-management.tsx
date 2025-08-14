import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from "wouter";
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Calendar, 
  DollarSign, 
  FileText, 
  Mail, 
  Plus, 
  Send, 
  Eye, 
  Edit, 
  Download,
  Building,
  User,
  CreditCard,
  Calculator,
  MapPin,
  Phone,
  Globe,
  FileCheck,
  Trash2,
  Filter,
  Search,
  TrendingUp,
  PieChart,
  Receipt,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface EnhancedInvoice {
  id: number;
  invoiceNumber: string;
  description: string;
  amount: number;
  currency: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  periodStart?: string;
  periodEnd?: string;
  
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
  };
  businessPhone?: string;
  businessEmail?: string;
  businessWebsite?: string;
  
  // Service Provider Details
  providerName: string;
  providerAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  providerPhone?: string;
  providerEmail: string;
  providerWebsite?: string;
  
  // Payment Details
  paymentAccountNumber?: string;
  paymentAccountName?: string;
  paymentBankName?: string;
  paymentBankCode?: string;
  paymentInstructions?: string;
  
  // Tax Information
  taxRate?: number;
  taxAmount?: number;
  gstNumber?: string;
  taxNumber?: string;
  
  // Engagement Details
  engagementTitle: string;
  engagementType: string;
  serviceDescription?: string;
  
  // Line Items and Totals
  lineItems?: {
    description: string;
    quantity: number;
    rate: number;
    amount: number;
    taxable: boolean;
  }[];
  subtotalAmount: number;
  totalAmount: number;
  
  notes?: string;
  termsAndConditions?: string;
}

interface EnhancedInvoiceManagementProps {
  engagementId: number;
  engagementTitle: string;
  engagementType: string;
  clientName: string;
  clientEmail: string;
  clientType: 'company' | 'individual';
}

export default function EnhancedInvoiceManagement({ 
  engagementId, 
  engagementTitle, 
  engagementType, 
  clientName, 
  clientEmail, 
  clientType 
}: EnhancedInvoiceManagementProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<EnhancedInvoice | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [invoiceFormData, setInvoiceFormData] = useState({
    invoiceNumber: `INV-${Date.now()}`,
    description: '',
    serviceDescription: '',
    amount: 0,
    currency: 'USD',
    issueDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    
    // Business Details
    businessName: clientName,
    businessAddress: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'India'
    },
    businessPhone: '',
    businessEmail: clientEmail,
    businessWebsite: '',
    
    // Service Provider Details
    providerName: 'A3cend Learning Management',
    providerAddress: {
      street: '123 Business Street',
      city: 'Mumbai',
      state: 'Maharashtra',
      zipCode: '400001',
      country: 'India'
    },
    providerPhone: '+91 9876543210',
    providerEmail: 'invoices@a3cend.com',
    providerWebsite: 'https://a3cend.com',
    
    // Payment Details
    paymentAccountName: 'A3cend Learning Management',
    paymentAccountNumber: '1234567890',
    paymentBankName: 'State Bank of India',
    paymentBankCode: 'SBIN0001234',
    paymentInstructions: 'Please make payment within 30 days of invoice date.',
    
    // Tax Information
    taxRate: 18,
    gstNumber: '27ABCDE1234F1Z5',
    taxNumber: 'ABCDE1234F',
    
    // Service Details (removed duplicate - already defined above)
    
    // Line Items
    lineItems: [{
      description: 'Professional Development Services',
      quantity: 1,
      rate: 0,
      amount: 0,
      taxable: true
    }],
    
    notes: '',
    termsAndConditions: 'Payment is due within 30 days of invoice date. Late payments may incur additional charges.'
  });

  // Fetch invoices for the engagement
  const { data: invoicesData, isLoading } = useQuery({
    queryKey: ['/api/engagement/engagements', engagementId, 'invoices'],
    queryFn: () => apiRequest('GET', `/api/engagement/engagements/${engagementId}/invoices`),
  });

  const invoices = Array.isArray(invoicesData?.data) ? invoicesData.data : [];

  // Filter invoices based on search term and status
  const filteredInvoices = invoices.filter((invoice: EnhancedInvoice) => {
    const matchesSearch = invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         invoice.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         invoice.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Calculate summary statistics
  const invoiceSummary = {
    totalInvoices: invoices.length,
    totalAmount: invoices.reduce((sum, invoice) => sum + (invoice.totalAmount || invoice.amount), 0),
    draftCount: invoices.filter(inv => inv.status === 'draft').length,
    sentCount: invoices.filter(inv => inv.status === 'sent').length,
    paidCount: invoices.filter(inv => inv.status === 'paid').length,
    overdueCount: invoices.filter(inv => inv.status === 'overdue').length,
    paidAmount: invoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + (inv.totalAmount || inv.amount), 0),
    outstandingAmount: invoices.filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled').reduce((sum, inv) => sum + (inv.totalAmount || inv.amount), 0)
  };

  // Calculate totals
  const calculateTotals = () => {
    const subtotal = invoiceFormData.lineItems.reduce((sum, item) => sum + item.amount, 0);
    const taxAmount = Math.round(subtotal * (invoiceFormData.taxRate || 0) / 100);
    const total = subtotal + taxAmount;
    
    return { subtotal, taxAmount, total };
  };

  // Create invoice mutation
  const createInvoiceMutation = useMutation({
    mutationFn: (data: any) => {
      const { subtotal, taxAmount, total } = calculateTotals();
      
      console.log("Invoice mutation - calculated totals:", { subtotal, taxAmount, total });
      
      const invoicePayload = {
        ...data,
        engagementTitle,
        engagementType,
        recipientName: clientName,
        recipientEmail: clientEmail,
        recipientType: clientType === 'company' ? 'company_contact' : 'individual_client',
        subtotalAmount: Math.round(subtotal * 100), // Convert to cents
        taxAmount: Math.round(taxAmount * 100),
        totalAmount: Math.round(total * 100),
        amount: Math.round(total * 100), // For backward compatibility
      };
      
      console.log("Sending invoice payload:", invoicePayload);
      console.log("API endpoint:", `/api/engagement/engagements/${engagementId}/invoices`);
      
      return apiRequest('POST', `/api/engagement/engagements/${engagementId}/invoices`, invoicePayload);
    },
    onSuccess: (data) => {
      console.log("Invoice created successfully:", data);
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements', engagementId, 'invoices'] });
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/all-invoices'] });
      setShowCreateDialog(false);
      toast({ title: "Success", description: "Invoice created successfully" });
    },
    onError: (error: any) => {
      console.error("Invoice creation error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create invoice",
        variant: "destructive",
      });
    },
  });

  // Send invoice via email
  const sendInvoiceMutation = useMutation({
    mutationFn: (invoiceId: number) => 
      apiRequest('POST', `/api/engagement/invoices/${invoiceId}/send`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements', engagementId, 'invoices'] });
      toast({ title: "Success", description: "Invoice sent successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send invoice",
        variant: "destructive",
      });
    },
  });

  const handleCreateInvoice = () => {
    console.log("Creating invoice with data:", invoiceFormData);
    console.log("Engagement ID:", engagementId);
    console.log("Client details:", { clientName, clientEmail, clientType });
    
    // Validate required fields
    if (!invoiceFormData.serviceDescription || invoiceFormData.serviceDescription.trim() === '') {
      toast({
        title: "Error",
        description: "Please enter a service description",
        variant: "destructive",
      });
      return;
    }
    
    if (invoiceFormData.lineItems.every(item => item.amount === 0 || !item.description)) {
      toast({
        title: "Error", 
        description: "Please add at least one line item with description and amount greater than 0",
        variant: "destructive",
      });
      return;
    }
    
    createInvoiceMutation.mutate(invoiceFormData);
  };

  const handleDownloadPDF = (invoiceId: number) => {
    window.open(`/api/engagement/invoices/${invoiceId}/pdf`, '_blank');
  };

  const handleSendInvoice = (invoiceId: number) => {
    sendInvoiceMutation.mutate(invoiceId);
  };

  const addLineItem = () => {
    setInvoiceFormData({
      ...invoiceFormData,
      lineItems: [...invoiceFormData.lineItems, {
        description: '',
        quantity: 1,
        rate: 0,
        amount: 0,
        taxable: true
      }]
    });
  };

  const updateLineItem = (index: number, field: string, value: any) => {
    const newItems = [...invoiceFormData.lineItems];
    newItems[index] = { ...newItems[index], [field]: value };
    
    // Calculate amount for the line item
    if (field === 'quantity' || field === 'rate') {
      newItems[index].amount = newItems[index].quantity * newItems[index].rate;
    }
    
    setInvoiceFormData({ ...invoiceFormData, lineItems: newItems });
  };

  const removeLineItem = (index: number) => {
    const newItems = invoiceFormData.lineItems.filter((_, i) => i !== index);
    setInvoiceFormData({ ...invoiceFormData, lineItems: newItems });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'paid': return 'bg-green-100 text-green-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-500';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const { subtotal, taxAmount, total } = calculateTotals();

  const handleViewInvoice = (invoiceId: number) => {
    const invoiceRoute = user?.userType === 'coaching_company' 
      ? `/coaching-company/dashboard/invoice-details/${invoiceId}`
      : `/coach-dashboard/invoice-details/${invoiceId}`;
    setLocation(invoiceRoute);
  };

  return (
    <div className="space-y-6">
      {/* Summary Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Invoices</p>
                <p className="text-2xl font-bold text-gray-900">{invoiceSummary.totalInvoices}</p>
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
                <p className="text-2xl font-bold text-gray-900">
                  {new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: 'USD',
                  }).format(invoiceSummary.totalAmount / 100)}
                </p>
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
                <p className="text-2xl font-bold text-green-600">
                  {new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: 'USD',
                  }).format(invoiceSummary.paidAmount / 100)}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Outstanding</p>
                <p className="text-2xl font-bold text-orange-600">
                  {new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: 'USD',
                  }).format(invoiceSummary.outstandingAmount / 100)}
                </p>
              </div>
              <Clock className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChart className="h-5 w-5" />
            Invoice Status Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-600">{invoiceSummary.draftCount}</div>
              <div className="text-sm text-gray-500">Draft</div>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{invoiceSummary.sentCount}</div>
              <div className="text-sm text-blue-500">Sent</div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{invoiceSummary.paidCount}</div>
              <div className="text-sm text-green-500">Paid</div>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{invoiceSummary.overdueCount}</div>
              <div className="text-sm text-red-500">Overdue</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Header with Actions */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Invoice Management</h2>
          <p className="text-gray-600">Engagement: {engagementTitle}</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Invoice</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Basic Invoice Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Basic Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="invoiceNumber">Invoice Number</Label>
                      <Input
                        id="invoiceNumber"
                        value={invoiceFormData.invoiceNumber}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, invoiceNumber: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="currency">Currency</Label>
                      <Select value={invoiceFormData.currency} onValueChange={(value) => setInvoiceFormData({...invoiceFormData, currency: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USD">USD</SelectItem>
                          <SelectItem value="EUR">EUR</SelectItem>
                          <SelectItem value="INR">INR</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="issueDate">Issue Date</Label>
                      <Input
                        id="issueDate"
                        type="date"
                        value={invoiceFormData.issueDate}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, issueDate: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="dueDate">Due Date</Label>
                      <Input
                        id="dueDate"
                        type="date"
                        value={invoiceFormData.dueDate}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, dueDate: e.target.value})}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="serviceDescription">Service Description</Label>
                    <Textarea
                      id="serviceDescription"
                      value={invoiceFormData.serviceDescription}
                      onChange={(e) => setInvoiceFormData({...invoiceFormData, serviceDescription: e.target.value})}
                      placeholder="Brief description of services provided"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Client Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5" />
                    Client Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="businessName">Business Name</Label>
                      <Input
                        id="businessName"
                        value={invoiceFormData.businessName}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, businessName: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="businessEmail">Business Email</Label>
                      <Input
                        id="businessEmail"
                        type="email"
                        value={invoiceFormData.businessEmail}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, businessEmail: e.target.value})}
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="businessPhone">Business Phone</Label>
                      <Input
                        id="businessPhone"
                        value={invoiceFormData.businessPhone}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, businessPhone: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="businessWebsite">Business Website</Label>
                      <Input
                        id="businessWebsite"
                        value={invoiceFormData.businessWebsite}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, businessWebsite: e.target.value})}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label>Business Address</Label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <Input
                        placeholder="Street"
                        value={invoiceFormData.businessAddress.street}
                        onChange={(e) => setInvoiceFormData({
                          ...invoiceFormData, 
                          businessAddress: {...invoiceFormData.businessAddress, street: e.target.value}
                        })}
                      />
                      <Input
                        placeholder="City"
                        value={invoiceFormData.businessAddress.city}
                        onChange={(e) => setInvoiceFormData({
                          ...invoiceFormData, 
                          businessAddress: {...invoiceFormData.businessAddress, city: e.target.value}
                        })}
                      />
                      <Input
                        placeholder="State"
                        value={invoiceFormData.businessAddress.state}
                        onChange={(e) => setInvoiceFormData({
                          ...invoiceFormData, 
                          businessAddress: {...invoiceFormData.businessAddress, state: e.target.value}
                        })}
                      />
                      <Input
                        placeholder="Zip Code"
                        value={invoiceFormData.businessAddress.zipCode}
                        onChange={(e) => setInvoiceFormData({
                          ...invoiceFormData, 
                          businessAddress: {...invoiceFormData.businessAddress, zipCode: e.target.value}
                        })}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Line Items */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calculator className="h-5 w-5" />
                    Service Items
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {invoiceFormData.lineItems.map((item, index) => (
                    <div key={index} className="flex items-center gap-2 mb-2">
                      <Input
                        placeholder="Description"
                        value={item.description}
                        onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) => updateLineItem(index, 'quantity', parseInt(e.target.value) || 0)}
                        className="w-20"
                      />
                      <Input
                        type="number"
                        placeholder="Rate"
                        value={item.rate}
                        onChange={(e) => updateLineItem(index, 'rate', parseFloat(e.target.value) || 0)}
                        className="w-24"
                      />
                      <Input
                        type="number"
                        placeholder="Amount"
                        value={item.amount}
                        readOnly
                        className="w-24"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeLineItem(index)}
                        disabled={invoiceFormData.lineItems.length === 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button variant="outline" onClick={addLineItem} className="mt-2">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </CardContent>
              </Card>

              {/* Tax and Payment Information */}
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileCheck className="h-5 w-5" />
                      Tax Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="taxRate">Tax Rate (%)</Label>
                      <Input
                        id="taxRate"
                        type="number"
                        value={invoiceFormData.taxRate}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, taxRate: parseInt(e.target.value) || 0})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="gstNumber">GST Number</Label>
                      <Input
                        id="gstNumber"
                        value={invoiceFormData.gstNumber}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, gstNumber: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="taxNumber">Tax Number</Label>
                      <Input
                        id="taxNumber"
                        value={invoiceFormData.taxNumber}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, taxNumber: e.target.value})}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      Payment Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="paymentAccountName">Account Name</Label>
                      <Input
                        id="paymentAccountName"
                        value={invoiceFormData.paymentAccountName}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, paymentAccountName: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="paymentAccountNumber">Account Number</Label>
                      <Input
                        id="paymentAccountNumber"
                        value={invoiceFormData.paymentAccountNumber}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, paymentAccountNumber: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="paymentBankName">Bank Name</Label>
                      <Input
                        id="paymentBankName"
                        value={invoiceFormData.paymentBankName}
                        onChange={(e) => setInvoiceFormData({...invoiceFormData, paymentBankName: e.target.value})}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Total Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Invoice Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>{new Intl.NumberFormat('en-US', {style: 'currency', currency: invoiceFormData.currency}).format(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax ({invoiceFormData.taxRate}%):</span>
                      <span>{new Intl.NumberFormat('en-US', {style: 'currency', currency: invoiceFormData.currency}).format(taxAmount)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold">
                      <span>Total:</span>
                      <span>{new Intl.NumberFormat('en-US', {style: 'currency', currency: invoiceFormData.currency}).format(total)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Notes and Terms */}
              <Card>
                <CardHeader>
                  <CardTitle>Additional Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      value={invoiceFormData.notes}
                      onChange={(e) => setInvoiceFormData({...invoiceFormData, notes: e.target.value})}
                      placeholder="Any additional notes for the client"
                    />
                  </div>
                  <div>
                    <Label htmlFor="termsAndConditions">Terms and Conditions</Label>
                    <Textarea
                      id="termsAndConditions"
                      value={invoiceFormData.termsAndConditions}
                      onChange={(e) => setInvoiceFormData({...invoiceFormData, termsAndConditions: e.target.value})}
                      placeholder="Payment terms and conditions"
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateInvoice} disabled={createInvoiceMutation.isPending}>
                  {createInvoiceMutation.isPending ? 'Creating...' : 'Create Invoice'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Invoices Table with Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Invoices</CardTitle>
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search invoices..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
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
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Issue Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice: EnhancedInvoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">
                      <button
                        onClick={() => handleViewInvoice(invoice.id)}
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        {invoice.invoiceNumber}
                      </button>
                    </TableCell>
                    <TableCell>{invoice.businessName}</TableCell>
                    <TableCell>
                      {new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: invoice.currency,
                      }).format((invoice.totalAmount || invoice.amount) / 100)}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(invoice.status)}>
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{format(new Date(invoice.issueDate), 'MMM dd, yyyy')}</TableCell>
                    <TableCell>{format(new Date(invoice.dueDate), 'MMM dd, yyyy')}</TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewInvoice(invoice.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadPDF(invoice.id)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendInvoice(invoice.id)}
                          disabled={sendInvoiceMutation.isPending}
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {filteredInvoices.length === 0 && !isLoading && (
            <div className="text-center py-8 text-gray-500">
              No invoices found matching your criteria.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}