import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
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
  Plus,
  Home,
  Settings,
  Briefcase,
  BookOpen,
  FileText,
  Award,
  User,
  CreditCard,
  DollarSign,
  Activity,
  TrendingUp,
  Receipt,
  Link2,
  Shield,
  GraduationCap,
} from "lucide-react";
import { useLocation } from "wouter";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { Label } from "@/components/ui/label";
import { format, parseISO } from "date-fns";

// Import the actual engagement management components
import CoachEngagementManagement from "@/pages/coach-engagement-management-simple";
import EngagementsOnly from "@/components/engagement/engagements-only";
import ClientsOnly from "@/components/engagement/clients-only";
import InvoicesOnly from "@/components/engagement/invoices-only";
import CoachingCompanyEngagementWizard from "@/components/engagement/coaching-company-engagement-wizard";
import CoacheesManagement from "@/components/coaching-company/coachees-management";
import LearningPathsManagement from "@/components/coaching-company/learning-paths-management";
import ContentLibrary from "@/components/coaching-company/content-library";
import AssessmentsLibrary from "@/components/coaching-company/assessments-library";
import CoachingCompanySessionsManagement from "@/components/coaching-company/sessions-management";
import CoachingCompanyNotesManagement from "@/components/coaching-company/notes-management";
import CoachingCompanyAnalytics from "@/components/coaching-company/analytics-management";
import ProfessionalPaymentGateway from "@/components/payment/professional-payment-gateway";
import NoteTemplatesManagement from "@/components/coaching-company/note-templates-management";
import CustomReportsManagement from "@/components/reports/CustomReportsManagement";
import CompanyEmployeeManagement from "@/components/coaching-company/company-employee-management";

const inviteSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  name: z.string().min(1, "Name is required"),
  message: z.string().optional(),
});

type InviteFormData = z.infer<typeof inviteSchema>;

// Individual Coachee Profile Component
function IndividualCoacheeProfile({ learnerId }: { learnerId: string }) {
  const { data: coachee, isLoading: coacheeLoading } = useQuery({
    queryKey: [`/api/users/${learnerId}`],
    queryFn: async () => {
      const response = await apiRequest(`/api/users/${learnerId}`);
      console.log("Coachee API response:", response);
      const userData = response.data || response;
      console.log("Processed coachee data:", userData);
      return userData;
    },
    enabled: !!learnerId,
  });

  const { data: sessions, isLoading: sessionsLoading } = useQuery({
    queryKey: [`/api/coaching-sessions/user/${learnerId}`],
    queryFn: async () => {
      const response = await apiRequest(
        `/api/coaching-sessions/user/${learnerId}`,
      );
      const sessionData = response.data || response || [];
      // Ensure we always return an array
      return Array.isArray(sessionData) ? sessionData : [];
    },
    enabled: !!learnerId,
  });

  if (coacheeLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!coachee) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Coachee Not Found</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Could not find coachee with ID: {learnerId}
          </p>
        </CardContent>
      </Card>
    );
  }

  // Ensure sessions is always an array
  const sessionsArray = Array.isArray(sessions) ? sessions : [];
  const completedSessions =
    sessionsArray.filter((s: any) => s.status === "completed").length || 0;
  const upcomingSessions =
    sessionsArray.filter(
      (s: any) =>
        s.status === "scheduled" && new Date(s.scheduledDate) > new Date(),
    ).length || 0;

  return (
    <div className="space-y-6">
      {/* Coachee Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
              <User className="h-8 w-8 text-primary" />
            </div>
            <div>
              <CardTitle className="text-2xl">
                {coachee.display_name ||
                  coachee.displayName ||
                  coachee.name ||
                  "Unknown User"}
              </CardTitle>
              <CardDescription className="text-lg">
                {coachee.email}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {sessionsArray.length}
              </div>
              <div className="text-sm text-muted-foreground">
                Total Sessions
              </div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {completedSessions}
              </div>
              <div className="text-sm text-muted-foreground">Completed</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">
                {upcomingSessions}
              </div>
              <div className="text-sm text-muted-foreground">Upcoming</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Coachee Details */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">User Type</Label>
              <p className="text-sm text-muted-foreground capitalize">
                {coachee.user_type || coachee.userType || "learner"}
              </p>
            </div>
            <div>
              <Label className="text-sm font-medium">Status</Label>
              <Badge
                variant={
                  (coachee.is_active ?? coachee.isActive)
                    ? "default"
                    : "secondary"
                }
              >
                {(coachee.is_active ?? coachee.isActive)
                  ? "Active"
                  : "Inactive"}
              </Badge>
            </div>
            <div>
              <Label className="text-sm font-medium">Joined</Label>
              <p className="text-sm text-muted-foreground">
                {coachee.created_at || coachee.createdAt
                  ? format(
                      parseISO(coachee.created_at || coachee.createdAt),
                      "MMM dd, yyyy",
                    )
                  : "Unknown"}
              </p>
            </div>
            {coachee.department && (
              <div>
                <Label className="text-sm font-medium">Department</Label>
                <p className="text-sm text-muted-foreground">
                  {coachee.department}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          {sessionsLoading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-sm text-muted-foreground mt-2">
                Loading sessions...
              </p>
            </div>
          ) : sessionsArray.length === 0 ? (
            <p className="text-muted-foreground">
              No sessions found for this coachee.
            </p>
          ) : (
            <div className="space-y-3">
              {sessionsArray.slice(0, 5).map((session: any) => (
                <div
                  key={session.id}
                  className="flex justify-between items-center p-3 border rounded-lg"
                >
                  <div>
                    <p className="font-medium">
                      {session.title || "Coaching Session"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {session.scheduledDate
                        ? format(
                            parseISO(session.scheduledDate),
                            "MMM dd, yyyy HH:mm",
                          )
                        : "No date"}
                    </p>
                  </div>
                  <Badge
                    variant={
                      session.status === "completed" ? "default" : "secondary"
                    }
                  >
                    {session.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function CoachingCompanyDashboard() {
  const { user, isLoading, refetchUser } = useAuth();
  const { toast } = useToast();
  const [location, navigate] = useLocation();
  const pathname = location;
  const queryClient = useQueryClient();

  // Get the tab from URL query parameters or detect from path
  const searchParams = new URLSearchParams(window.location.search);
  const tabFromUrl = searchParams.get("tab");
  const engagementParam = searchParams.get("engagement");
  const learnerParam = searchParams.get("learner");
  const coacheeParam = searchParams.get("coachee");
  const clientParam = searchParams.get("client");

  // Check if we're on a specific dashboard route (like /coaching-company/dashboard/invoices)
  const currentPath = window.location.pathname;
  const pathSegments = currentPath.split("/");
  const lastSegment = pathSegments[pathSegments.length - 1];

  // If the path ends with a specific segment like 'invoices', use that as the tab
  let defaultTab = "overview";
  if (lastSegment === "invoices") {
    defaultTab = "invoices";
  }

  const finalTab = tabFromUrl || defaultTab;

  console.log("window.location.search:", window.location.search);
  console.log("currentPath:", currentPath);
  console.log("lastSegment:", lastSegment);
  console.log("tabFromUrl:", tabFromUrl);
  console.log("finalTab:", finalTab);
  console.log("URL parameters:", {
    engagement: engagementParam,
    learner: learnerParam,
    coachee: coacheeParam,
    client: clientParam,
  });

  // State for tabs and forms
  const [activeTab, setActiveTab] = useState(finalTab);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);

  // Auto-refresh session if user data is missing but we're authenticated
  useEffect(() => {
    if (!user && !isLoading) {
      console.log("User data missing, attempting session refresh...");
      refetchUser();
    }
  }, [user, isLoading, refetchUser]);

  // Update active tab when URL changes
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const currentTab = urlParams.get("tab");

    // Check for path-based routing
    const currentPath = window.location.pathname;
    const pathSegments = currentPath.split("/");
    const lastSegment = pathSegments[pathSegments.length - 1];

    let newTab = "overview";
    if (currentTab) {
      newTab = currentTab;
    } else if (lastSegment === "invoices") {
      newTab = "invoices";
    }

    console.log(
      "useEffect running - window.location.search:",
      window.location.search,
    );
    console.log("useEffect running - currentPath:", currentPath);
    console.log("useEffect running - lastSegment:", lastSegment);
    console.log("useEffect running - Current tab from URL:", currentTab);
    console.log(
      "useEffect running - Full window.location.href:",
      window.location.href,
    );

    console.log(
      "useEffect - Setting activeTab to:",
      newTab,
      "Previous tab was:",
      activeTab,
    );
    if (newTab !== activeTab) {
      console.log(
        "useEffect - Tab changed, updating state from",
        activeTab,
        "to",
        newTab,
      );
      setActiveTab(newTab);
    } else {
      console.log("useEffect - Tab unchanged, staying at", activeTab);
    }
  }, [location.search, location.pathname, activeTab]); // Include activeTab to ensure proper comparison

  // Also listen to window.location changes (for external navigation)
  useEffect(() => {
    const handleLocationChange = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const currentTab = urlParams.get("tab");
      const newTab = currentTab || "overview";
      console.log("handleLocationChange - URL changed, new tab:", newTab);
      if (newTab !== activeTab) {
        setActiveTab(newTab);
      }
    };

    // Listen for popstate events (back/forward button)
    window.addEventListener("popstate", handleLocationChange);

    return () => {
      window.removeEventListener("popstate", handleLocationChange);
    };
  }, [activeTab]);

  // Handle tab change function
  const handleTabChange = useCallback(
    (tab: string) => {
      console.log("handleTabChange called with tab:", tab);
      console.log("Current activeTab before change:", activeTab);
      console.log("Current location:", location);

      // Update the URL first, then set the state
      const newUrl = `/coaching-company/dashboard?tab=${tab}`;
      navigate(newUrl);
      setActiveTab(tab);

      console.log("Navigation completed for tab:", tab);
    },
    [navigate, location, activeTab],
  );

  // Handle section change in the layout
  const handleSectionChange = useCallback(
    (sectionId: string) => {
      console.log("handleSectionChange called with sectionId:", sectionId);
      // Map section IDs to their first tab
      const sectionToTabMap: Record<string, string> = {
        overview: "overview",
        coaches: "coaches",
        engagements: "engagements",
        financial: "payment-gateways",
        learning: "learning-paths",
        analytics: "analytics",
      };

      const targetTab = sectionToTabMap[sectionId];
      if (targetTab) {
        console.log("Mapping section", sectionId, "to tab", targetTab);
        handleTabChange(targetTab);
      }
    },
    [handleTabChange],
  );

  // Create coaching company navigation sections - update when activeTab changes
  const coachingCompanyNavSections = useMemo(() => {
    console.log("Creating navigation sections with activeTab:", activeTab);

    // Determine which section should be active based on the current tab
    const isLearningSection = [
      "learning-paths",
      "content",
      "assessments",
      "notes-templates",
    ].includes(activeTab);
    const isCoachSection = ["coaches", "invitations", "coachees"].includes(
      activeTab,
    );
    const isEngagementSection = [
      "engagements",
      "clients",
      "sessions",
      "notes",
      "setup",
    ].includes(activeTab);
    const isFinancialSection = ["invoices", "payment-gateways"].includes(
      activeTab,
    );
    const isAnalyticsSection = ["analytics", "reports"].includes(activeTab);
    const isPeopleSection = ["employees"].includes(activeTab);
    console.log({ isPeopleSection });
    return [
      {
        id: "overview",
        label: "Company Dashboard",
        icon: Home,
        active: activeTab === "overview",
        items: [
          {
            to: "/coaching-company/dashboard?tab=overview",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("overview");
            },
            label: "Company Overview",
            icon: Home,
            active: activeTab === "overview",
          },
        ],
      },
      {
        id: "coaches",
        label: "Coach Management",
        icon: Users,
        active: isCoachSection,
        items: [
          {
            to: "/coaching-company/dashboard?tab=coaches",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("coaches");
            },
            label: "My Coaches",
            icon: Users,
            active: activeTab === "coaches",
          },
          {
            to: "/coaching-company/dashboard?tab=invitations",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("invitations");
            },
            label: "Invitations",
            icon: Mail,
            active: activeTab === "invitations",
          },
          {
            to: "/coaching-company/dashboard?tab=coachees",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("coachees");
            },
            label: "My Coachees",
            icon: UserPlus,
            active: activeTab === "coachees",
          },
        ],
      },
      {
        id: "engagements",
        label: "Business Center",
        icon: Briefcase,
        active: isEngagementSection,
        items: [
          {
            to: "/coaching-company/dashboard?tab=engagements",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("engagements");
            },
            label: "Engagements",
            icon: Briefcase,
            active: activeTab === "engagements",
          },
          {
            to: "/coaching-company/dashboard?tab=setup",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("setup");
            },
            label: "Set-up",
            icon: Plus,
            active: activeTab === "setup",
          },
          {
            to: "/coaching-company/dashboard?tab=clients",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("clients");
            },
            label: "Clients",
            icon: Users,
            active: activeTab === "clients",
          },
          {
            to: "/coaching-company/dashboard?tab=sessions",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("sessions");
            },
            label: "Sessions",
            icon: Calendar,
            active: activeTab === "sessions",
          },
          {
            to: "/coaching-company/dashboard?tab=notes",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("notes");
            },
            label: "Session Notes",
            icon: FileText,
            active: activeTab === "notes",
          },
        ],
      },
      {
        id: "financial",
        label: "Financial Management",
        icon: CreditCard,
        active: isFinancialSection,
        items: [
          {
            to: "/coaching-company/dashboard?tab=payment-gateways",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("payment-gateways");
            },
            label: "Payments",
            icon: CreditCard,
            active: activeTab === "payment-gateways",
          },
          {
            to: "/coaching-company/dashboard?tab=invoices",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("invoices");
            },
            label: "Invoices",
            icon: FileText,
            active: activeTab === "invoices",
          },
        ],
      },
      {
        id: "learning",
        label: "Resources",
        icon: BookOpen,
        active: isLearningSection,
        items: [
          {
            to: "/coaching-company/dashboard?tab=learning-paths",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("learning-paths");
            },
            label: "Learning Paths",
            icon: BookOpen,
            active: activeTab === "learning-paths",
          },
          {
            to: "/coaching-company/dashboard?tab=content",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("content");
            },
            label: "Content Library",
            icon: FileText,
            active: activeTab === "content",
          },
          {
            to: "/coaching-company/dashboard?tab=assessments",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("assessments");
            },
            label: "Assessments",
            icon: Award,
            active: activeTab === "assessments",
          },
          {
            to: "/coaching-company/dashboard?tab=notes-templates",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("notes-templates");
            },
            label: "Session Note Templates",
            icon: FileText,
            active: activeTab === "notes-templates",
          },
        ],
      },
      {
        id: "analytics",
        label: "Reports & Analytics",
        icon: TrendingUp,
        active: isAnalyticsSection,
        items: [
          {
            to: "/coaching-company/dashboard?tab=analytics",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("analytics");
            },
            label: "Performance Analytics",
            icon: TrendingUp,
            active: activeTab === "analytics",
          },
          {
            to: "/coaching-company/dashboard?tab=reports",
            onClick: (e: any) => {
              e?.preventDefault();
              handleTabChange("reports");
            },
            label: "Custom Reports",
            icon: FileText,
            active: activeTab === "reports",
          },
        ],
      },
      {
        id: "employees",
        label: "People",
        icon: Users,
        active: isPeopleSection,
        items: [
          {
            to: "/coaching-company/dashboard?tab=employees",
            onClick: (e: any) => {
              e?.preventDefault();
              console.log("handleTabChange called with tab: employees");
              handleTabChange("employees");
            },
            label: "Employees",
            icon: Users,
            active: activeTab === "employees",
          },
        ],
      },
    ];
  }, [activeTab, handleTabChange]);

  const {
    data: company,
    isLoading: companyLoading,
    error: companyError,
    refetch: refetchCompany,
    isFetching,
    isStale,
  } = useQuery({
    queryKey: ["/api/coaching-companies/profile/me"],
    queryFn: async () => {
      try {
        const response = await apiRequest("/api/coaching-companies/profile/me");
        // Validate response structure - HTML responses indicate auth issues
        if (
          typeof response === "string" &&
          response.includes("<!DOCTYPE html>")
        ) {
          throw new Error("Authentication failed - received HTML response");
        }

        if (!response || typeof response !== "object") {
          throw new Error("Invalid response format");
        }

        return response;
      } catch (error) {
        throw error;
      }
    },
    retry: (failureCount, error) => {
      // Don't retry authentication errors - redirect to auth page instead
      if (
        error?.message?.includes("authentication") ||
        error?.message?.includes("HTML response")
      ) {
        window.location.href = "/auth";
        return false;
      }
      return failureCount < 3;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: true, // Re-enable to ensure fresh data
    enabled: !!user, // Simplified condition - rely on server-side auth checks
    retryOnMount: true,
    structuralSharing: false,
  });

  // Extract company data early so it can be used in other queries
  const companyData = company?.data;

  // Enhanced data validation with fallback
  const hasValidCompanyData =
    (company?.success && company?.data) || companyData;

  const {
    data: coaches,
    isLoading: coachesLoading,
    error: coachesError,
  } = useQuery({
    queryKey: [`/api/coaching-companies/${companyData?.id}/coaches`],
    enabled: !!companyData?.id,
  });

  const { data: invites, isLoading: invitesLoading } = useQuery({
    queryKey: [`/api/coaching-companies/${companyData?.id}/invites`],
    // queryKey: ['/api/coaching-companies', companyData?.id, 'invites'],
    enabled: !!companyData?.id,
  });

  const { data: sessions, isLoading: sessionsLoading } = useQuery({
    queryKey: ["/api/coaching-company/sessions"],
    enabled: !!companyData?.id,
  });

  const { data: engagements, isLoading: engagementsLoading } = useQuery({
    queryKey: ["/api/coaching-company/engagements"],
    enabled: !!companyData?.id,
  });

  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ["/api/coaching-company/invoices"],
    enabled: !!companyData?.id,
  });

  const { data: coachees, isLoading: coacheesLoading } = useQuery({
    queryKey: ["/api/coaching-company/coachees"],
    enabled: !!companyData?.id,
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
      return apiRequest(
        `/api/coaching-companies/${companyData?.id}/invite-coach`,
        {
          method: "POST",
          body: JSON.stringify(data),
        },
      );
    },
    onSuccess: () => {
      toast({
        title: "Invitation sent!",
        description: "The coach invitation has been sent successfully.",
      });
      setInviteDialogOpen(false);
      inviteForm.reset();
      // queryClient.invalidateQueries({
      //   queryKey: ["/api/coaching-companies", company?.data?.id, "invites"],
      // });
      queryClient.invalidateQueries({
        queryKey: [`/api/coaching-companies/${companyData?.id}/invites`],
      });
      queryClient.invalidateQueries({
        queryKey: [`/api/coaching-companies/${companyData?.id}/coaches`],
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error sending invitation",
        description:
          error.message || "Failed to send invitation. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onInviteSubmit = (data: InviteFormData) => {
    inviteMutation.mutate(data);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "accepted":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case "declined":
        return <XCircle className="h-4 w-4 text-red-500" />;
      case "expired":
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "accepted":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "declined":
        return "bg-red-100 text-red-800";
      case "expired":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Robust condition checking with enhanced validation - moved before usage
  const hasCompanyData = hasValidCompanyData;
  const isAuthError = companyError && (companyError as any)?.status === 401;

  // Show loading state for company loading OR if we don't have company data yet (initial load)
  if (companyLoading || isLoading || (!hasCompanyData && !companyError)) {
    return (
      <ModernDashboardLayout
        navSections={coachingCompanyNavSections}
        initialActiveSection={activeTab}
      >
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </ModernDashboardLayout>
    );
  }

  // Enhanced error handling with grace period for initial loads
  const shouldShowError =
    !hasCompanyData &&
    !companyLoading &&
    !isLoading &&
    !isFetching &&
    !!user &&
    !isStale &&
    companyError;

  if (shouldShowError) {
    // Check if it's a session issue vs a data issue
    if (isAuthError) {
      // Authentication issue - redirect to auth page
      window.location.href = "/auth";
      return null;
    }

    return (
      <ModernDashboardLayout
        navSections={coachingCompanyNavSections}
        initialActiveSection={activeTab}
      >
        <div className="flex items-center justify-center h-64">
          <div className="text-center space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Company profile not found
            </h3>
            <p className="text-gray-600">
              There was an issue loading your company profile. Please try again
              or contact support.
            </p>
            <div className="flex gap-2 justify-center">
              <Button onClick={() => refetchCompany()} variant="outline">
                Try Again
              </Button>
              <Button
                onClick={() => {
                  refetchUser().then(() => refetchCompany());
                }}
                variant="default"
              >
                Refresh Session
              </Button>
            </div>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!companyData) {
    return (
      <ModernDashboardLayout
        navSections={coachingCompanyNavSections}
        initialActiveSection={activeTab}
      >
        <div className="flex items-center justify-center h-64">
          <div className="text-center space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Company profile not found
            </h3>
            <p className="text-gray-600">
              There was an issue loading your company profile.
            </p>
            <div className="flex gap-2 justify-center">
              <Button onClick={() => refetchCompany()} variant="outline">
                Try Again
              </Button>
              <Button
                onClick={() => {
                  refetchUser().then(() => refetchCompany());
                }}
                variant="default"
              >
                Refresh Session
              </Button>
            </div>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }
  const renderOverviewTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Company Stats */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Coaches
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {coaches?.data?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Coaches working with your company
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Invites
            </CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {invites?.data?.filter(
                (invite: any) => invite.status === "pending",
              ).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Invitations awaiting response
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Sessions
            </CardTitle>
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
                <p className="font-medium">{companyData?.companyName}</p>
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
                    <a
                      href={companyData.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800"
                    >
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
                  {typeof companyData.address === "string"
                    ? companyData.address
                    : `${companyData.address.street}, ${companyData.address.city}, ${companyData.address.state} ${companyData.address.zipCode}, ${companyData.address.country}`}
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
        {/* <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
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
              <form
                onSubmit={inviteForm.handleSubmit(onInviteSubmit)}
                className="space-y-4"
              >
                <FormField
                  control={inviteForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="coach@example.com"
                          {...field}
                        />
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
                        <Input
                          placeholder="Enter the coach's name"
                          {...field}
                        />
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
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setInviteDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={inviteMutation.isPending}>
                    {inviteMutation.isPending
                      ? "Sending..."
                      : "Send Invitation"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog> */}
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
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No coaches yet
                </h3>
                <p className="text-gray-600 text-center mb-4">
                  Start building your coaching team by inviting coaches to join
                  your company.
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
                        <h4 className="font-semibold">
                          {coach.coachName || coach.name}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {coach.coachEmail || coach.email}
                        </p>
                        {coach.coachLocation && (
                          <p className="text-xs text-gray-500">
                            {coach.coachLocation}
                          </p>
                        )}
                        {coach.coachExpertiseAreas &&
                          coach.coachExpertiseAreas.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {coach.coachExpertiseAreas.map(
                                (area: string, index: number) => (
                                  <span
                                    key={index}
                                    className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-50 text-blue-700"
                                  >
                                    {area}
                                  </span>
                                ),
                              )}
                            </div>
                          )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={getStatusColor(coach.status)}>
                        {coach.status}
                      </Badge>
                      {coach.status === "accepted" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            // Navigate to engagement assignment
                            handleTabChange("engagements");
                          }}
                        >
                          <Briefcase className="h-4 w-4 mr-1" />
                          Assign to Engagement
                        </Button>
                      )}
                    </div>
                  </div>
                  {coach.coachBio && (
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-700">{coach.coachBio}</p>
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
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No invitations sent
                </h3>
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
                          Invited on{" "}
                          {new Date(invite.createdAt).toLocaleDateString()}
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

  const renderCoacheesTab = () => {
    console.log("renderCoacheesTab called with learner param:", learnerParam);

    if (learnerParam) {
      return <IndividualCoacheeProfile learnerId={learnerParam} />;
    }

    return <CoacheesManagement />;
  };

  const renderEngagementsTab = () => <EngagementsOnly />;

  const renderClientsTab = () => {
    if (clientParam) {
      return (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Client Details</CardTitle>
              <CardDescription>
                Viewing details for client ID: {clientParam}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Individual client details functionality will be implemented here
                for client #{clientParam}.
              </p>
            </CardContent>
          </Card>
        </div>
      );
    }

    return <ClientsOnly />;
  };

  const renderInvoicesTab = () => {
    if (engagementParam) {
      return (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Invoices for Engagement {engagementParam}</CardTitle>
              <CardDescription>
                View invoices for engagement #{engagementParam}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Engagement-specific invoice functionality will be implemented
                here for engagement #{engagementParam}.
              </p>
            </CardContent>
          </Card>
        </div>
      );
    }

    return <InvoicesOnly />;
  };

  const renderPaymentGatewaysTab = () => {
    return <ProfessionalPaymentGateway userType="coaching-company" />;
  };

  const renderSetupTab = () => <CoachingCompanyEngagementWizard />;

  const renderLearningPathsTab = () => <LearningPathsManagement />;

  const renderContentTab = () => <ContentLibrary />;

  const renderAssessmentsTab = () => <AssessmentsLibrary />;

  const renderSessionsTab = () => {
    return (
      <CoachingCompanySessionsManagement
        engagementId={engagementParam}
        coacheeId={coacheeParam}
      />
    );
  };

  const renderNotesTab = () => {
    return (
      <CoachingCompanyNotesManagement
        engagementId={engagementParam}
        coacheeId={coacheeParam}
      />
    );
  };

  const renderAnalyticsTab = () => {
    return (
      <CoachingCompanyAnalytics
        engagementId={engagementParam}
        coacheeId={coacheeParam}
      />
    );
  };

  const renderNotesTemplatesTab = () => {
    return <NoteTemplatesManagement />;
  };

  const renderReportsTab = () => {
    return (
      <CustomReportsManagement
        coaches={coaches?.data || []}
        sessions={sessions?.data || []}
        engagements={engagements?.data || []}
        invoices={invoices?.data || []}
        coachees={coachees?.data || []}
        companyData={companyData}
      />
    );
  };

  const renderTabContent = () => {
    console.log("renderTabContent called with activeTab:", activeTab);
    switch (activeTab) {
      case "coaches":
        console.log("Rendering coaches tab");
        return renderCoachesTab();
      case "invitations":
        console.log("Rendering invitations tab");
        return renderInvitationsTab();
      case "coachees":
        console.log("Rendering coachees tab - calling renderCoacheesTab");
        return renderCoacheesTab();
      case "engagements":
        console.log("Rendering engagements tab");
        return renderEngagementsTab();
      case "clients":
        console.log("Rendering clients tab");
        return renderClientsTab();
      case "invoices":
        console.log("Rendering invoices tab");
        return renderInvoicesTab();
      case "payment-gateways":
        console.log("Rendering payment gateways tab");
        return renderPaymentGatewaysTab();
      case "setup":
        console.log("Rendering setup tab");
        return renderSetupTab();
      case "learning-paths":
        console.log("Rendering learning paths tab");
        return renderLearningPathsTab();
      case "content":
        console.log("Rendering content tab");
        return renderContentTab();
      case "assessments":
        console.log("Rendering assessments tab");
        return renderAssessmentsTab();
      case "notes-templates":
        console.log("Rendering notes templates tab");
        return renderNotesTemplatesTab();
      case "sessions":
        console.log("Rendering sessions tab");
        return renderSessionsTab();
      case "notes":
        console.log("Rendering notes tab");
        return renderNotesTab();
      case "analytics":
        console.log("Rendering analytics tab");
        return renderAnalyticsTab();
      case "reports":
        console.log("Rendering reports tab");
        return renderReportsTab();
      case "employees":
        console.log("Rendering employees tab");
        return renderEmployeesTab();
      default:
        console.log("Rendering default overview tab");
        return renderOverviewTab();
    }
  };

  const renderEmployeesTab = () => {
    return <CompanyEmployeeManagement />;
  };
  // Map activeTab to section for ModernDashboardLayout
  const getActiveSection = () => {
    switch (activeTab) {
      case "coaches":
      case "invitations":
      case "coachees":
        return "coaches";
      case "engagements":
      case "clients":
      case "invoices":
      case "payment-gateways":
      case "sessions":
      case "notes":
      case "setup":
        return "engagements";
      case "analytics":
      case "reports":
        return "analytics";
      case "learning-paths":
      case "content":
      case "assessments":
        return "learning";
      case "notes-templates":
        return "management";
      default:
        return "overview";
    }
  };

  return (
    <ModernDashboardLayout
      navSections={coachingCompanyNavSections}
      initialActiveSection={getActiveSection()}
    >
      <div className="container mx-auto p-4 md:p-6">{renderTabContent()}</div>

      {/* Invite Coach Dialog */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Invite New Coach</DialogTitle>
          </DialogHeader>
          <Form {...inviteForm}>
            <form
              onSubmit={inviteForm.handleSubmit((data) => {
                if (invites?.data) {
                  const inviteData = invites?.data?.find(
                    (i) => i?.email === data.email,
                  );
                  if (inviteData?.status === "accepted") {
                    inviteForm.setError("email", {
                      type: "custom",
                      message: "Already accepted invite.",
                    });
                    return;
                  }
                }

                inviteMutation.mutate(data);
              })}
              className="space-y-4"
            >
              <FormField
                control={inviteForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Coach Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter coach's full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={inviteForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter coach's email"
                        type="email"
                        {...field}
                      />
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
                    <FormLabel>Personal Message (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add a personal message for the coach..."
                        className="resize-none"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setInviteDialogOpen(false)}
                >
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
    </ModernDashboardLayout>
  );
}
