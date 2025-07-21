import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CreditCard, DollarSign, TrendingUp, Users, Settings, Plus, Trash2, Star } from 'lucide-react';

// Form schemas
const paymentGatewayAccountSchema = z.object({
  provider: z.enum(['stripe', 'razorpay']),
  accountName: z.string().min(1, 'Account name is required'),
  apiCredentials: z.object({
    stripeAccountId: z.string().optional(),
    stripePublishableKey: z.string().optional(),
    stripeSecretKey: z.string().optional(),
    razorpayKeyId: z.string().optional(),
    razorpayKeySecret: z.string().optional(),
  }),
  isPrimary: z.boolean().default(false),
});

type PaymentGatewayAccount = {
  id: number;
  provider: 'stripe' | 'razorpay';
  accountName: string;
  accountStatus: string;
  isPrimary: boolean;
  createdAt: string;
  apiCredentials: any;
};

type PaymentAnalytics = {
  totalRevenue: number;
  transactionCount: number;
  averageTransactionValue: number;
  successRate: number;
  topPaymentMethods: Array<{ method: string; count: number; amount: number }>;
  monthlyTrends: Array<{ month: string; revenue: number; transactions: number }>;
};

export default function PaymentGatewayManagement() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch payment gateway accounts for the current coach
  const { data: paymentAccounts, isLoading: accountsLoading } = useQuery({
    queryKey: ['/api/payment-gateway/accounts', { coachId: 9 }], // Replace with actual coach ID
    queryFn: () => apiRequest('GET', '/api/payment-gateway/accounts?coachId=9').then(res => res.json()),
  });

  // Fetch payment analytics
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['/api/payment-gateway/analytics', { coachId: 9 }],
    queryFn: () => apiRequest('GET', '/api/payment-gateway/analytics?coachId=9').then(res => res.json()),
  });

  // Create payment gateway account mutation
  const createAccountMutation = useMutation({
    mutationFn: (data: any) => apiRequest('POST', '/api/payment-gateway/accounts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/payment-gateway/accounts'] });
      setIsDialogOpen(false);
      toast({
        title: "Success",
        description: "Payment gateway account created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create payment gateway account",
        variant: "destructive",
      });
    },
  });

  // Delete payment gateway account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: (accountId: number) => apiRequest('DELETE', `/api/payment-gateway/accounts/${accountId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/payment-gateway/accounts'] });
      toast({
        title: "Success",
        description: "Payment gateway account deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: error.message || "Failed to delete payment gateway account",
        variant: "destructive",
      });
    },
  });

  // Set primary account mutation
  const setPrimaryMutation = useMutation({
    mutationFn: ({ accountId, coachId }: { accountId: number; coachId: number }) => 
      apiRequest('POST', `/api/payment-gateway/accounts/${accountId}/set-primary`, { coachId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/payment-gateway/accounts'] });
      toast({
        title: "Success",
        description: "Primary payment gateway updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update primary payment gateway",
        variant: "destructive",
      });
    },
  });

  const form = useForm({
    resolver: zodResolver(paymentGatewayAccountSchema),
    defaultValues: {
      provider: 'stripe' as const,
      accountName: '',
      apiCredentials: {},
      isPrimary: false,
    },
  });

  const onSubmit = (data: any) => {
    createAccountMutation.mutate({
      ...data,
      coachId: 9, // Replace with actual coach ID
    });
  };

  const analyticsData = analytics?.data as PaymentAnalytics | undefined;
  const accounts = paymentAccounts?.data as PaymentGatewayAccount[] | undefined;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payment Gateway Management</h1>
          <p className="text-muted-foreground">
            Manage your payment gateways and track revenue analytics
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Payment Gateway
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Add Payment Gateway Account</DialogTitle>
              <DialogDescription>
                Connect a new payment gateway to accept payments from your clients.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="provider"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Provider</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a payment provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="stripe">Stripe</SelectItem>
                          <SelectItem value="razorpay">Razorpay</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="accountName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account Name</FormLabel>
                      <FormControl>
                        <Input placeholder="My Coaching Business Account" {...field} />
                      </FormControl>
                      <FormDescription>
                        A friendly name to identify this payment account
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {form.watch('provider') === 'stripe' && (
                  <>
                    <FormField
                      control={form.control}
                      name="apiCredentials.stripePublishableKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Stripe Publishable Key</FormLabel>
                          <FormControl>
                            <Input placeholder="pk_..." {...field} />
                          </FormControl>
                          <FormDescription>
                            Your Stripe publishable key (starts with pk_)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="apiCredentials.stripeSecretKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Stripe Secret Key</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="sk_..." {...field} />
                          </FormControl>
                          <FormDescription>
                            Your Stripe secret key (starts with sk_)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {form.watch('provider') === 'razorpay' && (
                  <>
                    <FormField
                      control={form.control}
                      name="apiCredentials.razorpayKeyId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Razorpay Key ID</FormLabel>
                          <FormControl>
                            <Input placeholder="rzp_..." {...field} />
                          </FormControl>
                          <FormDescription>
                            Your Razorpay Key ID
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="apiCredentials.razorpayKeySecret"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Razorpay Key Secret</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="..." {...field} />
                          </FormControl>
                          <FormDescription>
                            Your Razorpay Key Secret
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                <FormField
                  control={form.control}
                  name="isPrimary"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Primary Account</FormLabel>
                        <FormDescription>
                          Make this the default payment gateway for new invoices
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createAccountMutation.isPending}>
                    {createAccountMutation.isPending ? "Creating..." : "Create Account"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="accounts">Payment Accounts</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${analyticsData?.totalRevenue?.toFixed(2) || '0.00'}
                </div>
                <p className="text-xs text-muted-foreground">
                  All-time earnings
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Transactions</CardTitle>
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {analyticsData?.transactionCount || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total transactions processed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {analyticsData?.successRate?.toFixed(1) || '0.0'}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Payment success rate
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Transaction</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${analyticsData?.averageTransactionValue?.toFixed(2) || '0.00'}
                </div>
                <p className="text-xs text-muted-foreground">
                  Average payment amount
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="accounts" className="space-y-4">
          <div className="grid gap-4">
            {accountsLoading ? (
              <div className="text-center py-4">Loading payment accounts...</div>
            ) : accounts?.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <CreditCard className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Payment Accounts</h3>
                  <p className="text-muted-foreground mb-4">
                    Connect your first payment gateway to start accepting payments
                  </p>
                  <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Payment Gateway
                  </Button>
                </CardContent>
              </Card>
            ) : (
              accounts?.map((account) => (
                <Card key={account.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <CardTitle className="text-lg">{account.accountName}</CardTitle>
                        {account.isPrimary && (
                          <Badge variant="default" className="flex items-center">
                            <Star className="mr-1 h-3 w-3" />
                            Primary
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline" className="capitalize">
                          {account.provider}
                        </Badge>
                        <Badge variant={account.accountStatus === 'active' ? 'default' : 'secondary'}>
                          {account.accountStatus}
                        </Badge>
                      </div>
                    </div>
                    <CardDescription>
                      Created on {new Date(account.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center">
                      <div className="space-x-2">
                        {!account.isPrimary && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPrimaryMutation.mutate({ accountId: account.id, coachId: 9 })}
                            disabled={setPrimaryMutation.isPending}
                          >
                            Set as Primary
                          </Button>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteAccountMutation.mutate(account.id)}
                        disabled={deleteAccountMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Top Payment Methods</CardTitle>
              </CardHeader>
              <CardContent>
                {analyticsData?.topPaymentMethods?.length === 0 ? (
                  <p className="text-muted-foreground">No payment methods data available</p>
                ) : (
                  <div className="space-y-2">
                    {analyticsData?.topPaymentMethods?.map((method, index) => (
                      <div key={index} className="flex justify-between items-center">
                        <span className="capitalize">{method.method}</span>
                        <div className="text-right">
                          <div className="font-semibold">${method.amount.toFixed(2)}</div>
                          <div className="text-sm text-muted-foreground">{method.count} transactions</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Revenue Trends</CardTitle>
              </CardHeader>
              <CardContent>
                {analyticsData?.monthlyTrends?.length === 0 ? (
                  <p className="text-muted-foreground">No trends data available</p>
                ) : (
                  <div className="space-y-2">
                    {analyticsData?.monthlyTrends?.slice(0, 6).map((trend, index) => (
                      <div key={index} className="flex justify-between items-center">
                        <span>{trend.month}</span>
                        <div className="text-right">
                          <div className="font-semibold">${trend.revenue.toFixed(2)}</div>
                          <div className="text-sm text-muted-foreground">{trend.transactions} transactions</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}