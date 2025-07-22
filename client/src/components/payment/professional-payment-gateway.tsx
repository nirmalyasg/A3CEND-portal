import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { 
  CreditCard, 
  DollarSign, 
  Activity, 
  TrendingUp, 
  Receipt, 
  Link2, 
  Shield,
  Plus,
  FileText,
  Eye
} from 'lucide-react';

interface ProfessionalPaymentGatewayProps {
  userType: 'coach' | 'coaching-company';
}

const ProfessionalPaymentGateway: React.FC<ProfessionalPaymentGatewayProps> = ({ userType }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isCoachingCompany = userType === 'coaching-company';
  const [showPaymentLinkDialog, setShowPaymentLinkDialog] = useState(false);
  const [stripeConnected, setStripeConnected] = useState(true); // Stripe is available via provided API keys
  const [razorpayConnected, setRazorpayConnected] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  // Handle Stripe connection
  const handleConnectStripe = () => {
    toast({
      title: "Stripe Integration",
      description: "Stripe integration is already configured with your API keys. Payment link generation is ready to use.",
    });
  };

  // Handle Razorpay connection
  const handleConnectRazorpay = () => {
    toast({
      title: "Razorpay Integration",
      description: "Razorpay integration coming soon. Please use Stripe for now.",
      variant: "destructive",
    });
  };

  // Handle opening payment link dialog with specific invoice
  const handleOpenPaymentDialog = (invoice?: any) => {
    if (invoice) {
      setSelectedInvoice(invoice);
    } else if (invoices.length === 1) {
      // If only one invoice, select it automatically
      setSelectedInvoice(invoices[0]);
    } else {
      // Clear selected invoice for multiple invoice selection
      setSelectedInvoice(null);
    }
    setShowPaymentLinkDialog(true);
  };

  // Get coaching company profile if needed
  const { data: coachingCompanyResponse } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
    queryFn: () => apiRequest('/api/coaching-companies/profile/me'),
    enabled: !!user && user.userType === 'coaching_company',
  });

  const coachingCompany = coachingCompanyResponse?.data;

  // Fetch invoices for payment link generation
  const { data: invoicesResponse } = useQuery({
    queryKey: ['/api/engagement/all-invoices'],
    queryFn: () => apiRequest('/api/engagement/all-invoices'),
    enabled: !!user,
  });

  const invoices = invoicesResponse?.data || [];

  // Handle payment link generation
  const handleGeneratePaymentLink = async (invoice?: any) => {
    const targetInvoice = invoice || selectedInvoice;
    if (!targetInvoice) {
      toast({
        title: "No Invoice Selected",
        description: "Please select an invoice to generate a payment link.",
        variant: "destructive",
      });
      return;
    }
    try {
      // Make API call to generate Stripe payment link
      const responseData = await apiRequest('POST', '/api/payment-gateway/stripe/create-payment-link', {
        invoiceId: targetInvoice.id,
        invoiceNumber: targetInvoice.invoiceNumber,
        amount: targetInvoice.amount, // Amount is already in cents
        currency: targetInvoice.currency || 'usd',
        description: `Payment for invoice ${targetInvoice.invoiceNumber} - ${targetInvoice.recipientName}`,
      });

      const response = await responseData.json();
      
      if (response.success) {
        const paymentUrl = response.data.paymentLink;
        
        // Copy payment link to clipboard
        await navigator.clipboard.writeText(paymentUrl);
        
        toast({
          title: "Payment Link Generated!",
          description: `Payment link for ${targetInvoice.invoiceNumber} has been copied to your clipboard. Share this secure link with your client.`,
        });

        // Optionally open the payment link in a new tab for preview
        window.open(paymentUrl, '_blank');
      } else {
        throw new Error(response.message || 'Failed to generate payment link');
      }
      
      // Close the dialog
      setShowPaymentLinkDialog(false);
    } catch (error: any) {
      console.error('Payment link generation error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to generate payment link. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <div className="space-y-8">
      {/* Professional Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
              <CreditCard className="h-6 w-6 text-white" />
            </div>
            Payment Gateway Management
          </h1>
          <p className="text-muted-foreground">
            {isCoachingCompany 
              ? 'Connect payment accounts, manage invoices, and track transaction analytics for your coaching business'
              : 'Connect your payment accounts and generate secure payment links for your coaching invoices'
            }
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => handleOpenPaymentDialog()}>
            <Link2 className="mr-2 h-4 w-4" />
            Generate Payment Links
          </Button>
          <Button onClick={handleConnectStripe}>
            <Plus className="mr-2 h-4 w-4" />
            Connect Payment Gateway
          </Button>
        </div>
      </div>

      {/* Quick Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold">$0.00</p>
              </div>
              <div className="p-2 bg-green-100 rounded-lg">
                <DollarSign className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Transactions</p>
                <p className="text-2xl font-bold">0</p>
              </div>
              <div className="p-2 bg-blue-100 rounded-lg">
                <Activity className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Success Rate</p>
                <p className="text-2xl font-bold">0%</p>
              </div>
              <div className="p-2 bg-purple-100 rounded-lg">
                <TrendingUp className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending Invoices</p>
                <p className="text-2xl font-bold">{invoices.length}</p>
              </div>
              <div className="p-2 bg-orange-100 rounded-lg">
                <Receipt className="h-5 w-5 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="setup" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="setup">Gateway Setup</TabsTrigger>
          <TabsTrigger value="invoices">Invoice Management</TabsTrigger>
          <TabsTrigger value="transactions">Transaction History</TabsTrigger>
          <TabsTrigger value="analytics">Analytics Dashboard</TabsTrigger>
        </TabsList>

        <TabsContent value="setup" className="space-y-6">
          <Card>
            <CardContent className="p-12 text-center">
              <CreditCard className="mx-auto h-16 w-16 text-muted-foreground mb-6" />
              <h3 className="text-xl font-semibold mb-3">Connect Your Payment Gateway</h3>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                {isCoachingCompany 
                  ? 'Connect Stripe or Razorpay to start accepting payments from your coaching clients. All transactions will be processed securely through your own merchant accounts.'
                  : 'Connect your personal Stripe or Razorpay account to start accepting payments from clients. All transactions will be processed securely through your own merchant account.'
                }
              </p>
              <div className="flex justify-center gap-4">
                <Button size="lg" className="bg-purple-600 hover:bg-purple-700" onClick={handleConnectStripe}>
                  <CreditCard className="mr-2 h-5 w-5" />
                  Connect Stripe
                </Button>
                <Button size="lg" variant="outline" onClick={handleConnectRazorpay}>
                  <Shield className="mr-2 h-5 w-5" />
                  Connect Razorpay
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Receipt className="h-5 w-5" />
                    Invoice & Payment Management
                  </CardTitle>
                  <CardDescription>
                    {isCoachingCompany 
                      ? 'Generate payment links for invoices and track payment status'
                      : 'Generate secure payment links for your coaching invoices'
                    }
                  </CardDescription>
                </div>
                <Button onClick={() => handleOpenPaymentDialog()}>
                  <Link2 className="mr-2 h-4 w-4" />
                  Generate Payment Link
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {invoices.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Receipt className="mx-auto h-12 w-12 mb-4" />
                  <p>
                    {isCoachingCompany 
                      ? 'No pending invoices found. Generate invoices from your engagements to see them here.'
                      : 'No pending invoices found. Create invoices from your engagements to see them here.'
                    }
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-muted-foreground">
                      {invoices.length} invoice{invoices.length !== 1 ? 's' : ''} available for payment link generation
                    </p>
                  </div>
                  <div className="grid gap-4">
                    {invoices.map((invoice: any) => (
                      <Card key={invoice.id} className="border border-gray-200">
                        <CardHeader className="pb-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle className="text-base flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                {invoice.invoiceNumber}
                              </CardTitle>
                              <CardDescription>
                                {invoice.recipientName} • ${(invoice.amount / 100).toFixed(2)} • Status: {invoice.status}
                              </CardDescription>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button size="sm" variant="outline" onClick={() => handleOpenPaymentDialog(invoice)}>
                                <Link2 className="mr-1 h-3 w-3" />
                                Generate Link
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => toast({ title: "View Invoice", description: "Invoice preview coming soon." })}>
                                <Eye className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Transaction History
              </CardTitle>
              <CardDescription>
                {isCoachingCompany 
                  ? 'View all payment transactions processed through connected gateways'
                  : 'View all payment transactions processed through your connected gateways'
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <Activity className="mx-auto h-12 w-12 mb-4" />
                <p>No transactions yet. Connect a payment gateway to start processing payments.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Payment Method Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <TrendingUp className="mx-auto h-8 w-8 mb-2" />
                  <p>Analytics will appear here once you start processing payments</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Revenue Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <DollarSign className="mx-auto h-8 w-8 mb-2" />
                  <p>Monthly revenue trends will be displayed here</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Payment Link Generation Dialog */}
      <Dialog open={showPaymentLinkDialog} onOpenChange={setShowPaymentLinkDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Generate Payment Links</DialogTitle>
            <DialogDescription>
              {selectedInvoice 
                ? `Generate payment link for invoice ${selectedInvoice.invoiceNumber}`
                : "Select invoices to generate secure payment links"
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {selectedInvoice ? (
              // Show selected invoice details
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Selected Invoice</h3>
                <Card className="border-blue-200 bg-blue-50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      {selectedInvoice.invoiceNumber}
                    </CardTitle>
                    <CardDescription className="text-sm">
                      {selectedInvoice.recipientName} • ${(selectedInvoice.amount / 100).toFixed(2)} • Status: {selectedInvoice.status}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0 flex gap-2">
                    <Button onClick={() => handleGeneratePaymentLink(selectedInvoice)}>
                      <Link2 className="mr-2 h-4 w-4" />
                      Generate Payment Link
                    </Button>
                    <Button variant="outline" onClick={() => setSelectedInvoice(null)}>
                      Select Different Invoice
                    </Button>
                  </CardContent>
                </Card>
              </div>
            ) : (
              // Show all available invoices
              <div>
                <h3 className="text-lg font-semibold">Available Invoices</h3>
                {invoices.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Receipt className="mx-auto h-12 w-12 mb-4" />
                    <p>No invoices available for payment link generation.</p>
                    <p className="text-sm mt-2">Create invoices first to generate payment links.</p>
                  </div>
                ) : (
                  <div className="grid gap-3 max-h-96 overflow-y-auto">
                    {invoices.map((invoice: any) => (
                      <Card 
                        key={invoice.id} 
                        className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => setSelectedInvoice(invoice)}
                      >
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            {invoice.invoiceNumber}
                          </CardTitle>
                          <CardDescription className="text-sm">
                            {invoice.recipientName} • ${(invoice.amount / 100).toFixed(2)} • Status: {invoice.status}
                          </CardDescription>
                        </CardHeader>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProfessionalPaymentGateway;