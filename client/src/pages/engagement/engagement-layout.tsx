import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ModeToggle } from "@/components/mode-toggle";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { 
  Building2, 
  Users, 
  FileText,
  BarChart3,
  ChevronRight,
  Home,
  Settings,
  HelpCircle,
  Bell,
  LogOut
} from "lucide-react";
import ClientsManagement from "./clients-management";
import EngagementsManagement from "./engagements-management";
import InvoiceAnalytics from "./invoice-analytics";

interface NavigationItem {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  description: string;
}

export default function EngagementLayout() {
  const [activeSection, setActiveSection] = useState<string>("clients");
  const { user, logout } = useAuth();

  // Get coach profile for header
  const { data: coachProfile } = useQuery({
    queryKey: ["/api/coach/profile"],
    queryFn: async () => {
      const response = await fetch("/api/coach/profile", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch coach profile");
      return response.json();
    },
  });

  // Quick stats for sidebar badges
  const { data: clients = [] } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
    staleTime: 60000, // 1 minute
  });

  const { data: engagements = [] } = useQuery({
    queryKey: ['/api/engagement/engagements'],
    staleTime: 60000,
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ['/api/engagement/invoices/all'],
    staleTime: 60000,
  });

  const navigationItems: NavigationItem[] = [
    {
      id: "clients",
      title: "Client Management",
      icon: Building2,
      badge: clients.length > 0 ? clients.length.toString() : undefined,
      description: "Manage client companies and relationships"
    },
    {
      id: "engagements",
      title: "Engagements",
      icon: Users,
      badge: engagements.length > 0 ? engagements.length.toString() : undefined,
      description: "Track coaching engagements and progress"
    },
    {
      id: "invoices",
      title: "Invoice Analytics",
      icon: FileText,
      badge: invoices.length > 0 ? invoices.length.toString() : undefined,
      description: "Financial insights and invoice management"
    }
  ];

  const renderContent = () => {
    switch (activeSection) {
      case "clients":
        return <ClientsManagement />;
      case "engagements":
        return <EngagementsManagement />;
      case "invoices":
        return <InvoiceAnalytics />;
      default:
        return <ClientsManagement />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.location.href = '/coach-dashboard'}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <Home className="h-5 w-5 mr-2" />
                Dashboard
              </Button>
              <ChevronRight className="h-4 w-4 text-gray-400" />
              <h1 className="text-2xl font-bold text-gray-900">Engagement Hub</h1>
            </div>
            
            {/* Header Actions */}
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm">
                <Bell className="h-4 w-4" />
              </Button>
              <ModeToggle />
              
              {/* User Profile */}
              <div className="flex items-center space-x-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={coachProfile?.profileImage || ""} alt={coachProfile?.name || user?.username || "Coach"} />
                  <AvatarFallback>
                    {coachProfile?.name?.charAt(0) || user?.username?.charAt(0) || "C"}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:flex flex-col">
                  <span className="text-sm font-medium">{coachProfile?.name || user?.username || "Coach"}</span>
                  <span className="text-xs text-gray-500">Coach</span>
                </div>
              </div>
              
              <Button variant="ghost" size="sm" onClick={logout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex min-h-screen">
        {/* Sidebar */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          {/* Sidebar Header */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-600 rounded-lg">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Engagement Hub</h2>
                <p className="text-sm text-muted-foreground">Business Management</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-4 space-y-2">
              {navigationItems.map((item) => (
                <Button
                  key={item.id}
                  variant={activeSection === item.id ? "default" : "ghost"}
                  className={`w-full justify-start h-auto p-4 ${
                    activeSection === item.id 
                      ? "bg-blue-600 text-white hover:bg-blue-700" 
                      : "hover:bg-gray-100"
                  }`}
                  onClick={() => setActiveSection(item.id)}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-3">
                      <item.icon className="h-5 w-5" />
                      <div className="text-left">
                        <div className="font-medium">{item.title}</div>
                        <div className={`text-xs ${
                          activeSection === item.id ? "text-blue-100" : "text-muted-foreground"
                        }`}>
                          {item.description}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.badge && (
                        <Badge 
                          variant="secondary" 
                          className={`${
                            activeSection === item.id 
                              ? "bg-white/20 text-white" 
                              : "bg-blue-100 text-blue-600"
                          }`}
                        >
                          {item.badge}
                        </Badge>
                      )}
                      <ChevronRight className={`h-4 w-4 ${
                        activeSection === item.id ? "text-white" : "text-muted-foreground"
                      }`} />
                    </div>
                  </div>
                </Button>
              ))}
            </div>

            <Separator className="my-4" />

            {/* Quick Actions */}
            <div className="p-4 space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Quick Actions</h3>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => window.location.href = '/coach/engagement-setup'}
              >
                <Building2 className="h-4 w-4 mr-2" />
                New Engagement Setup
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => window.location.href = '/coach-dashboard'}
              >
                <Home className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="flex-1">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
              <Button variant="ghost" size="sm" className="flex-1">
                <HelpCircle className="h-4 w-4 mr-2" />
                Help
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}