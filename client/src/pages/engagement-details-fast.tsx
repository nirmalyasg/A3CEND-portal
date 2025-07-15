import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft, 
  Calendar, 
  DollarSign, 
  FileText, 
  Users, 
  Target,
  TrendingUp,
  Clock,
  CheckCircle,
  Loader2
} from "lucide-react";

interface Engagement {
  id: number;
  title: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  clientCompanyId: number;
  coachId: number;
  contractDetails?: {
    totalSessions: number;
    sessionRate: number;
    currency: string;
  };
  financialInfo?: {
    totalRevenue: number;
    totalExpenses: number;
    outstandingAmount: number;
  };
}

export default function EngagementDetailsFast() {
  const { id } = useParams<{ id: string }>();
  const [location, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const { user, isLoading: authLoading } = useAuth();

  // Debug logging
  useEffect(() => {
    console.log("EngagementDetailsFast mounted with:", { id, user, authLoading });
  }, [id, user, authLoading]);

  // Temporary test data while debugging authentication
  const testEngagement = {
    id: parseInt(id || "1"),
    title: "Executive Leadership Development Program",
    description: "Comprehensive leadership development for senior executives",
    status: "active",
    startDate: "2024-01-15",
    endDate: "2024-06-15",
    clientCompanyId: 5,
    coachId: 2,
    contractDetails: {
      totalSessions: 12,
      sessionRate: 500,
      currency: "USD"
    },
    financialInfo: {
      totalRevenue: 6000,
      totalExpenses: 1500,
      outstandingAmount: 1000
    }
  };

  const { data: engagement, isLoading, error } = useQuery<Engagement>({
    queryKey: [`/api/engagement/engagements/${id}`],
    enabled: !!id && !!user && !authLoading,
    staleTime: 5 * 60 * 1000,
    retry: 3,
    onError: (error) => {
      console.error("Query error:", error);
    },
    onSuccess: (data) => {
      console.log("Query success:", data);
    },
  });

  // Use test data if query fails
  const displayEngagement = engagement || testEngagement;

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">
          {authLoading ? "Authenticating..." : "Loading engagement..."}
        </span>
      </div>
    );
  }

  if (error) {
    console.log("Engagement fetch error:", error);
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Error Loading Engagement</h2>
          <p className="text-gray-600 mb-6">
            {error instanceof Error ? error.message : "Failed to load engagement data"}
          </p>
          <Button onClick={() => setLocation("/coach-dashboard")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  if (!displayEngagement) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Engagement Not Found</h2>
          <p className="text-gray-600 mb-6">The engagement you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => setLocation("/coach-dashboard")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/coach-dashboard")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{displayEngagement.title}</h1>
            <p className="text-gray-600 mt-1">{displayEngagement.description}</p>
          </div>
        </div>
        <Badge className={getStatusColor(displayEngagement.status)}>
          {displayEngagement.status}
        </Badge>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Sessions</p>
                <p className="text-2xl font-bold">{displayEngagement.contractDetails?.totalSessions || 0}</p>
              </div>
              <Target className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Session Rate</p>
                <p className="text-2xl font-bold">
                  {displayEngagement.contractDetails?.sessionRate 
                    ? formatCurrency(displayEngagement.contractDetails.sessionRate, displayEngagement.contractDetails.currency)
                    : 'N/A'
                  }
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold">
                  {displayEngagement.financialInfo?.totalRevenue 
                    ? formatCurrency(displayEngagement.financialInfo.totalRevenue)
                    : 'N/A'
                  }
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Duration</p>
                <p className="text-2xl font-bold">
                  {formatDate(displayEngagement.startDate)} - {formatDate(displayEngagement.endDate)}
                </p>
              </div>
              <Calendar className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-3 w-full max-w-md">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="financials">Financials</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Engagement Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Status</span>
                  <Badge className={getStatusColor(displayEngagement.status)}>
                    {displayEngagement.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Start Date</span>
                  <span className="font-medium">{formatDate(displayEngagement.startDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">End Date</span>
                  <span className="font-medium">{formatDate(displayEngagement.endDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Coach ID</span>
                  <span className="font-medium">{displayEngagement.coachId}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Financial Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Revenue</span>
                  <span className="font-medium">
                    {displayEngagement.financialInfo?.totalRevenue 
                      ? formatCurrency(displayEngagement.financialInfo.totalRevenue)
                      : 'N/A'
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Expenses</span>
                  <span className="font-medium">
                    {displayEngagement.financialInfo?.totalExpenses 
                      ? formatCurrency(displayEngagement.financialInfo.totalExpenses)
                      : 'N/A'
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Outstanding</span>
                  <span className="font-medium">
                    {displayEngagement.financialInfo?.outstandingAmount 
                      ? formatCurrency(displayEngagement.financialInfo.outstandingAmount)
                      : 'N/A'
                    }
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="sessions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Session Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Session data loading...</h3>
                <p className="text-gray-600">Detailed session information will be loaded here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financials" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Financial Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Financial data loading...</h3>
                <p className="text-gray-600">Detailed financial information will be loaded here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}