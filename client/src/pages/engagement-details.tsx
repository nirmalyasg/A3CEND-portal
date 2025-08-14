import React, { useState, useMemo } from 'react';
import { useParams } from 'wouter';
import { useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Loader2, 
  Briefcase, 
  ArrowLeft,
  Calendar,
  DollarSign,
  Users,
  Clock,
  FileText,
  User,
  Building2,
  CheckCircle,
  XCircle,
  Activity,
  Plus,
  UserPlus,
  Mail,
  Phone
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';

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

interface EngagementCoachee {
  id: number;
  engagementId: number;
  userId: number;
  assignedAt: string;
  user: {
    id: number;
    displayName: string;
    email: string;
    profileImage: string | null;
  };
  completedSessions: number;
  pendingSessions: number;
  totalSessions: number;
  lastSessionDate: string | null;
  nextSessionDate: string | null;
}

interface CoachingSession {
  id: number;
  coachId: number;
  learnerId: number;
  title: string;
  description: string | null;
  scheduledDate: string;
  duration: number;
  status: string;
  createdAt: string;
  updatedAt: string | null;
  learnerName?: string;
  learnerEmail?: string;
  engagementId?: number;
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

// Invite Coachee Dialog Component
function InviteCoacheeDialog({ engagementId }: { engagementId: number }) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    message: ''
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const inviteCoacheeMutation = useMutation({
    mutationFn: async (data: { email: string; message: string }) => {
      const response = await apiRequest(`/api/engagement/engagements/${engagementId}/coachees/invite`, {
        method: 'POST',
        body: JSON.stringify(data)
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Coachee invitation sent successfully',
      });
      setOpen(false);
      setFormData({ email: '', message: '' });
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/coachees', engagementId.toString()] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send invitation',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter an email address',
        variant: 'destructive',
      });
      return;
    }
    inviteCoacheeMutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="flex items-center gap-2">
          <UserPlus className="h-4 w-4" />
          Invite Coachee
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite Coachee to Engagement</DialogTitle>
          <DialogDescription>
            Send an invitation to a coachee to join this engagement.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Enter coachee's email address"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">Message (Optional)</Label>
            <Textarea
              id="message"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Add a personal message to the invitation"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={inviteCoacheeMutation.isPending}>
              {inviteCoacheeMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Sending...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Send Invitation
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function EngagementDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [location] = useLocation();
  const { user } = useAuth();
  
  // Determine the context based on user type and navigation context
  const routingContext = useMemo(() => {
    // First check the user type to determine the appropriate context
    const isCoach = user?.userType === 'coach';
    const isCoachingCompany = user?.userType === 'coaching_company';
    
    // For coaches, always use coach dashboard context
    // For coaching companies, always use coaching company dashboard context
    // Fallback to sessionStorage for other cases
    const navigationContext = sessionStorage.getItem('navigationContext');
    const isFromCoachDashboard = isCoach || navigationContext === 'coach-dashboard';
    
    console.log('[Engagement Details] Context detection:', {
      userType: user?.userType,
      isCoach,
      isCoachingCompany,
      navigationContext,
      isFromCoachDashboard
    });
    
    return {
      isCoachContext: isFromCoachDashboard,
      basePath: isFromCoachDashboard ? '/coach-dashboard' : '/coaching-company/dashboard'
    };
  }, [user?.userType, location]);
  
  // Clear cache on component mount
  const queryClient = useQueryClient();
  
  // Helper function for context-aware navigation
  const navigateWithContext = (tab: string, additionalParams?: Record<string, string | number>) => {
    if (routingContext.isCoachContext) {
      // For coach dashboard, navigate to the appropriate tab within coach dashboard
      const params = new URLSearchParams({ tab });
      if (additionalParams) {
        Object.entries(additionalParams).forEach(([key, value]) => {
          params.set(key, value.toString());
        });
      }
      setLocation(`/coach-dashboard?${params.toString()}`);
    } else {
      // For coaching company dashboard, use the existing behavior
      const params = new URLSearchParams({ tab });
      if (additionalParams) {
        Object.entries(additionalParams).forEach(([key, value]) => {
          params.set(key, value.toString());
        });
      }
      setLocation(`/coaching-company/dashboard?${params.toString()}`);
    }
  };
  
  const handleClearCache = () => {
    console.log('[Engagement Details] Clearing cache and refetching');
    queryClient.clear();
    
    // Force clear browser cache
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          caches.delete(name);
        });
      });
    }
    
    // Force reload with cache bypass
    window.location.reload();
  };
  
  // If not authenticated, redirect to login
  if (!user) {
    console.log('[Engagement Details] User not authenticated, redirecting to login');
    navigate('/login');
    return null;
  }

  // Route protection - coaches should only access from coach context, coaching companies from their context
  const userType = user.userType;
  const currentPath = location;
  
  // If a coach is trying to access coaching company dashboard routes, redirect to coach dashboard
  if (userType === 'coach' && currentPath.includes('/coaching-company/')) {
    console.log('[Engagement Details] Coach accessing coaching company route, redirecting to coach dashboard');
    navigate('/coach-dashboard');
    return null;
  }
  
  // If a coaching company is trying to access coach routes, redirect to coaching company dashboard
  if (userType === 'coaching_company' && currentPath.includes('/coach/')) {
    console.log('[Engagement Details] Coaching company accessing coach route, redirecting to coaching company dashboard');
    navigate('/coaching-company/dashboard');
    return null;
  }

  const { data: engagement, isLoading: engagementLoading, error: engagementError } = useQuery<Engagement>({
    queryKey: ['/api/engagement/engagements', id],
    retry: false, // Disable retry to avoid cached errors
    queryFn: async () => {
      console.log(`[Engagement Details] Fetching engagement ${id}`);
      try {
        const response = await fetch(`/api/engagement/engagements/${id}`, {
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`[Engagement Details] Response status: ${response.status}`);
        const contentType = response.headers.get('content-type');
        console.log(`[Engagement Details] Content-Type: ${contentType}`);
        console.log(`[Engagement Details] Response URL: ${response.url}`);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error(`[Engagement Details] Error response:`, errorText);
          if (response.status === 401) {
            throw new Error('Authentication required. Please log in again.');
          }
          throw new Error(`Failed to fetch engagement: ${response.status} ${response.statusText}`);
        }
        
        // Get response as text first to debug
        const responseText = await response.text();
        console.log(`[Engagement Details] Raw response text (first 300 chars):`, responseText.substring(0, 300));
        
        // Check if response looks like JSON
        if (!responseText.trim().startsWith('{') && !responseText.trim().startsWith('[')) {
          console.error(`[Engagement Details] Response is not JSON:`, responseText.substring(0, 200));
          throw new Error(`Server returned HTML instead of JSON. Response: ${responseText.substring(0, 100)}...`);
        }
        
        const result = JSON.parse(responseText);
        console.log(`[Engagement Details] Parsed result:`, result);
        return result.data || result;
      } catch (error) {
        console.error(`[Engagement Details] Fetch error:`, error);
        throw error;
      }
    },
    enabled: !!user && !!id,
  });

  const { data: client, isLoading: clientLoading, error: clientError } = useQuery<ClientCompany>({
    queryKey: ['/api/engagement/client-companies', engagement?.clientCompanyId],
    queryFn: async () => {
      console.log(`[Client Details] Fetching client company ${engagement?.clientCompanyId}`);
      try {
        // Use coaching company endpoint if user is a coaching company, otherwise use global endpoint
        const endpoint = userType === 'coaching_company' 
          ? `/api/coaching-company/client-companies/${engagement?.clientCompanyId}`
          : `/api/engagement/client-companies/${engagement?.clientCompanyId}`;
        
        const response = await fetch(endpoint, {
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`[Client Details] Response status: ${response.status}`);
        const contentType = response.headers.get('content-type');
        console.log(`[Client Details] Content-Type: ${contentType}`);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error(`[Client Details] Error response:`, errorText);
          throw new Error(`Failed to fetch client company: ${response.status} ${response.statusText}`);
        }
        
        const responseText = await response.text();
        console.log(`[Client Details] Raw response text (first 200 chars):`, responseText.substring(0, 200));
        
        if (!responseText.trim().startsWith('{') && !responseText.trim().startsWith('[')) {
          console.error(`[Client Details] Response is not JSON:`, responseText.substring(0, 200));
          throw new Error(`Server returned HTML instead of JSON. Response: ${responseText.substring(0, 100)}...`);
        }
        
        const result = JSON.parse(responseText);
        console.log(`[Client Details] Parsed result:`, result);
        return result.data || result;
      } catch (error) {
        console.error(`[Client Details] Fetch error:`, error);
        throw error;
      }
    },
    enabled: !!user && !!engagement?.clientCompanyId,
  });

  const { data: coachees, isLoading: coacheesLoading, error: coacheesError } = useQuery<EngagementCoachee[]>({
    queryKey: ['/api/engagement/engagements', id, 'coachees'],
    queryFn: async () => {
      console.log(`[Coachees] Fetching coachees for engagement ${id}`);
      try {
        const response = await fetch(`/api/engagement/engagements/${id}/coachees`, {
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`[Coachees] Response status: ${response.status}`);
        const contentType = response.headers.get('content-type');
        console.log(`[Coachees] Content-Type: ${contentType}`);
        
        if (!response.ok) {
          // Return empty array for 404 errors (no coachees found)
          if (response.status === 404) {
            console.log(`[Coachees] 404 - No coachees found, returning empty array`);
            return [];
          }
          const errorText = await response.text();
          console.error(`[Coachees] Error response:`, errorText);
          throw new Error('Failed to fetch engagement coachees');
        }
        
        const responseText = await response.text();
        console.log(`[Coachees] Raw response text (first 200 chars):`, responseText.substring(0, 200));
        
        if (!responseText.trim().startsWith('{') && !responseText.trim().startsWith('[')) {
          console.error(`[Coachees] Response is not JSON:`, responseText.substring(0, 200));
          throw new Error(`Server returned HTML instead of JSON. Response: ${responseText.substring(0, 100)}...`);
        }
        
        const result = JSON.parse(responseText);
        console.log(`[Coachees] Parsed result:`, result);
        return result.data || result || [];
      } catch (error) {
        console.error(`[Coachees] Fetch error:`, error);
        throw error;
      }
    },
    enabled: !!user && !!id,
  });

  // Fetch coaches assigned to this engagement
  const { data: engagementCoaches, isLoading: coachesLoading } = useQuery({
    queryKey: ['/api/coaching-company/engagements', id, 'coaches'],
    queryFn: async () => {
      const response = await apiRequest(`/api/coaching-company/engagements/${id}/coaches`);
      return response.data || [];
    },
    enabled: !!user && !!id,
  });

  // Fetch participants/learners assigned to this engagement  
  const { data: engagementParticipants, isLoading: participantsLoading } = useQuery({
    queryKey: ['/api/coaching-company/engagements', id, 'participants'],
    queryFn: async () => {
      const response = await apiRequest(`/api/coaching-company/engagements/${id}/participants`);
      return response.data || [];
    },
    enabled: !!user && !!id,
  });

  const { data: sessions, isLoading: sessionsLoading, error: sessionsError } = useQuery<CoachingSession[]>({
    queryKey: ['/api/engagement/engagements', id, 'sessions'],
    queryFn: async () => {
      console.log(`[Sessions] Fetching sessions for engagement ${id}`);
      try {
        const response = await fetch(`/api/engagement/engagements/${id}/sessions`, {
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`[Sessions] Response status: ${response.status}`);
        const contentType = response.headers.get('content-type');
        console.log(`[Sessions] Content-Type: ${contentType}`);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error(`[Sessions] Error response:`, errorText);
          throw new Error('Failed to fetch engagement sessions');
        }
        
        const responseText = await response.text();
        console.log(`[Sessions] Raw response text (first 200 chars):`, responseText.substring(0, 200));
        
        if (!responseText.trim().startsWith('{') && !responseText.trim().startsWith('[')) {
          console.error(`[Sessions] Response is not JSON:`, responseText.substring(0, 200));
          throw new Error(`Server returned HTML instead of JSON. Response: ${responseText.substring(0, 100)}...`);
        }
        
        const result = JSON.parse(responseText);
        console.log(`[Sessions] Parsed result:`, result);
        return result.data || result || [];
      } catch (error) {
        console.error(`[Sessions] Fetch error:`, error);
        throw error;
      }
    },
    enabled: !!user && !!id,
  });

  const { data: invoices, isLoading: invoicesLoading, error: invoicesError } = useQuery<EngagementInvoice[]>({
    queryKey: ['/api/engagement/engagements', id, 'invoices'],
    queryFn: async () => {
      console.log(`[Invoices] Fetching invoices for engagement ${id}`);
      try {
        const response = await fetch(`/api/engagement/engagements/${id}/invoices`, {
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`[Invoices] Response status: ${response.status}`);
        const contentType = response.headers.get('content-type');
        console.log(`[Invoices] Content-Type: ${contentType}`);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error(`[Invoices] Error response:`, errorText);
          // Don't throw error for 401, just return empty array
          if (response.status === 401) {
            console.log(`[Invoices] Authentication failed, returning empty array`);
            return [];
          }
          throw new Error('Failed to fetch engagement invoices');
        }
        
        const responseText = await response.text();
        console.log(`[Invoices] Raw response text (first 200 chars):`, responseText.substring(0, 200));
        
        if (!responseText.trim().startsWith('{') && !responseText.trim().startsWith('[')) {
          console.error(`[Invoices] Response is not JSON:`, responseText.substring(0, 200));
          throw new Error(`Server returned HTML instead of JSON. Response: ${responseText.substring(0, 100)}...`);
        }
        
        const result = JSON.parse(responseText);
        console.log(`[Invoices] Parsed result:`, result);
        return result.data || result || [];
      } catch (error) {
        console.error(`[Invoices] Fetch error:`, error);
        // Return empty array on error to avoid breaking the UI
        return [];
      }
    },
    enabled: !!user && !!id,
    retry: false, // Don't retry on authentication errors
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
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getSessionStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'cancelled': return <XCircle className="h-4 w-4 text-red-600" />;
      case 'scheduled': return <Clock className="h-4 w-4 text-blue-600" />;
      default: return <Activity className="h-4 w-4 text-gray-600" />;
    }
  };

  const SessionCard = ({ session }: { session: any }) => (
    <div className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
      <div className="flex justify-between items-start mb-2">
        <div>
          <h4 className="font-medium flex items-center gap-2">
            {getSessionStatusIcon(session.status)}
            <span className="cursor-pointer hover:text-primary transition-colors">
              {session.title}
            </span>
          </h4>
          <p className="text-sm text-muted-foreground">{session.learnerName}</p>
        </div>
        <Badge className={getStatusColor(session.status)}>
          {session.status}
        </Badge>
      </div>
      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
        <span className="flex items-center gap-1">
          <Calendar className="h-4 w-4" />
          {session.scheduledDate ? format(parseISO(session.scheduledDate), 'MMM dd, yyyy HH:mm') : 'Not scheduled'}
        </span>
        <span className="flex items-center gap-1">
          <Clock className="h-4 w-4" />
          {session.duration} minutes
        </span>
        <span className="flex items-center gap-1">
          <User className="h-4 w-4" />
          {session.sessionType || 'individual'}
        </span>
      </div>
      <div className="flex gap-2">
        <Button 
          size="sm" 
          variant="outline" 
          onClick={() => setLocation(`/coach-dashboard?tab=sessions&session=${session.id}`)}
        >
          View Session
        </Button>
        <Button 
          size="sm" 
          variant="outline" 
          onClick={() => setLocation(`/session-notes/${session.id}`)}
        >
          Session Notes
        </Button>
        {session.status === 'scheduled' && (
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => setLocation(`/coaching-session/${session.id}`)}
          >
            Join Session
          </Button>
        )}
      </div>
    </div>
  );

  // Show loading state with debugging info
  if (engagementLoading || clientLoading || coacheesLoading || sessionsLoading || invoicesLoading || coachesLoading || participantsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading engagement details...</p>
          {process.env.NODE_ENV === 'development' && (
            <div className="mt-4 text-xs text-muted-foreground">
              {/* <p>Engagement: {engagementLoading ? 'Loading...' : 'Loaded'}</p>
              <p>Client: {clientLoading ? 'Loading...' : 'Loaded'}</p>
              <p>Coachees: {coacheesLoading ? 'Loading...' : 'Loaded'}</p>
              <p>Sessions: {sessionsLoading ? 'Loading...' : 'Loaded'}</p>
              <p>Invoices: {invoicesLoading ? 'Loading...' : 'Loaded'}</p>
              <p>Coaches: {coachesLoading ? 'Loading...' : 'Loaded'}</p>
              <p>Participants: {participantsLoading ? 'Loading...' : 'Loaded'}</p> */}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Show error state with detailed debugging
  if (engagementError || clientError || coacheesError || sessionsError || invoicesError) {
    console.error('[Error State] All errors:', {
      engagementError,
      clientError,
      coacheesError,
      sessionsError,
      invoicesError
    });
    
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Error Loading Engagement</h2>
          <p className="text-muted-foreground mb-4">
            {engagementError?.message || clientError?.message || coacheesError?.message || sessionsError?.message || invoicesError?.message}
          </p>
          {process.env.NODE_ENV === 'development' && (
            <div className="text-xs text-left mb-4 p-4 bg-gray-100 rounded">
              <p><strong>Debugging Info:</strong></p>
              {engagementError && <p>• Engagement Error: {engagementError.message}</p>}
              {clientError && <p>• Client Error: {clientError.message}</p>}
              {coacheesError && <p>• Coachees Error: {coacheesError.message}</p>}
              {sessionsError && <p>• Sessions Error: {sessionsError.message}</p>}
              {invoicesError && <p>• Invoices Error: {invoicesError.message}</p>}
            </div>
          )}
          <div className="space-x-4">
            <Button onClick={handleClearCache} variant="outline">
              Clear Cache & Retry
            </Button>
            <Button onClick={() => navigateWithContext('engagements')}>
              Back to Business Center
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!engagement) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Engagement Not Found</h2>
          <Button onClick={() => navigateWithContext('engagements')}>
            Back to Business Center
          </Button>
        </div>
      </div>
    );
  }

  const totalInvoiceAmount = invoices?.reduce((sum, invoice) => sum + (invoice.amount / 100), 0) || 0;
  const completedSessions = sessions?.filter(s => s.status === 'completed').length || 0;
  const pendingSessions = sessions?.filter(s => s.status === 'scheduled').length || 0;
  const upcomingSessions = sessions?.filter(s => s.status === 'scheduled' && new Date(s.scheduledDate) > new Date()).length || 0;
  const pastSessions = sessions?.filter(s => s.status === 'completed' || (s.status === 'scheduled' && new Date(s.scheduledDate) < new Date())).length || 0;
  
  // Categorize sessions by time and status
  const categorizedSessions = {
    upcoming: sessions?.filter(s => s.status === 'scheduled' && new Date(s.scheduledDate) > new Date()) || [],
    current: sessions?.filter(s => s.status === 'scheduled' && 
      new Date(s.scheduledDate) <= new Date() && 
      new Date(s.scheduledDate) > new Date(Date.now() - 24 * 60 * 60 * 1000)
    ) || [],
    past: sessions?.filter(s => s.status === 'completed' || 
      (s.status === 'scheduled' && new Date(s.scheduledDate) < new Date(Date.now() - 24 * 60 * 60 * 1000))
    ) || []
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigateWithContext('engagements')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Business Center
        </Button>
        <div className="flex items-center gap-4">
          <Briefcase className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">{engagement.title}</h1>
            <p className="text-muted-foreground">
              {client?.name || 'Loading client...'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Engagement Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Engagement Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Title</label>
                  <p className="text-sm">{engagement.title}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Client</label>
                  <div className="flex items-center gap-2">
                    <p className="text-sm">{client?.name || 'Loading...'}</p>
                    {client && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setLocation(`/client-details/${client.id}`)}
                      >
                        View Client
                      </Button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Type</label>
                  <p className="text-sm">{engagement.type}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Status</label>
                  <Badge className={getStatusColor(engagement.status)}>
                    {engagement.status}
                  </Badge>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Start Date</label>
                  <p className="text-sm">
                    {engagement.startDate ? format(parseISO(engagement.startDate), 'MMM dd, yyyy') : 'Not specified'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">End Date</label>
                  <p className="text-sm">
                    {engagement.endDate ? format(parseISO(engagement.endDate), 'MMM dd, yyyy') : 'Ongoing'}
                  </p>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Description</label>
                <p className="text-sm">{engagement.description || 'No description available'}</p>
              </div>
            </CardContent>
          </Card>

          {/* Assigned Coaches */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <Users className="h-5 w-5" />
                Assigned Coaches ({engagementCoaches?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!engagementCoaches || engagementCoaches.length === 0 ? (
                <p className="text-sm text-muted-foreground">No coaches assigned to this engagement</p>
              ) : (
                <div className="grid gap-4">
                  {engagementCoaches.map((coach) => (
                    <div key={coach.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h4 className="font-medium">{coach.name}</h4>
                            <p className="text-sm text-muted-foreground">{coach.email}</p>
                            {coach.role && (
                              <Badge variant="secondary" className="mt-1">
                                {coach.role}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            {coach.isLead ? 'Lead Coach' : 'Coach'}
                          </p>
                          {coach.expertiseAreas && coach.expertiseAreas.length > 0 && (
                            <div className="flex gap-1 mt-1 justify-end">
                              {coach.expertiseAreas.slice(0, 2).map((area, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {area}
                                </Badge>
                              ))}
                              {coach.expertiseAreas.length > 2 && (
                                <Badge variant="outline" className="text-xs">
                                  +{coach.expertiseAreas.length - 2}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Participants/Learners */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <Users className="h-5 w-5" />
                Participants ({engagementParticipants?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!engagementParticipants || engagementParticipants.length === 0 ? (
                <p className="text-sm text-muted-foreground">No participants assigned to this engagement</p>
              ) : (
                <div className="grid gap-4">
                  {engagementParticipants.map((participant) => (
                    <div key={participant.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <User className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="font-medium">{participant.name}</h4>
                            <p className="text-sm text-muted-foreground">{participant.email}</p>
                            {participant.role && (
                              <Badge variant="secondary" className="mt-1">
                                {participant.role}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            {participant.participantRole || 'Participant'}
                          </p>
                          {participant.department && (
                            <p className="text-xs text-muted-foreground">
                              {participant.department}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mapped Coachees */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Mapped Coachees ({coachees?.length || 0})
                </CardTitle>
                <InviteCoacheeDialog engagementId={engagement.id} />
              </div>
            </CardHeader>
            <CardContent>
              {!coachees || coachees.length === 0 ? (
                <p className="text-sm text-muted-foreground">No coachees assigned to this engagement</p>
              ) : (
                <div className="space-y-4">
                  {coachees.map((coachee) => {
                    const coacheeSessions = sessions?.filter(s => s.userId === coachee.userId) || [];
                    const completedCount = coacheeSessions.filter(s => s.status === 'completed').length;
                    const upcomingCount = coacheeSessions.filter(s => s.status === 'scheduled' && new Date(s.scheduledDate) > new Date()).length;
                    
                    return (
                      <div key={coachee.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                              <User className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <h4 className="font-medium cursor-pointer hover:text-primary transition-colors">
                                {coachee.user?.displayName || 'Unknown User'}
                              </h4>
                              <p className="text-sm text-muted-foreground">{coachee.user?.email || 'No email'}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium">
                              {completedCount} / {coacheeSessions.length} sessions
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {upcomingCount} upcoming
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mb-3">
                          <div>
                            <span className="text-muted-foreground">Assigned: </span>
                            {coachee.assignedAt ? format(parseISO(coachee.assignedAt), 'MMM dd, yyyy') : 'Not specified'}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Last Session: </span>
                            {coachee.lastSessionDate ? format(parseISO(coachee.lastSessionDate), 'MMM dd, yyyy') : 'No sessions yet'}
                          </div>
                        </div>
                        <div className="flex gap-2 mt-3">
                          <Button size="sm" variant="outline" onClick={() => navigateWithContext('coachees', { learner: coachee.userId })}>
                            View Profile
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => navigateWithContext('sessions', { coachee: coachee.userId })}>
                            View Sessions
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sessions */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Sessions ({sessions?.length || 0})
                </CardTitle>
                <Button size="sm" variant="outline" onClick={() => navigateWithContext('sessions', { engagement: engagement.id })}>
                  Manage All Sessions
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {!sessions || sessions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No sessions scheduled for this engagement</p>
              ) : (
                <div className="space-y-6">
                  {/* Upcoming Sessions */}
                  {categorizedSessions.upcoming.length > 0 && (
                    <div>
                      <h4 className="font-medium text-lg mb-3 flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-blue-600" />
                        Upcoming Sessions ({categorizedSessions.upcoming.length})
                      </h4>
                      <div className="space-y-3">
                        {categorizedSessions.upcoming.map((session) => (
                          <SessionCard key={session.id} session={session} />
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Current Sessions */}
                  {categorizedSessions.current.length > 0 && (
                    <div>
                      <h4 className="font-medium text-lg mb-3 flex items-center gap-2">
                        <Activity className="h-5 w-5 text-green-600" />
                        Current Sessions ({categorizedSessions.current.length})
                      </h4>
                      <div className="space-y-3">
                        {categorizedSessions.current.map((session) => (
                          <SessionCard key={session.id} session={session} />
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Past Sessions */}
                  {categorizedSessions.past.length > 0 && (
                    <div>
                      <h4 className="font-medium text-lg mb-3 flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-gray-600" />
                        Past Sessions ({categorizedSessions.past.length})
                      </h4>
                      <div className="space-y-3">
                        {categorizedSessions.past.slice(0, 5).map((session) => (
                          <SessionCard key={session.id} session={session} />
                        ))}
                        {categorizedSessions.past.length > 5 && (
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => setLocation(`/coach-dashboard?tab=sessions&engagement=${engagement.id}&filter=past`)}
                          >
                            View All {categorizedSessions.past.length} Past Sessions
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Invoices */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Invoices ({invoices?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {invoicesError && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg mb-4">
                  <p className="text-sm text-yellow-800">
                    Unable to load invoices. Please check your authentication or try refreshing the page.
                  </p>
                </div>
              )}
              {!invoices || invoices.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {invoicesError ? 'Unable to load invoices' : 'No invoices for this engagement'}
                </p>
              ) : (
                <div className="space-y-4">
                  {invoices.map((invoice) => (
                    <div key={invoice.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-medium">{invoice.invoiceNumber}</h4>
                          <p className="text-sm text-muted-foreground">{invoice.description}</p>
                        </div>
                        <Badge className={getStatusColor(invoice.status)}>
                          {invoice.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4" />
                          {(invoice.amount / 100).toFixed(2)} {invoice.currency}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          Due: {invoice.dueDate ? format(parseISO(invoice.dueDate), 'MMM dd, yyyy') : 'Not specified'}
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
                <span className="text-sm text-muted-foreground">Total Coachees</span>
                <span className="font-medium">{coachees?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Sessions</span>
                <span className="font-medium">{sessions?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Upcoming Sessions</span>
                <span className="font-medium text-blue-600">{categorizedSessions.upcoming.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Current Sessions</span>
                <span className="font-medium text-green-600">{categorizedSessions.current.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Completed Sessions</span>
                <span className="font-medium text-gray-600">{completedSessions}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Past Sessions</span>
                <span className="font-medium text-gray-600">{categorizedSessions.past.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Revenue</span>
                <span className="font-medium">${totalInvoiceAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Invoices</span>
                <span className="font-medium">{invoices?.length || 0}</span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                size="sm" 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => navigateWithContext('sessions', { engagement: engagement.id })}
              >
                <Clock className="h-4 w-4 mr-2" />
                Manage Sessions
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => navigateWithContext('notes', { engagement: engagement.id })}
              >
                <FileText className="h-4 w-4 mr-2" />
                Session Notes
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => navigateWithContext('invoices', { engagement: engagement.id })}
              >
                <DollarSign className="h-4 w-4 mr-2" />
                View Invoices
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => navigateWithContext('analytics', { engagement: engagement.id })}
              >
                <Activity className="h-4 w-4 mr-2" />
                Analytics
              </Button>
            </CardContent>
          </Card>

          {/* Client Info */}
          {client && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Client Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="font-medium">{client.name}</p>
                  <p className="text-sm text-muted-foreground">{client.industry}</p>
                </div>
                <div>
                  <Badge className={getStatusColor(client.status)}>
                    {client.status}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => setLocation(`/coaching-company/dashboard?tab=clients&client=${client.id}`)}
                >
                  View Client Details
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}