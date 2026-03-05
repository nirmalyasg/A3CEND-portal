import { ReactNode, useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { isFeatureLive } from "@/lib/utils";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Logo from "@/components/ui/logo";
import {
  Home,
  BookOpen,
  BookText,
  GraduationCap,
  Award,
  Video,
  Users,
  Settings,
  Network,
  Loader2,
  BarChart2,
  Users2,
  Headphones,
  Briefcase,
  Brain,
  Target,
  Calendar,
  FileText,
  LogOut,
  Menu,
  User,
  Clock,
  BookCheck,
  ChartNoAxesCombined,
  UserRound,
  UserPen,
  UserPlus,
  BrainCircuit,
  Building,
  ChevronDown,
  ChevronRight,
  Search,
  Bell,
  X,
  Handshake,
  Receipt,
  Medal,
  Library,
  ExternalLink,
  ClipboardCheck,
  HelpCircle,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../../components/ui/avatar";
import { Button } from "../../components/ui/button";
import { ScrollArea } from "../../components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "../../components/ui/sheet";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../components/ui/tooltip";
import { cn } from "@/lib/utils";

// Import the shared admin navigation
import {
  getAdminNavigationSections,
  createDashboardSection,
} from "./admin-navigation";

// Navigation section and item interfaces
interface NavItem {
  to: string;
  label: string;
  icon: any;
  adminOnly?: boolean;
  coach?: boolean;
  items?: NavItem[];
  onClick?: () => void;
  badge?: string;
  description?: string;
  active?: boolean;
}

interface NavSection {
  id: string;
  label: string;
  icon: any;
  adminOnly?: boolean;
  coach?: boolean;
  items: NavItem[];
  description?: string;
  badge?: string;
  to?: string;
  onClick?: () => void;
}

interface DashboardLayoutProps {
  children: ReactNode;
  courseId?: string;
  aiEnabled?: boolean;
  onToggleAI?: () => void;
  isToggling?: boolean;
  navSections?: NavSection[];
  initialActiveSection?: string;
  activeItem?: string;
  hideTopMenu?: boolean;
  onTourClick?: () => void;
}

// Primary navigation component for the left sidebar
const PrimaryNavigation = ({
  navSections,
  activeSection,
  onSectionChange,
  isCollapsed,
  onToggleCollapse,
  onTourClick,
}: {
  navSections: NavSection[];
  activeSection: string;
  onSectionChange: (sectionId: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onTourClick?: () => void;
}) => {
  const { user, logout } = useAuth();
  console.log("user modern dashboard", navSections);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  console.log('user',user,navSections)
  return (
    <div
      className={cn(
        "bg-gradient-to-b from-[#04aac4] to-[#036a79] text-white transition-all duration-300 flex flex-col h-full shadow-lg",
        isCollapsed ? "w-16" : "w-72",
      )}
    >
      {/* Logo and collapse button */}
      <div className="p-4 border-b border-[#036a79]/30">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex items-center gap-3">
              <img
                src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400"
                alt="A3CEND"
                className="h-8"
              />
              {/* <span className="text-xl font-bold text-white">A3CEND</span> */}
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="text-white hover:bg-white/10"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Navigation sections */}
      <TooltipProvider delayDuration={0}>
        <ScrollArea className="flex-1 px-2 py-4">
          <div className="space-y-1">
            {navSections
              .filter((section) => {
                if (user?.isAdmin) return true;
                if (section.id === "avatar" && !user?.features?.AI_PRACTICE) return false;
                if (section.id === "learning" && !user?.features?.LEARNING) return false;
                if (section.id === "assessments" && !user?.features?.ASSESSMENT) return false;
                if (section.id === "notes" && !user?.features?.NOTES_ACTIONS) return false;
                if (section.id === "coaching" && !user?.features?.COACHING) return false;
                return true;
              })
              .map((section) => {
                const btn = (
                  <button
                    key={section.id}
                    data-nav-section={section.id}
                    onClick={() => {
                      onSectionChange(section.id);
                      if (!section.items || section.items.length === 0) {
                        if (section.onClick) section.onClick();
                      } else if (section.items.length > 0) {
                        const first = section.items[0];
                        if (first.onClick) first.onClick();
                      }
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left",
                      isCollapsed ? "justify-center" : "",
                      activeSection === section.id
                        ? "bg-gradient-to-r from-[#fa6793] to-[#e55a87] text-white shadow-lg border border-[#fa6793]/30"
                        : "text-white hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <section.icon className="h-5 w-5 flex-shrink-0" />
                    {!isCollapsed && (
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-sm">{section.label}</span>
                          {section.badge && (
                            <Badge
                              variant="secondary"
                              className={cn(
                                "text-xs",
                                activeSection === section.id
                                  ? "bg-white/20 text-white border-white/30"
                                  : "bg-white/10 text-white/90 border-white/20",
                              )}
                            >
                              {section.badge}
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </button>
                );

                if (isCollapsed) {
                  return (
                    <Tooltip key={section.id}>
                      <TooltipTrigger asChild>{btn}</TooltipTrigger>
                      <TooltipContent side="right" className="font-medium">
                        {section.label}
                      </TooltipContent>
                    </Tooltip>
                  );
                }
                return <div key={section.id}>{btn}</div>;
              })}
          </div>
        </ScrollArea>

        {/* Tour button */}
        {onTourClick && (
          <div className="px-2 pt-2">
            {isCollapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={onTourClick}
                    className="w-full flex justify-center items-center px-3 py-2.5 rounded-lg transition-colors text-white hover:bg-white/10"
                  >
                    <HelpCircle className="h-5 w-5 flex-shrink-0" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" className="font-medium">Page Tour</TooltipContent>
              </Tooltip>
            ) : (
              <button
                onClick={onTourClick}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left text-white hover:bg-white/10"
              >
                <HelpCircle className="h-5 w-5 flex-shrink-0" />
                <span className="font-medium text-sm">Page Tour</span>
              </button>
            )}
          </div>
        )}

        {/* Settings section at bottom */}
        <div className="px-2 py-4 border-t border-[#036a79]/30">
          {isCollapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => { onSectionChange("settings"); navigate("/user-profile"); }}
                  className={cn(
                    "w-full flex justify-center items-center px-3 py-2.5 rounded-lg transition-colors",
                    activeSection === "settings"
                      ? "bg-gradient-to-r from-[#fa6793] to-[#e55a87] text-white shadow-lg border border-[#fa6793]/30"
                      : "text-white hover:bg-white/10",
                  )}
                >
                  <Settings className="h-5 w-5 flex-shrink-0" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="font-medium">Settings</TooltipContent>
            </Tooltip>
          ) : (
            <button
              onClick={() => { onSectionChange("settings"); navigate("/user-profile"); }}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left",
                activeSection === "settings"
                  ? "bg-gradient-to-r from-[#fa6793] to-[#e55a87] text-white shadow-lg border border-[#fa6793]/30"
                  : "text-white hover:bg-white/10 hover:text-white",
              )}
            >
              <Settings className="h-5 w-5 flex-shrink-0" />
              <span className="font-medium text-sm">Settings</span>
            </button>
          )}
        </div>
      </TooltipProvider>
    </div>
  );
};

// Secondary navigation component for the right sidebar
const SecondaryNavigation = ({
  currentSection,
  isCollapsed,
  activeItem,
}: {
  currentSection: NavSection | null;
  isCollapsed: boolean;
  activeItem?: string;
}) => {
  const location = useLocation();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const toggleExpanded = (itemId: string) => {
    setExpandedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId],
    );
  };

  const isActiveItem = (item: NavItem) => {
    if (activeItem) {
      return item.to.includes(activeItem);
    }
    // Check if the item has an explicit active property (for tab-based navigation)
    if (item.active !== undefined) {
      return item.active;
    }

    // Handle query parameter based navigation
    if (item.to.includes("?")) {
      const [itemPath, itemQuery] = item.to.split("?");
      const currentUrl = location.pathname + location.search;
      const [currentPath, currentQuery] = currentUrl.split("?");

      // Check if paths match and query parameters match
      if (itemPath === currentPath || itemPath === location.pathname) {
        const itemParams = new URLSearchParams(itemQuery);
        const currentParams = new URLSearchParams(currentQuery || "");

        // Check if all item query parameters match current query parameters
        for (const [key, value] of itemParams) {
          if (currentParams.get(key) !== value) {
            return false;
          }
        }
        return true;
      }
    }

    // Fall back to pathname checking for route-based navigation
    return (
      location.pathname === item.to ||
      (item.to !== "/" && location.pathname.startsWith(item.to))
    );
  };

  if (!currentSection || isCollapsed) {
    return null;
  }
  console.log("currentSection", currentSection, isCollapsed, activeItem,!currentSection || isCollapsed);

  return (
    <div className="w-52 bg-white border-r border-gray-100 flex flex-col h-full shadow-sm">
      {/* Section header */}
      <div className="px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#fa6793]/10 rounded-md">
            <currentSection.icon className="h-4 w-4 text-[#fa6793]" />
          </div>
          <h2 className="text-sm font-semibold text-slate-800 truncate">
            {currentSection.label}
          </h2>
        </div>
      </div>

      {/* Navigation items */}
      <ScrollArea className="flex-1 px-2 py-3">
        <div className="space-y-0.5">
          {currentSection.items.map((item) => (
            <div key={item.to}>
              <div className="flex items-center">
                <Link
                  to={item.to}
                  onClick={(e) => {
                    e.preventDefault();
                    if (item.onClick) item.onClick(e);
                  }}
                  className={cn(
                    "flex-1 flex items-center gap-2.5 px-2.5 py-2 rounded-md transition-colors text-sm",
                    isActiveItem(item)
                      ? "bg-[#fa6793]/10 text-[#fa6793] font-medium"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                  )}
                >
                  <item.icon className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <Badge variant="secondary" className="text-xs ml-auto shrink-0">
                      {item.badge}
                    </Badge>
                  )}
                </Link>
                {item.items && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleExpanded(item.to)}
                    className="ml-1 p-0.5 h-6 w-6"
                  >
                    {expandedItems.includes(item.to) ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronRight className="h-3 w-3" />
                    )}
                  </Button>
                )}
              </div>

              {/* Nested items */}
              {item.items && expandedItems.includes(item.to) && (
                <div className="ml-5 mt-0.5 space-y-0.5">
                  {item.items.map((subItem) => (
                    <Link
                      key={subItem.to}
                      to={subItem.to}
                      onClick={(e) => { e.preventDefault(); if (subItem.onClick) subItem.onClick(e); }}
                      className={cn(
                        "flex items-center gap-2 px-2.5 py-1.5 rounded-md transition-colors text-xs",
                        isActiveItem(subItem)
                          ? "bg-[#fa6793]/10 text-[#fa6793] font-medium"
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-800",
                      )}
                    >
                      <subItem.icon className="h-3.5 w-3.5 flex-shrink-0" />
                      <span className="truncate">{subItem.label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};

// Mobile navigation component
const MobileNavigation = ({
  navSections,
  activeSection,
  onSectionChange,
  onClose,
}: {
  navSections: NavSection[];
  activeSection: string;
  onSectionChange: (sectionId: string) => void;
  onClose: () => void;
}) => {
  const location = useLocation();
  const currentSection = navSections.find((s) => s.id === activeSection);
  const { user, logout } = useAuth();

  const isActiveItem = (item: NavItem) => {
    // Check if the item has an explicit active property (for tab-based navigation)
    if (item.active !== undefined) {
      return item.active;
    }

    // Handle query parameter based navigation
    if (item.to.includes("?")) {
      const [itemPath, itemQuery] = item.to.split("?");
      const currentUrl = location.pathname + location.search;
      const [currentPath, currentQuery] = currentUrl.split("?");

      // Check if paths match and query parameters match
      if (itemPath === currentPath || itemPath === location.pathname) {
        const itemParams = new URLSearchParams(itemQuery);
        const currentParams = new URLSearchParams(currentQuery || "");

        // Check if all item query parameters match current query parameters
        for (const [key, value] of itemParams) {
          if (currentParams.get(key) !== value) {
            return false;
          }
        }
        return true;
      }
    }

    // Fall back to pathname checking for route-based navigation
    return (
      location.pathname === item.to ||
      (item.to !== "/" && location.pathname.startsWith(item.to))
    );
  };

  return (
    <div className="h-full bg-white">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400"
            alt="A3CEND"
            className="h-8"
          />
          {/* <span className="text-xl font-bold text-slate-900">A3CEND</span> */}
        </div>
        {/* <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button> */}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-6">
          {navSections
            .filter((section) => {
              // Admin users should see all sections regardless of feature flags
              if (user?.isAdmin) {
                return true;
              }
              // skip "avatar" section if feature disabled
              if (section.id === "avatar" && !user?.features?.AI_PRACTICE) {
                return false;
              }
              if (section.id === "learning" && !user?.features?.LEARNING) {
                return false;
              }
              if (section.id === "assessments" && !user?.features?.ASSESSMENT) {
                return false;
              }
              if (section.id === "notes" && !user?.features?.NOTES_ACTIONS) {
                return false;
              }
              if (section.id === "coaching" && !user?.features?.COACHING) {
                return false;
              }
              return true;
            })
            .map((section) => (
              <div key={section.id} className="space-y-3">
                <button
                  onClick={() => onSectionChange(section.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors text-left",
                    activeSection === section.id
                      ? "bg-[#fa6793]/10 text-[#fa6793] border border-[#fa6793]/20"
                      : "text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <section.icon className="h-5 w-5 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{section.label}</span>
                      {section.badge && (
                        <Badge variant="secondary" className="text-xs">
                          {section.badge}
                        </Badge>
                      )}
                    </div>
                    {section.description && (
                      <p className="text-xs text-slate-500 mt-1">
                        {section.description}
                      </p>
                    )}
                  </div>
                </button>

                {/* Show items for active section */}
                {activeSection === section.id && (
                  <div className="ml-6 space-y-1">
                    {section.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => {
                          item.onClick?.();
                          onClose();
                        }}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm",
                          isActiveItem(item)
                            ? "bg-[#fa6793]/10 text-[#fa6793] border border-[#fa6793]/20"
                            : "text-slate-600 hover:bg-slate-50",
                        )}
                      >
                        <item.icon className="h-4 w-4 flex-shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
        </div>
      </ScrollArea>
    </div>
  );
};

// Enhanced navigation configuration with descriptions and badges
const getEnhancedNavigationConfig = (user: any) => {
  const getDashboardItems = () => {
    if (user?.userType === "coach") {
      return [
        {
          to: "/coach-dashboard",
          label: "Coach Dashboard",
          icon: Home,
          description: "Overview of your coaching activities",
        },
      ];
    }

    const baseItems = [
      {
        to: "/dashboard",
        label: "My Dashboard",
        icon: Home,
        description: "Your personalized homepage",
      },
    ];

    if (!user?.isAdmin) {
      // Add AI Insights to Dashboard for learners
      // if (user?.userType === "learner") {
      //   baseItems.push({
      //     to: "/simple-ai-coach",
      //     label: "AI Insights",
      //     icon: Brain,
      //     description: "Get personalized AI insights and nudges",
      //   });
      // }
    }

    return baseItems;
  };

  const sections: NavSection[] = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: Home,
      description: "Your personal workspace",
      items: getDashboardItems(),
    },
    {
      id: "learning",
      label: "Learning",
      icon: BookOpen,
      description: "Explore courses and content",
      items: [
        {
          to: "/courses",
          label: "Content Library",
          icon: Library,
          description: "Browse courses, videos, and documents",
        },
        {
          to: "/webinars",
          label: "Live Sessions",
          icon: Video,
          description: "Live and recorded sessions",
        },
      ],
    },
    {
      id: "assessments",
      label: "Assessments",
      icon: Award,
      description: "Evaluate your skills",
      items: [
        {
          to: "/assessments",
          label: "Assessments",
          icon: ClipboardCheck,
          description: "All your assessments",
        },
        {
          to: "/assessment-analysis",
          label: "Reports",
          icon: BarChart2,
          description: "View assessment reports",
        },
      ],
    },
    {
      id: "coaching",
      label: "Coaching",
      icon: Headphones,
      description: "Connect with mentors",
      items:
        user?.userType === "coach"
          ? [
              {
                to: "/coach-dashboard?tab=coachees",
                label: "My Coachees",
                icon: Users,
                description: "Manage your coaching relationships",
              },
              {
                to: "/coach-dashboard?tab=sessions",
                label: "Sessions",
                icon: Calendar,
                description: "Schedule and track sessions",
              },
              {
                to: "/coach-dashboard?tab=availability",
                label: "Availability",
                icon: Clock,
                description: "Set your available times",
              },
              {
                to: "/simple-ai-coach",
                label: "AI Insights",
                icon: Brain,
                description: "AI-powered coaching insights and summaries",
              },
            ]
          : user?.userType === "coaching_company"
            ? [
                {
                  to: "/coaching-company/dashboard?tab=overview",
                  label: "Company Dashboard",
                  icon: Building,
                  description: "Manage your coaching company",
                },
                {
                  to: "/coaching-company/dashboard?tab=coaches",
                  label: "My Coaches",
                  icon: Users,
                  description: "View and manage your coaches",
                },
                {
                  to: "/coaching-company/dashboard?tab=invitations",
                  label: "Invitations",
                  icon: UserPen,
                  description: "Manage coach invitations",
                },
                {
                  to: "/coaching-company/dashboard?tab=coachees",
                  label: "My Coachees",
                  icon: UserPlus,
                  description: "Manage learners and cohorts",
                },
              ]
            : [
                {
                  to: "/coaching/coaches",
                  label: "My Coaches",
                  icon: Users,
                  description: "View your assigned coaches",
                },
                {
                  to: "/coaching/sessions",
                  label: "My Sessions",
                  icon: Calendar,
                  description: "View coaching session history",
                },
                {
                  to: "/coaching/notes",
                  label: "Notes",
                  icon: FileText,
                  description: "Review notes and action items",
                },
              ],
    },
    ...(user?.userType === "coach"
      ? [
          {
            id: "notes",
            label: "Notes & Actions",
            icon: FileText,
            description: "Track your progress",
            items: [
              {
                to: "/coach-dashboard?tab=notes",
                label: "Session Notes",
                icon: FileText,
                description: "Document coaching sessions",
              },
              {
                to: "/coach-dashboard?tab=actions",
                label: "Action Items",
                icon: Target,
                description: "Track follow-up actions",
              },
            ],
          },
        ]
      : []),
  ];

  // Add engagement management section for coaching companies
  if (user?.userType === "coaching_company") {
    sections.push({
      id: "engagements",
      label: "Engagements",
      icon: Handshake,
      description: "Manage client relationships",
      items: [
        {
          to: "/coaching-company/dashboard?tab=engagements",
          label: "Engagements",
          icon: Handshake,
          description: "Manage client engagements",
        },
        {
          to: "/coaching-company/dashboard?tab=clients",
          label: "Clients",
          icon: Users,
          description: "Manage client relationships",
        },
        {
          to: "/coaching-company/dashboard?tab=invoices",
          label: "Invoices",
          icon: Receipt,
          description: "Manage billing and invoices",
        },
      ],
    });
  }

  // Add avatar section if feature is enabled (but not for coaching companies)
  if (
    isFeatureLive(user.username, user.userType, true) &&
    user?.userType !== "coaching_company"
  ) {
    sections.push({
      id: "avatar",
      label: "AI Practice",
      icon: BrainCircuit,
      description: "Practice with AI coaching",
      badge: "Beta",
      items: [
        {
          to: "/avatar/practice",
          label: "AI Practice",
          icon: BrainCircuit,
          description: "Practice sessions with AI",
        },
        {
          to: "/avatar/results",
          label: "Results",
          icon: BookCheck,
          description: "View your practice results",
        },
      ],
    });
  }

  // Add settings section for learners
  if (user?.userType === "learner") {
    sections.push({
      id: "settings",
      label: "Settings",
      icon: Settings,
      description: "Profile & preferences",
      items: [
        {
          to: "/user-profile",
          label: "My Profile",
          icon: User,
          description: "Manage your profile information",
        },
        {
          to: "/learning-paths",
          label: "Learning Paths",
          icon: BookText,
          description: "Your learning journeys",
        },
        {
          to: "/development-plan",
          label: "Development Plan",
          icon: Target,
          description: "Track your growth objectives",
        },
        {
          to: "/skills",
          label: "Skills",
          icon: Award,
          description: "View your skill assessments",
        },
        {
          to: "/activities",
          label: "My Activities",
          icon: BarChart2,
          description: "Track all your learning activities",
        },
      ],
    });
  }

  return sections;
};

export default function ModernDashboardLayout({
  children,
  courseId,
  aiEnabled,
  onToggleAI,
  isToggling,
  navSections: customNavSections,
  initialActiveSection,
  activeItem,
  hideTopMenu,
  onTourClick,
}: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isPrimaryCollapsed, setIsPrimaryCollapsed] = useState(() => {
    const saved = localStorage.getItem("isPrimaryNavigationCollapsed");
    return saved ? JSON.parse(saved) : true;
  });
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Get navigation configuration
  const navSections = user?.isAdmin
    ? getAdminNavigationSections().map((section) => ({
        ...section,
        description: getEnhancedNavigationConfig(user).find(
          (s) => s.id === section.id,
        )?.description,
      }))
    : customNavSections || getEnhancedNavigationConfig(user);

  // Determine active section
  const getActiveSectionFromPath = (pathname: string): string => {
    if (pathname === "/" || pathname === "") return "dashboard";

    const searchParams = new URLSearchParams(location.search);
    const tabParam = searchParams.get("tab");

    if (tabParam) {
      if (
        tabParam === "clients" ||
        tabParam === "engagements" ||
        tabParam === "invoices" ||
        tabParam === "payment-gateways" ||
        tabParam === "setup"
      ) {
        return "engagements";
      }
      if (
        tabParam === "coachees" ||
        tabParam === "sessions" ||
        tabParam === "availability"
      ) {
        return "coaching";
      }
      if (
        tabParam === "assessments" ||
        tabParam === "content" ||
        tabParam === "learning-paths"
      ) {
        return "learning";
      }
      if (tabParam === "notes" || tabParam === "actions") {
        return "notes";
      }
      if (
        tabParam === "coaches" ||
        tabParam === "invitations" ||
        tabParam === "coachees"
      ) {
        return "coaches";
      }
      if (tabParam === "overview") {
        return "overview";
      }
      if (tabParam === "payment-gateways" || tabParam === "invoices") {
        return "financial";
      }
      if (tabParam === "micro" || tabParam === "360" || tabParam === "personality") {
        return "assessments";
      }
      return tabParam;
    }

    // Handle specific coaching routes first (before general admin routes)
    if (pathname.startsWith("/coaching/")) {
      return "coaching";
    }

    // Handle coaching company dashboard routes
    if (pathname.startsWith("/coaching-company/dashboard")) {
      return "overview";
    }

    // Handle coaching company detail pages (should use learning section)
    if (user?.userType === "coaching_company") {
      if (
        pathname.startsWith("/courses/") ||
        pathname.startsWith("/webinars/") ||
        pathname.startsWith("/assessments/") ||
        pathname.startsWith("/learning-paths/")
      ) {
        return "learning";
      }
    }

    // Handle admin-specific routes
    if (user?.isAdmin) {
      if (
        pathname.startsWith("/admin/dashboard") ||
        pathname === "/admin/dashboard"
      ) {
        return "dashboard";
      }
      if (
        pathname.startsWith("/admin/avatar") ||
        pathname === "/admin/avatar"
      ) {
        return "avatar";
      }
      if (
        pathname.startsWith("/courses") ||
        pathname.startsWith("/webinars") ||
        pathname.startsWith("/learning-paths")
      ) {
        return "learning";
      }
      if (
        pathname.startsWith("/assessments") ||
        pathname.startsWith("/development-plan")
      ) {
        return "development";
      }
      if (
        pathname.startsWith("/admin/employees") ||
        pathname.startsWith("/employee-cohorts")
      ) {
        return "people";
      }
      if (
        pathname.startsWith("/admin/reports") ||
        pathname.startsWith("/reports")
      ) {
        return "reports";
      }
      if (pathname.startsWith("/admin/engagement-management")) {
        return "engagement-management";
      }
    }

    // Handle other route patterns
    if (
      pathname === "/assessments" ||
      pathname.startsWith("/assessments?") ||
      pathname.startsWith("/my-assessments") ||
      pathname.startsWith("/assessment-analysis") ||
      pathname.startsWith("/360-assessments") ||
      pathname.startsWith("/external-assessments")
    ) {
      return "assessments";
    }
    if (pathname.startsWith("/micro-assessment")) {
      return "assessments";
    }
    if (
      pathname.startsWith("/courses") ||
      pathname.startsWith("/webinars")
    ) {
      return "learning";
    }
    // For learners, these pages are in the Settings section
    if (user?.userType === "learner") {
      if (
        pathname.startsWith("/user-profile") ||
        pathname.startsWith("/development-plan") ||
        pathname.startsWith("/learning-paths") ||
        pathname.startsWith("/skills") ||
        pathname.startsWith("/activities")
      ) {
        return "settings";
      }
    } else {
      // For other user types, keep in dashboard
      if (
        pathname.startsWith("/learning-paths") ||
        pathname.startsWith("/user-profile") ||
        pathname.startsWith("/development-plan")
      ) {
        return "dashboard";
      }
    }
    if (pathname.startsWith("/avatar/")) {
      return "avatar";
    }
    if (pathname.startsWith("/coaching/notes")) {
      return "coaching";
    }
    if (pathname.startsWith("/notes")) {
      return "notes";
    }

    for (const section of navSections) {
      if (
        section.items?.some(
          (item) =>
            pathname === item.to ||
            (item.to !== "/" && pathname.startsWith(item.to)),
        )
      ) {
        return section.id;
      }
    }

    return "dashboard";
  };

  const [activeSection, setActiveSection] = useState(() => {
    return initialActiveSection || getActiveSectionFromPath(location.pathname);
  });
  // const [currentSection, setCurrentSection] = useState([]);
  useEffect(() => {
    const newActiveSection = getActiveSectionFromPath(location.pathname);
    console.log(location.pathname, { newActiveSection });
    setActiveSection(newActiveSection);
  }, [location, user, navSections]);

  // Also listen to changes in initialActiveSection prop
  useEffect(() => {
    console.log({ initialActiveSection });
    if (initialActiveSection) {
      setActiveSection(initialActiveSection);
    }
  }, [initialActiveSection]);
  const currentSection = navSections.find((s) => s.id === activeSection);
  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex">
      {/* Mobile Navigation */}
      <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
        <SheetTrigger asChild className="lg:hidden fixed top-4 left-4 z-50">
          <Button variant="outline" size="sm" className="bg-white">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[300px] p-0">
          <MobileNavigation
            navSections={navSections}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            onClose={() => setIsMobileNavOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Primary Navigation (Left Sidebar) */}
      <div className="hidden lg:flex h-full flex-shrink-0">
        <PrimaryNavigation
          navSections={navSections}
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          isCollapsed={isPrimaryCollapsed}
          onTourClick={onTourClick}
          onToggleCollapse={() => {
            setIsPrimaryCollapsed((prev) => {
              const next = !prev;
              localStorage.setItem(
                "isPrimaryNavigationCollapsed",
                JSON.stringify(next),
              );
              return next;
            });
          }}
        />
      </div>

      {/* Secondary Navigation (Left Sidebar - Always visible when section has items) */}
      {currentSection?.items && currentSection?.items?.length > 0 && (
        <div className="hidden lg:flex h-full flex-shrink-0">
          <SecondaryNavigation
            currentSection={currentSection}
            isCollapsed={false}
            activeItem={activeItem}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="lg:hidden">
                <img
                  src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400"
                  alt="A3CEND"
                  className="h-8"
                />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {currentSection?.label || "Dashboard"}
                </h1>
                {currentSection?.description && (
                  <p className="text-sm text-slate-600 mt-1">
                    {currentSection.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search..."
                  className="pl-10 w-80 bg-slate-50 border-slate-200"
                />
              </div>
              <Button variant="ghost" size="sm" className="text-slate-600">
                <Bell className="h-5 w-5" />
              </Button>

              {/* User Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 ml-4 pl-4 border-l border-slate-200 h-auto py-2 hover:bg-slate-50">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.profilePicture} />
                      <AvatarFallback className="bg-[#fa6793] text-white text-sm">
                        {user?.firstName?.[0]}
                        {user?.lastName?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-sm text-left hidden sm:block">
                      <p className="font-medium text-gray-900">
                        {user?.firstName || user?.displayName || user?.username}
                      </p>
                      <p className="text-xs text-gray-500">{user?.email}</p>
                    </div>
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem 
                    onClick={() => navigate("/user-profile")}
                    className="cursor-pointer"
                  >
                    <User className="h-4 w-4 mr-2" />
                    My Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => navigate("/learning-paths")}
                    className="cursor-pointer"
                  >
                    <BookText className="h-4 w-4 mr-2" />
                    Learning Paths
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => navigate("/development-plan")}
                    className="cursor-pointer"
                  >
                    <Target className="h-4 w-4 mr-2" />
                    Development Plan
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => navigate("/skills")}
                    className="cursor-pointer"
                  >
                    <Award className="h-4 w-4 mr-2" />
                    Skills
                  </DropdownMenuItem>
                  {user?.userType === "learner" && (
                    <DropdownMenuItem 
                      onClick={() => navigate("/activities")}
                      className="cursor-pointer"
                    >
                      <BarChart2 className="h-4 w-4 mr-2" />
                      My Activities
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={() => {
                      logout();
                      navigate("/auth");
                    }}
                    className="cursor-pointer text-red-600 focus:text-red-600"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-auto min-h-0">
          {/* Main Content */}
          <main className="p-6">
            <div className="max-w-7xl mx-auto">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
