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
  Eye,
  Settings,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface ProfessionalPaymentGatewayProps {
  userType: 'coach' | 'coaching-company';
}

const ProfessionalPaymentGateway: React.FC<ProfessionalPaymentGatewayProps> = ({ userType }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isCoachingCompany = userType === 'coaching-company';
  const [showPaymentLinkDialog, setShowPaymentLinkDialog] = useState(false);
  const [stripeConnected, setStripeConnected] = useState(false);
  const [razorpayConnected, setRazorpayConnected] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [showStripeDialog, setShowStripeDialog] = useState(false);
  const [showRazorpayDialog, setShowRazorpayDialog] = useState(false);

  // Fetch user's payment gateway accounts
  const { data: paymentAccountsResponse, refetch: refetchAccounts, error: accountsError } = useQuery({
    queryKey: ['/api/payment-gateway/accounts'],
    queryFn: () => apiRequest('GET', '/api/payment-gateway/accounts'),
    enabled: !!user,
    retry: 3,
    refetchOnWindowFocus: true,
  });

  console.log("[Payment Gateway] Query status - loading:", !paymentAccountsResponse);
  console.log("[Payment Gateway] Query error:", accountsError);
  console.log("[Payment Gateway] Raw API response:", paymentAccountsResponse);
  const paymentAccounts = paymentAccountsResponse?.data || [];
  console.log("[Payment Gateway] Extracted accounts:", paymentAccounts);
  const stripeAccount = paymentAccounts.find((acc: any) => acc.provider === 'stripe' && acc.isActive);
  const razorpayAccount = paymentAccounts.find((acc: any) => acc.provider === 'razorpay' && acc.isActive);
  console.log("[Payment Gateway] Found stripeAccount:", stripeAccount);
  console.log("[Payment Gateway] Found razorpayAccount:", razorpayAccount);

  // Update connection status
  React.useEffect(() => {
    console.log("[Payment Gateway] useEffect - stripeAccount:", stripeAccount);
    console.log("[Payment Gateway] useEffect - razorpayAccount:", razorpayAccount);
    console.log("[Payment Gateway] Setting stripeConnected to:", !!stripeAccount);
    console.log("[Payment Gateway] Setting razorpayConnected to:", !!razorpayAccount);
    setStripeConnected(!!stripeAccount);
    setRazorpayConnected(!!razorpayAccount);
  }, [stripeAccount, razorpayAccount]);

  // Handle Stripe connection
  const handleConnectStripe = () => {
    setShowStripeDialog(true);
  };

  // Handle Razorpay connection
  const handleConnectRazorpay = () => {
    console.log("[Payment Gateway] Razorpay Connect button clicked - opening dialog");
    console.log("[Payment Gateway] Current showRazorpayDialog state:", showRazorpayDialog);
    setShowRazorpayDialog(true);
    console.log("[Payment Gateway] Set showRazorpayDialog to true");
  };

  // Handle connecting Stripe account
  const handleStripeConnect = async (credentials: { publishableKey: string; secretKey: string }) => {
    try {
      const response = await apiRequest('POST', '/api/payment-gateway/connect', {
        provider: 'stripe',
        credentials: {
          stripePublishableKey: credentials.publishableKey,
          stripeSecretKey: credentials.secretKey,
        }
      });

      if (response.success) {
        toast({
          title: "Stripe Connected!",
          description: "Your Stripe account has been successfully connected. You can now generate payment links.",
        });
        setShowStripeDialog(false);
        refetchAccounts();
      }
    } catch (error: any) {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect Stripe account. Please check your credentials.",
        variant: "destructive",
      });
    }
  };

  // Handle connecting Razorpay account
  const handleRazorpayConnect = async (credentials: { keyId: string; keySecret: string }) => {
    console.log("[Frontend] Starting Razorpay connection with credentials:", { 
      keyId: credentials.keyId, 
      keySecretLength: credentials.keySecret?.length 
    });
    
    try {
      console.log("[Frontend] Making API request to connect Razorpay");
      const response = await apiRequest('POST', '/api/payment-gateway/connect', {
        provider: 'razorpay',
        credentials: {
          razorpayKeyId: credentials.keyId,
          razorpayKeySecret: credentials.keySecret,
        }
      });
      
      console.log("[Frontend] API response:", response);

      if (response.success) {
        toast({
          title: "Razorpay Connected!",
          description: "Your Razorpay account has been successfully connected. You can now generate payment links.",
        });
        setShowRazorpayDialog(false);
        refetchAccounts();
      }
    } catch (error: any) {
      console.error("[Frontend] Error connecting Razorpay:", error);
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect Razorpay account. Please check your credentials.",
        variant: "destructive",
      });
    }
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
    queryFn: () => apiRequest('GET', '/api/engagement/all-invoices'),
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
      // Detect which payment gateway is connected and use appropriate endpoint
      const paymentEndpoint = razorpayConnected ? '/api/payment-gateway/razorpay/create-payment-link' : '/api/payment-gateway/stripe/create-payment-link';
      
      console.log("[Payment Link] Using endpoint:", paymentEndpoint);
      console.log("[Payment Link] Invoice data:", targetInvoice);
      
      // Make API call to generate payment link
      const response = await apiRequest('POST', paymentEndpoint, {
        invoiceId: targetInvoice.id,
        invoiceNumber: targetInvoice.invoiceNumber,
        amount: targetInvoice.amount,
        currency: targetInvoice.currency || (razorpayConnected ? 'inr' : 'usd'),
        description: `Payment for invoice ${targetInvoice.invoiceNumber} - ${targetInvoice.recipientName}`,
      });

      console.log("[Payment Link] API response:", response);
      
      if (response.success) {
        const paymentUrl = response.data.paymentLink || response.data.url;
        
        // Copy payment link to clipboard
        await navigator.clipboard.writeText(paymentUrl);
        
        toast({
          title: "Payment Link Generated!",
          description: `Demo payment link for ${targetInvoice.invoiceNumber} created successfully. Link copied to clipboard. Note: This is a demo link - in production, this would be a real Razorpay payment link.`,
        });

        // Optionally open the payment link in a new tab for preview
        window.open(paymentUrl, '_blank');
      } else {
        throw new Error(response.message || 'Failed to generate payment link');
      }
      
      // Close the dialog
      setShowPaymentLinkDialog(false);
    } catch (error: any) {
      console.error('[Payment Link] Full error details:', error);
      console.error('[Payment Link] Error message:', error.message);
      console.error('[Payment Link] Error stack:', error.stack);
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
                <Button 
                  size="lg" 
                  className={stripeConnected ? "bg-green-600 hover:bg-green-700" : "bg-purple-600 hover:bg-purple-700"} 
                  onClick={handleConnectStripe}
                >
                  {stripeConnected ? <CheckCircle className="mr-2 h-5 w-5" /> : <CreditCard className="mr-2 h-5 w-5" />}
                  {stripeConnected ? "Stripe Connected" : "Connect Stripe"}
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className={razorpayConnected ? "border-green-500 text-green-700" : ""}
                  onClick={handleConnectRazorpay}
                >
                  {razorpayConnected ? <CheckCircle className="mr-2 h-5 w-5" /> : <Shield className="mr-2 h-5 w-5" />}
                  {razorpayConnected ? "Razorpay Connected" : "Connect Razorpay"}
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

      {/* Stripe Connection Dialog */}
      <Dialog open={showStripeDialog} onOpenChange={setShowStripeDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-purple-600" />
              Connect Stripe Account
            </DialogTitle>
            <DialogDescription>
              Enter your Stripe API keys to connect your account and start accepting payments.
            </DialogDescription>
          </DialogHeader>
          <StripeConnectionForm 
            onConnect={handleStripeConnect}
            onCancel={() => setShowStripeDialog(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Razorpay Connection Dialog */}
      <Dialog open={showRazorpayDialog} onOpenChange={(open) => {
        console.log("[Payment Gateway] Razorpay dialog state changing to:", open);
        setShowRazorpayDialog(open);
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-600" />
              Connect Razorpay Account
            </DialogTitle>
            <DialogDescription>
              Enter your Razorpay API keys to connect your account and start accepting payments.
            </DialogDescription>
          </DialogHeader>
          <RazorpayConnectionForm 
            onConnect={handleRazorpayConnect}
            onCancel={() => {
              console.log("[Payment Gateway] Razorpay dialog cancelled");
              setShowRazorpayDialog(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Stripe Connection Form Component
const StripeConnectionForm = ({ onConnect, onCancel }: { onConnect: (creds: any) => void; onCancel: () => void }) => {
  const [publishableKey, setPublishableKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishableKey || !secretKey) return;
    
    setLoading(true);
    await onConnect({ publishableKey, secretKey });
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="publishable-key">Publishable Key</Label>
        <Input
          id="publishable-key"
          placeholder="pk_test_..."
          value={publishableKey}
          onChange={(e) => setPublishableKey(e.target.value)}
          required
        />
        <p className="text-xs text-muted-foreground">
          Your Stripe publishable key (starts with pk_)
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="secret-key">Secret Key</Label>
        <Input
          id="secret-key"
          type="password"
          placeholder="sk_test_..."
          value={secretKey}
          onChange={(e) => setSecretKey(e.target.value)}
          required
        />
        <p className="text-xs text-muted-foreground">
          Your Stripe secret key (starts with sk_)
        </p>
      </div>
      <div className="flex gap-2 pt-4">
        <Button type="submit" disabled={loading || !publishableKey || !secretKey}>
          {loading ? "Connecting..." : "Connect Account"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
};

// Razorpay Connection Form Component
const RazorpayConnectionForm = ({ onConnect, onCancel }: { onConnect: (creds: any) => void; onCancel: () => void }) => {
  const [keyId, setKeyId] = useState('');
  const [keySecret, setKeySecret] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("[Razorpay Form] Form submitted with:", { keyId, keySecretLength: keySecret.length });
    
    if (!keyId || !keySecret) {
      console.log("[Razorpay Form] Missing credentials - keyId:", !!keyId, "keySecret:", !!keySecret);
      return;
    }
    
    setLoading(true);
    console.log("[Razorpay Form] Calling onConnect handler");
    try {
      await onConnect({ keyId, keySecret });
      console.log("[Razorpay Form] onConnect completed successfully");
    } catch (error) {
      console.error("[Razorpay Form] onConnect failed:", error);
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="key-id">Key ID</Label>
        <Input
          id="key-id"
          placeholder="rzp_test_..."
          value={keyId}
          onChange={(e) => setKeyId(e.target.value)}
          required
        />
        <p className="text-xs text-muted-foreground">
          Your Razorpay Key ID (starts with rzp_)
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="key-secret">Key Secret</Label>
        <Input
          id="key-secret"
          type="password"
          placeholder="Enter your key secret"
          value={keySecret}
          onChange={(e) => setKeySecret(e.target.value)}
          required
        />
        <p className="text-xs text-muted-foreground">
          Your Razorpay Key Secret
        </p>
      </div>
      <div className="flex gap-2 pt-4">
        <Button type="submit" disabled={loading || !keyId || !keySecret}>
          {loading ? "Connecting..." : "Connect Account"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
};

export default ProfessionalPaymentGateway;