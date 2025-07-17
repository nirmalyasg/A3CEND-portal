import { ReactNode, useState, useEffect } from "react";
import { useAuth } from "../../hooks/use-auth";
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
  BrainCircuit,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../../components/ui/avatar";
import { Button } from "../../components/ui/button";
import { ScrollArea } from "../../components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "../../components/ui/sheet";
// Remove unused imports and duplicate queryClient instantiation - we'll use the one from useAuth
// import { useMutation } from "@tanstack/react-query";
// import { QueryClient } from "@tanstack/react-query";
// const queryClient = new QueryClient();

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
  coach?: boolean; // Add property for coach-only items
  items?: NavItem[];
  onClick?: () => void;
}

interface NavSection {
  id: string;
  label: string;
  icon: any;
  adminOnly?: boolean;
  coach?: boolean; // Add property for coach-only sections
  items: NavItem[];
}

// Section button component for top navigation
const SectionButton = ({
  section,
  isActive,
  onClick,
}: {
  section: NavSection;
  isActive: boolean;
  onClick: () => void;
}) => {
  return (
    <button
      onClick={onClick}
      className={`flex items-center px-3 py-2 mx-1 rounded-md ${
        isActive
          ? "bg-white text-primary font-semibold shadow-sm"
          : "text-white hover:bg-white/20"
      } ${!section.label ? "hidden" : ""}`}
    >
      {section?.icon && <section.icon className="h-4 w-4 mr-2" />}
      <span className="text-sm">{section.label}</span>
    </button>
  );
};

// Menu link component for sidebar navigation
const MenuLink = ({ item, depth = 0 }: { item: NavItem; depth?: number }) => {
  const location = useLocation();
  const isActive =
    location.pathname === item.to ||
    (item.to !== "/" && location.pathname.startsWith(item.to));

  return (
    <Link
      to={item.to}
      onClick={item.onClick}
      className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
        isActive
          ? "bg-primary/10 text-primary font-medium"
          : "text-gray-700 hover:bg-primary/5"
      }`}
      style={{
        paddingLeft: `${depth > 0 ? 16 + depth * 12 : 12}px`,
      }}
    >
      {item.icon && <item.icon className="h-4 w-4 flex-shrink-0" />}
      <span>{item.label}</span>
    </Link>
  );
};

// Mobile navigation component
const MobileNavigation = ({
  navSections,
  onClose,
}: {
  navSections: NavSection[];
  onClose: () => void;
}) => {
  return (
    <div className="py-6">
      <div className="px-6 mb-8">
        <Link to="/" className="cursor-pointer" onClick={onClose}>
          <div className="p-2 rounded-md inline-block">
            <Logo height={36} />
          </div>
        </Link>
      </div>
      <ScrollArea className="h-[calc(100vh-100px)]">
        <div className="space-y-8 px-6 pb-8">
          {navSections.map((section) => (
            <div key={section.id} className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2.5 mb-3">
                <div className="p-2 rounded-full bg-primary/10">
                  <section.icon className="h-4 w-4 text-primary" />
                </div>
                <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                  {section.label}
                </span>
              </h3>
              <div className="space-y-1.5 pl-2">
                {section.items.map((item) => (
                  <div key={item.to} onClick={onClose}>
                    <MenuLink item={item} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};
const getAvatarItems = () => {
  // // For coach users, only show My Dashboard
  // if (user?.userType === "coach") {
  //   return [{ to: "/", label: "My Dashboard", icon: Home }];
  // }

  const baseItems = [
    // { to: "/avatar/dashboard", label: "Avatar Simulator", icon: UserRound },
    // { to: "/avatar/progress", label: "progress", icon: ChartNoAxesCombined },
    { to: "/avatar/practice", label: "AI Practice", icon: BrainCircuit },
    { to: "/avatar/results", label: "Result", icon: BookCheck },
  ];

  return baseItems;
};
const avatarSection: NavSection = {
  id: "avatar",
  label: "Practice",
  icon: BrainCircuit,
  items: getAvatarItems(),
};
// Function to get navigation configuration based on user role
const getNavigationConfig = (user: any) => {
  // Create dashboard items based on user role
  const getDashboardItems = () => {
    // For coach users, only show My Dashboard
    if (user?.userType === "coach") {
      return [{ to: "/coach-dashboard", label: "My Dashboard", icon: Home }];
    }

    // For non-coach users, show profile and development plan
    const profileLink = {
      to: "/user-profile",
      label: "My Profile",
      icon: User,
    };

    const baseItems = [
      { to: "/", label: "My Dashboard", icon: Home },
      profileLink,
    ];

    // Add Development Plan only for non-admin users
    if (!user?.isAdmin) {
      baseItems.push({
        to: "/development-plan",
        label: "My Development Plan",
        icon: Target,
      });
    }

    return baseItems;
  };

  // Default navigation sections for regular users
  const dashboardSection: NavSection = {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    items: getDashboardItems(),
  };

  const learningSection: NavSection = {
    id: "learning",
    label: "Learning",
    icon: BookOpen,
    items: [
      { to: "/learning-paths", label: "Learning Paths", icon: BookText },
      { to: "/courses", label: "Content", icon: BookOpen },
      { to: "/webinars", label: "Webinars & Events", icon: Video },
    ],
  };

  const assessmentsSection: NavSection = {
    id: "assessments",
    label: "Assessments",
    icon: Award,
    items: [
      { to: "/my-assessments", label: "Assessments", icon: Award },
      {
        to: "/assessment-analysis",
        label: "Assessment Analysis",
        icon: BarChart2,
      },
    ],
  };

  const getNotesAndActionsSection = (user: any): NavSection => {
    // For coaches, use the coach dashboard routes
    if (user?.userType === "coach") {
      return {
        id: "notes",
        label: "Notes & Actions",
        icon: FileText,
        items: [
          { to: "/coach-dashboard?tab=notes", label: "Session Notes", icon: FileText },
          { to: "/coach-dashboard?tab=actions", label: "Action Items", icon: Target },
        ],
      };
    }
    
    // For learners, use the original notes route
    return {
      id: "notes",
      label: "Notes & Actions",
      icon: FileText,
      items: [
        { to: "/notes", label: "My Notes", icon: FileText },
      ],
    };
  };

  const sessionsSection: NavSection = {
    id: "sessions",
    label: "My Sessions",
    icon: Calendar,
    items: [
      {
        to: "/coaching/sessions",
        label: "My Coaching Sessions",
        icon: Calendar,
      },
    ],
  };

  const coachingSection: NavSection = {
    id: "coaching",
    label: "Coaching",
    icon: Headphones,
    items: [
      { to: "/coaching/coaches", label: "Available Coaches", icon: Users },
      { to: "/coaching/sessions", label: "My Sessions", icon: Calendar },
    ],
  };

  let navSections = [dashboardSection];
  const isAvatarAllowed = isFeatureLive(user.username, user.userType, true);
  // Add appropriate sections based on user role
  if (user?.userType === "learner" || !user?.userType) {
    navSections = [
      dashboardSection,
      learningSection,
      assessmentsSection,
      coachingSection,
      getNotesAndActionsSection(user),
    ];
    if (isAvatarAllowed) {
      navSections.push(avatarSection);
    }
  } else if (user?.userType === "coach") {
    navSections = [
      dashboardSection,
      {
        id: "learning",
        label: "Learning",
        icon: BookOpen,
        items: [
          { to: "/assessments", label: "Assessments", icon: Award },
          { to: "/courses", label: "Content", icon: BookOpen },
        ],
      },
      {
        id: "coaching",
        label: "Coaching",
        icon: Headphones,
        items: [
          { to: "/coach-dashboard?tab=coachees", label: "My Coachees", icon: Users },
          { to: "/coach-dashboard?tab=sessions", label: "Sessions", icon: Calendar },
          { to: "/coach-dashboard?tab=availability", label: "Availability", icon: Clock },
        ],
      },
      getNotesAndActionsSection(user),
    ];
  }

  return navSections;
};

export default function DashboardLayout({
  children,
  courseId,
  aiEnabled,
  onToggleAI,
  isToggling,
  navSections: customNavSections,
  initialActiveSection,
  activeItem,
  hideTopMenu,
}: DashboardLayoutProps) {
  const { user, logout, logoutMutation } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Get navigation configuration based on user role
  // For admin users, always use the consistent admin navigation regardless of customNavSections
  const navSections = user?.isAdmin
    ? getAdminNavigationSections()
    : customNavSections || getNavigationConfig(user);
  
  // Debug logging to see what sections are being generated
  console.log("navSections for user:", user?.userType, navSections);
  if (user?.userType === "admin") {
    navSections.push(avatarSection);
  }
  // Determine active section based on current path
  const getActiveSectionFromPath = (pathname: string): string => {
    // Special handling for root path - always assign to dashboard
    if (pathname === "/" || pathname === "") return "dashboard";

    // Safeguard against undefined path
    if (!pathname) return "dashboard";

    // Special handling for assessment assignment pages - always highlight assessments tab
    if (pathname.startsWith("/assessment-assignments/")) return "assessments";

    // For coach users, ensure consistent navigation when viewing coaching sessions
    // Modified to not override the initialActiveSection for coaching/sessions paths
    if (
      (pathname.startsWith("/coaching/profile/") ||
        pathname.startsWith("/coaching/schedule/")) &&
      !pathname.startsWith("/coaching/sessions/")
    )
      return "coaching";

    // Special handling for the coach dashboard - check tab parameter for engagement management
    if (
      pathname === "/coach-dashboard" ||
      pathname.startsWith("/coach-dashboard?")
    ) {
      // Check if this is an engagement management tab
      const urlSearchParams = new URLSearchParams(pathname.split('?')[1] || '');
      const tab = urlSearchParams.get('tab');
      
      // For engagement management tabs, return "engagements" section
      if (tab === 'clients' || tab === 'engagements' || tab === 'invoices') {
        return "engagements";
      }
      
      // For coaching tabs, return "coaching" section
      if (tab === 'coachees' || tab === 'sessions' || tab === 'availability') {
        return "coaching";
      }
      
      // For learning tabs, return "learning" section
      if (tab === 'assessments' || tab === 'content') {
        return "learning";
      }
      
      // For notes and actions tabs, return "notes" section
      if (tab === 'notes' || tab === 'actions') {
        return "notes";
      }
      
      // For other tabs, return "dashboard"
      return "dashboard";
    }
    if (
      pathname.startsWith("/avatar") ||
      pathname.startsWith("/coach-dashboard?tab=avatar")
    ) {
      return "avatar";
    }

    console.log("navSections", navSections);
    for (const section of navSections) {
      if (
        section.items &&
        section.items.some((item) => {
          // Check if the current path matches this item
          const matchesItem = pathname === item.to;

          // Check if the current path is a child of this item (only if item.to is not root '/')
          const isChildOfItem = item.to !== "/" && pathname.startsWith(item.to);

          // Check for nested subItems match
          const hasMatchingSubItem =
            item.items &&
            item.items.some(
              (subItem) =>
                pathname === subItem.to ||
                (subItem.to !== "/" && pathname.startsWith(subItem.to)),
            );
          console.log({matchesItem,isChildOfItem,hasMatchingSubItem})
          return matchesItem || isChildOfItem || hasMatchingSubItem;
        })
      ) {
        console.log({section})
        return section.id;
      }
    }

    return "dashboard"; // Default to dashboard if no match found
  };

  // Initialize activeSection, prioritizing URL parameters, then initialActiveSection, then path detection
  const [activeSection, setActiveSection] = useState(() => {
    // First check for tab parameter in URL (highest priority)
    const searchParams = new URLSearchParams(location.search);
    const tabParam = searchParams.get("tab");
    if (tabParam) {
      // For engagement management tabs, map to "engagements" section
      if (tabParam === 'clients' || tabParam === 'engagements' || tabParam === 'invoices') {
        return "engagements";
      }
      // For coaching tabs, map to "coaching" section
      if (tabParam === 'coachees' || tabParam === 'sessions' || tabParam === 'availability') {
        return "coaching";
      }
      
      // For learning tabs, map to "learning" section
      if (tabParam === 'assessments' || tabParam === 'content') {
        return "learning";
      }
      // For notes and actions tabs, map to "notes" section
      if (tabParam === 'notes' || tabParam === 'actions') {
        return "notes";
      }
      return tabParam;
    }

    // Always default to dashboard section if at root path
    if (location.pathname === "/" || initialActiveSection === "dashboard") {
      return "dashboard";
    }

    // Special case for coaches: For session routes, prioritize initialActiveSection
    if (
      user?.userType === "coach" &&
      initialActiveSection &&
      (location.pathname.startsWith("/coaching/sessions/") ||
        location.pathname.startsWith("/coaching-session-details/") ||
        location.pathname.includes("/meeting"))
    ) {
      return initialActiveSection;
    }

    // Fall back to initialActiveSection or path detection
    return initialActiveSection || getActiveSectionFromPath(location.pathname);
  });

  // Update active section when route changes
  useEffect(() => {
    // Check for tab URL parameter first on all pages
    const searchParams = new URLSearchParams(location.search);
    const tabParam = searchParams.get("tab");

    // If a tab parameter exists in the URL, use it (highest priority)
    if (tabParam) {
      // For engagement management tabs, map to "engagements" section
      if (tabParam === 'clients' || tabParam === 'engagements' || tabParam === 'invoices') {
        setActiveSection("engagements");
      } 
      // For coaching tabs, map to "coaching" section
      else if (tabParam === 'coachees' || tabParam === 'sessions' || tabParam === 'availability') {
        setActiveSection("coaching");
      }
      // For learning tabs, map to "learning" section
      else if (tabParam === 'assessments' || tabParam === 'content') {
        setActiveSection("learning");
      }
      // For notes and actions tabs, map to "notes" section
      else if (tabParam === 'notes' || tabParam === 'actions') {
        setActiveSection("notes");
      } else {
        setActiveSection(tabParam);
      }
      return;
    }

    // For coach users viewing coaching sessions, always use initialActiveSection when available
    // This applies to pages that don't have a tab parameter
    if (
      user?.userType === "coach" &&
      initialActiveSection &&
      (location.pathname.startsWith("/coaching/sessions/") ||
        location.pathname.startsWith("/coaching-session-details/") ||
        location.pathname.includes("/meeting"))
    ) {
      setActiveSection(initialActiveSection);
      return;
    }

    // Special handling for root path - always set to dashboard
    if (location.pathname === "/") {
      setActiveSection("dashboard");
      return;
    }
  }, [location.search, location.pathname, user?.userType, initialActiveSection]);

  // Update active section when initialActiveSection prop changes
  useEffect(() => {
    if (initialActiveSection && initialActiveSection !== activeSection) {
      setActiveSection(initialActiveSection);
    }

    // Check if we're navigating to any dashboard menu item
    const dashboardLinks = ["/user-profile", "/dashboard"];
    if (dashboardLinks.some((link) => location.pathname === link)) {
      setActiveSection("dashboard");
      return;
    }

    // Special case for assessment assignment pages - always highlight assessments tab
    if (location.pathname.startsWith("/assessment-assignments/")) {
      setActiveSection("assessments");
      return;
    }

    // Special case for coach dashboard without a tab parameter
    if (
      location.pathname === "/coach-dashboard" ||
      location.pathname.startsWith("/coach-dashboard?")
    ) {
      // Default to "coachees" for the coach dashboard if no tab param
      setActiveSection("dashboard");
      return;
    }

    // Otherwise use path detection for other sections
    const detectedSection = getActiveSectionFromPath(location.pathname);
    setActiveSection(detectedSection);
  }, [location, user, initialActiveSection]);

  // Use the standardized logout function from useAuth hook
  const handleLogout = () => {
    logout();
    // Redirect will be handled in the useAuth hook via sessionStorage
    navigate("/auth");
  };

  // Create dashboard items based on user role
  const getDashboardItems = () => {
    // For coach users, only show My Dashboard
    if (user?.userType === "coach") {
      return [{ to: "/coach-dashboard?tab=dashboard", label: "My Dashboard", icon: Home }];
    }

    // For non-coach users, show profile and development plan
    const profileLink = {
      to: "/user-profile",
      label: "My Profile",
      icon: User,
    };

    const baseItems = [
      { to: "/", label: "My Dashboard", icon: Home },
      profileLink,
    ];

    // Add Development Plan only for non-admin users
    if (!user?.isAdmin) {
      baseItems.push({
        to: "/development-plan",
        label: "My Development Plan",
        icon: Target,
      });
    }

    return baseItems;
  };

  const defaultDashboardSection = {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    items: getDashboardItems(),
  };

  // Get the tab from URL query parameters if exists - this overrides initialActiveSection
  const searchParams = new URLSearchParams(location.search);
  const tabFromUrl = searchParams.get("tab");

  // Use URL parameter or fall back to activeSection state
  let effectiveActiveSection = tabFromUrl || activeSection;
  
  // Map engagement-related tabs to "engagements" section for navigation
  if (effectiveActiveSection === 'clients' || effectiveActiveSection === 'invoices') {
    effectiveActiveSection = 'engagements';
  }
  
  // Map coaching-related tabs to "coaching" section for navigation
  if (effectiveActiveSection === 'coachees' || effectiveActiveSection === 'sessions' || effectiveActiveSection === 'availability') {
    effectiveActiveSection = 'coaching';
  }
  
  // Map learning-related tabs to "learning" section for navigation
  if (effectiveActiveSection === 'assessments' || effectiveActiveSection === 'content') {
    effectiveActiveSection = 'learning';
  }
  
  // Map notes-related tabs to "notes" section for navigation
  if (effectiveActiveSection === 'notes' || effectiveActiveSection === 'actions') {
    effectiveActiveSection = 'notes';
  }
  // Get current active section
  // If effectiveActiveSection is 'dashboard', always use the default dashboard section
  // This guarantees the dashboard menu is always available
  let currentSection;
  if (effectiveActiveSection === "dashboard") {
    currentSection = defaultDashboardSection;
  } else {
    // For other sections, try to find them in the navSections array
    currentSection =
      navSections.find((section) => section.id === effectiveActiveSection) ||
      defaultDashboardSection;
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-primary/5 to-white">
      {/* Top Header Bar - Only show if hideTopMenu is not true */}
      {!hideTopMenu && (
        <header className="h-20 sticky top-0 z-50 bg-[#04aac4] text-white shadow-sm">
          <div className="flex items-center justify-between h-full max-w-[1400px] mx-auto px-6 py-3">
            {/* Left side - Logo and mobile menu */}
            <div className="flex items-center">
              {/* Mobile Navigation Menu */}
              <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
                <SheetTrigger asChild className="lg:hidden">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mr-2 text-white hover:text-white/80 hover:bg-primary-dark"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-[300px] p-0 border-r-gray-100"
                >
                  <MobileNavigation
                    navSections={navSections}
                    onClose={() => setIsMobileNavOpen(false)}
                  />
                </SheetContent>
              </Sheet>

              {/* Logo is shown in the left area */}
              <div className="pl-1 flex items-center">
                <img
                  src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400"
                  alt="A3CEND"
                  className="h-8"
                />
              </div>
            </div>

            {/* Center - Logo and Main Navigation Tabs */}
            <nav className="hidden md:flex items-center absolute left-1/2 transform -translate-x-1/2">
              {/* A3CEND Text */}

              {/* Dashboard button always first and guaranteed to be visible */}
              <SectionButton
                key="dashboard"
                section={{
                  id: "dashboard",
                  label: "Dashboard",
                  icon: Home,
                  items: getDashboardItems(),
                }}
                isActive={effectiveActiveSection === "dashboard"}
                onClick={() => {
                  // Update both state and URL with the dashboard section
                  setActiveSection("dashboard");

                  // Update URL query parameter
                  const newSearchParams = new URLSearchParams(location.search);
                  newSearchParams.set("tab", "dashboard");

                  // For custom navigation, check if the dashboard item has an onClick handler
                  const firstItem = navSections.find(
                    (s) => s.id === "dashboard",
                  )?.items[0];
                  if (firstItem?.onClick) {
                    firstItem.onClick();
                  } else {
                    // Navigate with the updated query parameter
                    navigate(`/?${newSearchParams.toString()}`);
                  }
                }}
              />

              {/* Other section buttons */}
              {navSections
                .filter((section) => section.id !== "dashboard")
                .map((section) => (
                  <SectionButton
                    key={section.id}
                    section={section}
                    isActive={effectiveActiveSection === section.id}
                    onClick={() => {
                      // Update both state and URL with the section ID
                      setActiveSection(section.id);

                      // Special handling for engagement section - these are separate pages
                      if (section.id === "engagements") {
                        // Navigate to engagements page
                        navigate("/coach/engagements");
                        return;
                      }

                      // For other sections, navigate to coach dashboard with appropriate tab
                      if (section.items && section.items.length > 0) {
                        const firstItem = section.items[0];
                        
                        // If the first item has an onClick handler, use that
                        if (firstItem.onClick) {
                          firstItem.onClick();
                        } else {
                          // Navigate to the first item's URL
                          navigate(firstItem.to);
                        }
                      }
                    }}
                  />
                ))}
            </nav>

            {/* Right side - User Profile and Logout */}
            <div className="flex items-center">
              {/* User profile and logout if user is logged in */}
              {user && (
                <div className="flex items-center">
                  <div className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-primary-dark transition-colors">
                    <Avatar className="h-9 w-9 ring-1 ring-white/20">
                      <AvatarImage src={user.profileImage || undefined} />
                      <AvatarFallback className="bg-white text-primary">
                        {user.displayName?.[0] || user.username[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="md:flex flex-col">
                      <span className="text-sm font-medium leading-none text-white">
                        {user.displayName || user.username}
                      </span>
                      <span className="text-xs text-white/80 mt-1">
                        {user.isAdmin
                          ? "Administrator"
                          : user.userType === "coach"
                            ? "Coach"
                            : "Learner"}
                      </span>
                      <Button
                        onClick={handleLogout}
                        variant="ghost"
                        size="sm"
                        className="mt-1 text-xs text-white hover:text-white hover:bg-primary-dark h-6 px-2 py-0"
                        disabled={logoutMutation?.isPending}
                      >
                        {logoutMutation?.isPending ? (
                          <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                        ) : (
                          <LogOut className="mr-1 h-3 w-3" />
                        )}
                        <span>Logout</span>
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Main Content Area with Sidebar and Content */}
      <div
        className={`flex max-w-[1400px] mx-auto ${hideTopMenu ? "min-h-screen" : "min-h-[calc(100vh-5rem)]"}`}
      >
        {/* Sidebar Navigation with Blue Color Scheme and subtle pink accent */}
        <aside className="hidden lg:block w-64 border-r pt-10 bg-gradient-to-b from-white to-primary/10">
          {currentSection && (
            <div className="px-6 space-y-6">
              <ScrollArea className="h-[calc(100vh-100px)]">
                <div className="pr-4 pb-10 space-y-2 mt-2">
                  {currentSection.items.map((item) => (
                    <MenuLink key={item.to} item={item} />
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8 bg-gradient-to-br from-white to-primary/5 overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}

interface DashboardLayoutProps {
  children: ReactNode;
  courseId?: string;
  aiEnabled?: boolean;
  onToggleAI?: (enabled: boolean) => void;
  isToggling?: boolean;
  navSections?: NavSection[];
  // Add prop to directly control the active section
  initialActiveSection?: string;
  // Add activeItem prop for the assessment analysis page
  activeItem?: string;
  // Add prop to hide the top navigation menu
  hideTopMenu?: boolean;
}
