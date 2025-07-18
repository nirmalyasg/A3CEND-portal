import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Building, 
  Users, 
  UserPlus, 
  Mail, 
  Phone, 
  MapPin, 
  Globe,
  Calendar,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  Plus
} from "lucide-react";
import { useLocation } from "wouter";
import { Link } from "wouter";
import Logo from "@/components/ui/logo";
import { useAuth } from "@/hooks/use-auth";
// Placeholder components for engagement management
const EngagementManagement = () => (
  <div className="space-y-4">
    <h2 className="text-2xl font-bold">Engagement Management</h2>
    <Card>
      <CardContent className="p-6">
        <p className="text-gray-600">Engagement management functionality coming soon...</p>
      </CardContent>
    </Card>
  </div>
);

const ClientManagement = () => (
  <div className="space-y-4">
    <h2 className="text-2xl font-bold">Client Management</h2>
    <Card>
      <CardContent className="p-6">
        <p className="text-gray-600">Client management functionality coming soon...</p>
      </CardContent>
    </Card>
  </div>
);

const InvoiceManagement = () => (
  <div className="space-y-4">
    <h2 className="text-2xl font-bold">Invoice Management</h2>
    <Card>
      <CardContent className="p-6">
        <p className="text-gray-600">Invoice management functionality coming soon...</p>
      </CardContent>
    </Card>
  </div>
);

const inviteSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  name: z.string().min(1, "Name is required"),
  message: z.string().optional(),
});

type InviteFormData = z.infer<typeof inviteSchema>;

export default function CoachingCompanyDashboard() {
  // All hooks at the top to maintain order
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const { toast } = useToast();
  const [location] = useLocation();
  const { user, logout } = useAuth();

  // Update active tab based on URL changes
  useEffect(() => {
    const locationStr = location || '';
    const urlParams = new URLSearchParams(locationStr.split('?')[1] || '');
    const tabFromUrl = urlParams.get('tab') || 'overview';
    setActiveTab(tabFromUrl);
    console.log('Dashboard location:', locationStr);
    console.log('Active tab:', tabFromUrl);
  }, [location]);

  const { data: company, isLoading: companyLoading } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
  });

  const { data: coaches, isLoading: coachesLoading } = useQuery({
    queryKey: ['/api/coaching-companies', company?.data?.id, 'coaches'],
    enabled: !!company?.data?.id,
  });

  const { data: invites, isLoading: invitesLoading } = useQuery({
    queryKey: ['/api/coaching-companies', company?.data?.id, 'invites'],
    enabled: !!company?.data?.id,
  });

  const inviteForm = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: "",
      name: "",
      message: "",
    },
  });

  const inviteMutation = useMutation({
    mutationFn: async (data: InviteFormData) => {
      return apiRequest(`/api/coaching-companies/${company?.data?.id}/invite-coach`, {
        method: "POST",
        body: data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Invitation sent!",
        description: "The coach invitation has been sent successfully.",
      });
      setInviteDialogOpen(false);
      inviteForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-companies', company?.data?.id, 'invites'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error sending invitation",
        description: error.message || "Failed to send invitation. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onInviteSubmit = (data: InviteFormData) => {
    inviteMutation.mutate(data);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'accepted':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'declined':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'expired':
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'declined':
        return 'bg-red-100 text-red-800';
      case 'expired':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (companyLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!company?.data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900">Company profile not found</h3>
          <p className="text-gray-600">Please contact support if this error persists.</p>
        </div>
      </div>
    );
  }

  const companyData = company.data;

  const renderOverviewTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Company Stats */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Coaches</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{coaches?.data?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              Coaches working with your company
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invites</CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {invites?.data?.filter((invite: any) => invite.status === 'pending').length || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Invitations awaiting response
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Coaching sessions this month
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Company Information</CardTitle>
          <CardDescription>
            Your coaching company details and contact information
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-3">
              <Building className="h-5 w-5 text-gray-500" />
              <div>
                <p className="font-medium">{companyData.companyName}</p>
                <p className="text-sm text-gray-600">Company Name</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Mail className="h-5 w-5 text-gray-500" />
              <div>
                <p className="font-medium">{companyData.email}</p>
                <p className="text-sm text-gray-600">Email</p>
              </div>
            </div>
            {companyData.phoneNumber && (
              <div className="flex items-center space-x-3">
                <Phone className="h-5 w-5 text-gray-500" />
                <div>
                  <p className="font-medium">{companyData.phoneNumber}</p>
                  <p className="text-sm text-gray-600">Phone</p>
                </div>
              </div>
            )}
            {companyData.website && (
              <div className="flex items-center space-x-3">
                <Globe className="h-5 w-5 text-gray-500" />
                <div>
                  <p className="font-medium">
                    <a href={companyData.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                      {companyData.website}
                    </a>
                  </p>
                  <p className="text-sm text-gray-600">Website</p>
                </div>
              </div>
            )}
          </div>
          {companyData.address && (
            <div className="flex items-start space-x-3">
              <MapPin className="h-5 w-5 text-gray-500 mt-0.5" />
              <div>
                <p className="font-medium">
                  {typeof companyData.address === 'string' 
                    ? companyData.address 
                    : `${companyData.address.street}, ${companyData.address.city}, ${companyData.address.state} ${companyData.address.zipCode}, ${companyData.address.country}`
                  }
                </p>
                <p className="text-sm text-gray-600">Address</p>
              </div>
            </div>
          )}
          {companyData.description && (
            <div>
              <p className="font-medium mb-2">Description</p>
              <p className="text-gray-600">{companyData.description}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const renderCoachesTab = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Your Coaches</h3>
        <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="h-4 w-4 mr-2" />
              Invite Coach
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite a Coach</DialogTitle>
              <DialogDescription>
                Send an invitation to a coach to join your company
              </DialogDescription>
            </DialogHeader>
            <Form {...inviteForm}>
              <form onSubmit={inviteForm.handleSubmit(onInviteSubmit)} className="space-y-4">
                <FormField
                  control={inviteForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="coach@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={inviteForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Coach Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter the coach's name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={inviteForm.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Message (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Add a personal message to the invitation..."
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setInviteDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={inviteMutation.isPending}>
                    {inviteMutation.isPending ? "Sending..." : "Send Invitation"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {coachesLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="space-y-4">
          {coaches?.data?.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <Users className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No coaches yet</h3>
                <p className="text-gray-600 text-center mb-4">
                  Start building your coaching team by inviting coaches to join your company.
                </p>
                <Button onClick={() => setInviteDialogOpen(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Invite Your First Coach
                </Button>
              </CardContent>
            </Card>
          ) : (
            coaches?.data?.map((coach: any) => (
              <Card key={coach.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Users className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold">{coach.name}</h4>
                        <p className="text-sm text-gray-600">{coach.email}</p>
                      </div>
                    </div>
                    <Badge className={getStatusColor(coach.status)}>
                      {coach.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );

  const renderInvitationsTab = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Coach Invitations</h3>
        <Button onClick={() => setInviteDialogOpen(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Send New Invitation
        </Button>
      </div>

      {invitesLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="space-y-4">
          {invites?.data?.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <Mail className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No invitations sent</h3>
                <p className="text-gray-600 text-center mb-4">
                  Send invitations to coaches to start building your team.
                </p>
                <Button onClick={() => setInviteDialogOpen(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Send First Invitation
                </Button>
              </CardContent>
            </Card>
          ) : (
            invites?.data?.map((invite: any) => (
              <Card key={invite.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Mail className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold">{invite.name}</h4>
                        <p className="text-sm text-gray-600">{invite.email}</p>
                        <p className="text-xs text-gray-500">
                          Invited on {new Date(invite.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(invite.status)}
                      <Badge className={getStatusColor(invite.status)}>
                        {invite.status}
                      </Badge>
                    </div>
                  </div>
                  {invite.message && (
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-700">{invite.message}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );

  const renderEngagementsTab = () => <EngagementManagement />;

  const renderClientsTab = () => <ClientManagement />;

  const renderInvoicesTab = () => <InvoiceManagement />;

  const renderTabContent = () => {
    console.log('Rendering tab content for:', activeTab);
    switch (activeTab) {
      case 'coaches':
        return renderCoachesTab();
      case 'invitations':
        return renderInvitationsTab();
      case 'engagements':
        return renderEngagementsTab();
      case 'clients':
        return renderClientsTab();
      case 'invoices':
        return renderInvoicesTab();
      default:
        return renderOverviewTab();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Logo className="h-8 w-8 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">A3CEND</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">
                {user?.displayName || user?.username}
              </span>
              <Button
                variant="outline"
                onClick={logout}
                className="text-sm"
              >
                <XCircle className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b">
        <div className="mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            <Link href="/coaching-company/dashboard">
              <span className={`py-4 px-2 border-b-2 font-medium text-sm cursor-pointer ${
                activeTab === 'overview' 
                  ? 'border-blue-500 text-blue-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}>
                Dashboard
              </span>
            </Link>
            <Link href="/coaching-company/dashboard?tab=coaches">
              <span className={`py-4 px-2 border-b-2 font-medium text-sm cursor-pointer ${
                activeTab === 'coaches' 
                  ? 'border-blue-500 text-blue-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}>
                My Coaches
              </span>
            </Link>
            <Link href="/coaching-company/dashboard?tab=invitations">
              <span className={`py-4 px-2 border-b-2 font-medium text-sm cursor-pointer ${
                activeTab === 'invitations' 
                  ? 'border-blue-500 text-blue-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}>
                Invitations
              </span>
            </Link>
            <div className="relative group">
              <span className={`py-4 px-2 border-b-2 font-medium text-sm cursor-pointer ${
                ['engagements', 'clients', 'invoices'].includes(activeTab)
                  ? 'border-blue-500 text-blue-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}>
                Engagements
              </span>
              <div className="absolute left-0 top-full bg-white border shadow-lg rounded-md opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <Link href="/coaching-company/dashboard?tab=engagements">
                  <span className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer">
                    Engagements
                  </span>
                </Link>
                <Link href="/coaching-company/dashboard?tab=clients">
                  <span className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer">
                    Clients
                  </span>
                </Link>
                <Link href="/coaching-company/dashboard?tab=invoices">
                  <span className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer">
                    Invoices
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="py-8">
        <div className="mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {companyData.companyName}
            </h1>
            <p className="text-gray-600">Coaching Company Dashboard</p>
          </div>

          {renderTabContent()}
        </div>
      </main>
    </div>
  );
}