import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { 
  CreditCard, 
  DollarSign, 
  Activity, 
  TrendingUp, 
  Receipt, 
  Link2, 
  Shield,
  Plus
} from 'lucide-react';

interface ProfessionalPaymentGatewayProps {
  userType: 'coach' | 'coaching-company';
}

const ProfessionalPaymentGateway: React.FC<ProfessionalPaymentGatewayProps> = ({ userType }) => {
  const isCoachingCompany = userType === 'coaching-company';
  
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
          <Button variant="outline">
            <Link2 className="mr-2 h-4 w-4" />
            Generate Payment Links
          </Button>
          <Button>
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
                <p className="text-2xl font-bold">0</p>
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
                <Button size="lg" className="bg-purple-600 hover:bg-purple-700">
                  <CreditCard className="mr-2 h-5 w-5" />
                  Connect Stripe
                </Button>
                <Button size="lg" variant="outline">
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
                <Button>
                  <Link2 className="mr-2 h-4 w-4" />
                  Generate Payment Link
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <Receipt className="mx-auto h-12 w-12 mb-4" />
                <p>
                  {isCoachingCompany 
                    ? 'No pending invoices found. Generate invoices from your engagements to see them here.'
                    : 'No pending invoices found. Create invoices from your engagements to see them here.'
                  }
                </p>
              </div>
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
    </div>
  );
};

export default ProfessionalPaymentGateway;