import { ReactNode, useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation, useNavigate } from "react-router-dom";

// Define the logo as a base64 data URL to ensure it's always available
const a3cendLogo = "data:image/png;base64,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";
import {
  Home,
  BookOpen,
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
  RouteIcon,
  Briefcase,
  Brain,
  LogOut,
  BookText,
  Menu,
  ImageOff,
  Calendar,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  FileText,
  Info,
  LifeBuoy,
  Trophy,
  Database,
  UserCog,
  PanelRight,
  User,
  Mail,
  Search,
  Target,
  CheckSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Define the navigation item interface for better type safety
interface NavItem {
  to: string;
  label: string;
  icon: any;
  adminOnly?: boolean;
  coach?: boolean;  // Add property for coach-only items
  items?: NavItem[];
  onClick?: () => void;
}

// Define the navigation section interface
interface NavSection {
  id: string;
  label: string;
  icon: any;
  adminOnly?: boolean;
  coach?: boolean;  // Add property for coach-only sections
  items: NavItem[];
}

const getNavigationConfig = (user: any): NavSection[] => {
  const isAdmin = user?.isAdmin || false;
  // Define all possible navigation sections
  
  // Dashboard section - Combined Home dashboard and Profile
  const dashboardSection: NavSection = {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    items: [
      { to: "/", label: "My Dashboard", icon: Home },
      { to: "/user-profile", label: "Profile", icon: User },
      { to: "/skill-analytics", label: "Analytics", icon: BarChart2, adminOnly: true }
    ]
  };
  
  // Learning section - Courses, Learning Paths, and Webinars
  const learningSection: NavSection = {
    id: "learning",
    label: "Learning",
    icon: BookOpen,
    items: [
      { 
        to: "/courses", 
        label: "Content", 
        icon: BookOpen,
      },
      { 
        to: "/learning-paths", 
        label: "Learning Paths", 
        icon: RouteIcon
      },
      { 
        to: "/webinars", 
        label: "Webinars", 
        icon: Video
      }
    ]
  };
  
  // Development section - Assessments, Development Plan
  const developmentSection: NavSection = {
    id: "development",
    label: "Development",
    icon: Trophy,
    items: [
      { to: "/assessments", label: "Assessments", icon: Award },
      { to: "/development-plan", label: "Development Plan", icon: Target },
      { to: "/assessment-analysis", label: "Assessment Analysis", icon: BarChart2 }
    ]
  };
  
  // Notes & Actions section
  // Notes & Actions section - creates the appropriate section based on user type
  const getNotesAndActionsSection = (user: any): NavSection => ({
    id: "notes-actions",
    label: "Notes & Actions", 
    icon: CheckSquare,
    items: [
      { 
        to: user?.userType === 'coach' ? "/coach-dashboard?tab=notes" : "/coaching/notes-and-actions", 
        label: "Notes & Actions", 
        icon: CheckSquare 
      }
    ]
  });
  
  // Combined Sessions section for coaches - includes Availability and Notes & Actions
  const sessionsSection: NavSection = {
    id: "sessions",
    label: "Sessions",
    icon: Calendar,
    coach: true,
    items: [
      { to: "/coach-dashboard?tab=sessions", label: "Upcoming Sessions", icon: Calendar, coach: true },
      { to: "/coach-dashboard?tab=notes", label: "Notes & Actions", icon: CheckSquare, coach: true },
      { to: "/coach-dashboard?tab=availability", label: "Manage Availability", icon: CalendarDays, coach: true },
      { to: "/coaching/clients", label: "My Clients", icon: Users, coach: true }
    ]
  };

  // Coaching section for all users with different options based on role
  const coachingSection: NavSection = {
    id: "coaching",
    label: "Coaching",
    icon: Headphones,
    items: [
      // Items for all users
      { to: "/coaching/sessions", label: "My Coaching Sessions", icon: Calendar },
      { to: "/coaching/notes-and-actions", label: "Notes & Actions", icon: CheckSquare },
      { to: "/coaching", label: "Find Coaches", icon: Users2 },
      // Items only visible for coaches but not in the main navigation (moved to Sessions section)
      { to: "/coach-dashboard?tab=dashboard", label: "Coach Dashboard", icon: Home, coach: true }
    ]
  };
  
  // NOTE: Skills framework has been moved to the Configuration section per client request
  
  // People management section - User and employee management
  const peopleSection: NavSection = {
    id: "people",
    label: "People",
    icon: Users2,
    adminOnly: true,
    items: [
      { to: "/admin/employees", label: "Employees", icon: UserCog, adminOnly: true },
      { to: "/employee-cohorts", label: "Employee Cohorts", icon: Users, adminOnly: true }, 
      { to: "/admin/roles", label: "Roles", icon: Briefcase, adminOnly: true },
      { to: "/coaching-admin", label: "Coaches", icon: Headphones, adminOnly: true },
      { to: "/coaching/cohorts", label: "Coach Cohorts", icon: Users, adminOnly: true }
    ]
  };
  
  // System configuration section for admins only (includes Skills Framework)
  const configSection: NavSection = {
    id: "configuration",
    label: "Configuration",
    icon: Settings,
    adminOnly: true,
    items: [
      { to: "/teams-config", label: "Teams Integration", icon: Calendar },
      { to: "/email-test", label: "Email Configuration", icon: Mail },
      { to: "/skill-framework", label: "Skill Framework", icon: Network, adminOnly: true },
      { to: "/skill-management", label: "Skill Management", icon: Settings, adminOnly: true },
      { to: "/lominger-import", label: "Lominger Import", icon: Database, adminOnly: true }
    ]
  };
  
  // Content Management section for administrators
  const contentManagementSection: NavSection = {
    id: "content-management",
    label: "Content Management",
    icon: FileText,
    adminOnly: true,
    items: [
      { to: "/courses", label: "Manage Courses", icon: BookOpen, adminOnly: true },
      { to: "/webinars", label: "Manage Webinars", icon: Video, adminOnly: true },
      { to: "/course-enrollments", label: "Course Enrollments", icon: Users, adminOnly: true },
      { to: "/webinar-enrollments", label: "Webinar Enrollments", icon: Users, adminOnly: true }
    ]
  };

  // Create the navigation array based on user role
  let navSections = [
    dashboardSection
  ];
  
  // Add the Sessions section for coaches right after Dashboard
  if (user?.userType === 'coach') {
    navSections.push(sessionsSection);
  }
  
  // Add other sections
  navSections.push(
    learningSection,
    developmentSection
  );
  
  // Notes & Actions is now included in Coaching section for all users
  // We no longer need to add a separate section
  
  // Add coaching section for all users (both learners and coaches)
  navSections.push(coachingSection);
  
  // Add admin sections for admin users
  if (isAdmin) {
    navSections.push(contentManagementSection, peopleSection, configSection);
  }
  
  // Ensure dashboard section is always included
  if (!navSections.some(section => section.id === 'dashboard')) {
    navSections.unshift(dashboardSection);
  }
  
  // Filter out admin-only items for non-admin users, and filter coach-only items for non-coaches
  return navSections.map(section => {
    // Skip admin-only sections for non-admin users
    if (!isAdmin && section.adminOnly) {
      return null;
    }
    
    // Skip coach-only sections for non-coach users
    if (section.coach && user?.userType !== 'coach') {
      return null;
    }
    
    return {
      ...section,
      items: section.items.filter(item => {
        // Check coach-only items
        if (item.coach) {
          return user?.userType === 'coach';
        }
        
        // If item has adminOnly: false, only show for non-admin users
        if (item.adminOnly === false) {
          return !isAdmin;
        }
        // Otherwise, if it's adminOnly: true, only show for admin users
        return !item.adminOnly || isAdmin;
      }).map(item => {
        if (item.items) {
          return {
            ...item,
            items: item.items.filter(subItem => {
              // Check coach-only items for nested items
              if (subItem.coach) {
                return user?.userType === 'coach';
              }
              
              // Apply the admin logic to nested items
              if (subItem.adminOnly === false) {
                return !isAdmin;
              }
              return !subItem.adminOnly || isAdmin;
            })
          };
        }
        return item;
      })
    };
  }).filter(Boolean) as NavSection[];
};

// Logo component has been replaced with the official A3CEND logo image

// Main navigation menu item component
const MenuLink = ({ item, depth = 0 }: { item: NavItem; depth?: number }) => {
  const location = useLocation();
  
  // More precise active check to avoid highlighting parent paths for specific children
  const isActive = location.pathname === item.to || 
                  (item.to !== '/' && 
                   // For /coaching and /coaching/sessions, be more strict
                   (item.to === '/coaching' ? 
                      location.pathname === '/coaching' : 
                      location.pathname.startsWith(item.to)));
  
  const hasSubItems = item.items && item.items.length > 0;
  const [isOpen, setIsOpen] = useState(isActive);
  
  // Expand the menu if a child item is active
  useEffect(() => {
    if (hasSubItems && item.items?.some(subItem => 
      location.pathname === subItem.to || 
      (subItem.to !== '/' && location.pathname.startsWith(subItem.to))
    )) {
      setIsOpen(true);
    }
  }, [location, hasSubItems, item.items]);
  
  if (hasSubItems) {
    return (
      <Collapsible
        open={isOpen}
        onOpenChange={setIsOpen}
        className={cn(
          "w-full",
          depth > 0 && "ml-3"
        )}
      >
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-between px-3 py-2 rounded-md transition-colors",
              isActive 
                ? "text-[#FF8BA8] bg-white font-medium" 
                : "text-gray-700 hover:text-[#FF8BA8] hover:bg-white"
            )}
          >
            <div className="flex items-center gap-2.5">
              <item.icon className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-500")} />
              <span className="text-sm">{item.label}</span>
            </div>
            {isOpen ? 
              <ChevronDown className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-400")} /> : 
              <ChevronRight className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-400")} />
            }
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-1 space-y-1 pl-2">
          {item.items?.map((subItem) => (
            <MenuLink key={subItem.to} item={subItem} depth={depth + 1} />
          ))}
        </CollapsibleContent>
      </Collapsible>
    );
  }
  
  // If onClick is provided, use a button instead of a link
  if (item.onClick) {
    return (
      <button
        onClick={item.onClick}
        className={cn(
          "flex items-center gap-2.5 w-full text-left py-2 px-3 rounded-md transition-colors",
          isActive
            ? "text-[#FF8BA8] bg-white font-medium"
            : "text-gray-700 hover:text-[#FF8BA8] hover:bg-white",
          depth > 0 && "ml-3"
        )}
      >
        <item.icon className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-500")} />
        <span className="text-sm">{item.label}</span>
      </button>
    );
  }

  // Otherwise use a regular link
  return (
    <Link
      to={item.to}
      className={cn(
        "flex items-center gap-2.5 py-2 px-3 rounded-md transition-colors",
        isActive
            ? "text-[#FF8BA8] bg-white font-medium"
            : "text-gray-700 hover:text-[#FF8BA8] hover:bg-white",
        depth > 0 && "ml-3"
      )}
    >
      <item.icon className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-500")} />
      <span className="text-sm">{item.label}</span>
    </Link>
  );
};

// Section button for horizontal navigation
const SectionButton = ({ 
  section, 
  isActive, 
  onClick 
}: { 
  section: NavSection; 
  isActive: boolean; 
  onClick: () => void; 
}) => {
  return (
    <Button
      variant="ghost"
      className={cn(
        "relative flex items-center gap-2 px-5 py-2 text-sm transition-all duration-200",
        isActive
          ? "text-[#FF8BA8] font-medium"
          : "text-gray-500 hover:text-[#FF8BA8]"
      )}
      onClick={onClick}
    >
      <section.icon className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-400")} />
      <span>{section.label}</span>
      {isActive && (
        <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#FF8BA8]" />
      )}
    </Button>
  );
};

// Mobile navigation menu component
const MobileNavigation = ({ 
  navSections, 
  onClose 
}: { 
  navSections: NavSection[]; 
  onClose: () => void; 
}) => {
  return (
    <div className="py-6">
      <div className="px-6 mb-8">
        <Link to="/" className="cursor-pointer" onClick={onClose}>
          <div className="p-2 rounded-md inline-block">
            <img src={a3cendLogo} alt="A3CEND" className="h-9" />
          </div>
        </Link>
      </div>
      <ScrollArea className="h-[calc(100vh-100px)]">
        <div className="space-y-8 px-6 pb-8">
          {navSections.map((section) => (
            <div key={section.id} className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2.5 mb-3">
                <div className="p-2 rounded-full bg-[#FF8BA8]/10">
                  <section.icon className="h-4 w-4 text-[#FF8BA8]" />
                </div>
                <span className="bg-gradient-to-r from-[#FF8BA8] to-[#FFA3B5] bg-clip-text text-transparent">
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

export default function DashboardLayout({
  children,
  courseId,
  aiEnabled,
  onToggleAI,
  isToggling,
  navSections: customNavSections,
  initialActiveSection,
  hideTopMenu
}: DashboardLayoutProps) {
  const { user, logoutMutation } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  
  // Get navigation configuration based on user role or use the provided custom sections
  const navSections = customNavSections || getNavigationConfig(user);
  
  // Determine active section based on current path
  const getActiveSectionFromPath = (pathname: string): string => {
    // Special handling for root path - always assign to dashboard
    if (pathname === '/' || pathname === '') return "dashboard";
    
    // Safeguard against undefined path
    if (!pathname) return "dashboard";
    
    for (const section of navSections) {
      if (section.items && section.items.some(item => {
        // Check if the current path matches this item
        const matchesItem = pathname === item.to;
        
        // Check if the current path is a child of this item (only if item.to is not root '/')
        const isChildOfItem = item.to !== '/' && pathname.startsWith(item.to);
        
        // Check for nested subItems match
        const hasMatchingSubItem = item.items && item.items.some(subItem => 
          pathname === subItem.to || (subItem.to !== '/' && pathname.startsWith(subItem.to))
        );
        
        return matchesItem || isChildOfItem || hasMatchingSubItem;
      })) {
        return section.id;
      }
    }
    
    return "dashboard"; // Default to dashboard if no match found
  };
  
  // If initialActiveSection is provided, use it; otherwise, determine from the path
  const [activeSection, setActiveSection] = useState(() => {
    // Always default to dashboard section if at root path
    if (location.pathname === '/' || initialActiveSection === 'dashboard') {
      return 'dashboard';
    }
    return initialActiveSection || getActiveSectionFromPath(location.pathname);
  });
  
  // Update active section when route changes
  useEffect(() => {
    // Special handling for root path - always set to dashboard
    if (location.pathname === '/') {
      setActiveSection('dashboard');
      return;
    }
    
    // Check if we're navigating to any dashboard menu item
    const dashboardLinks = ['/user-profile', '/dashboard'];
    if (dashboardLinks.some(link => location.pathname === link)) {
      setActiveSection('dashboard');
      return;
    }
    
    // Otherwise use path detection for other sections
    const detectedSection = getActiveSectionFromPath(location.pathname);
    setActiveSection(detectedSection);
  }, [location]);
  
  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      navigate('/auth');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };
  
  // Create a default dashboard section that's always available
  const defaultDashboardSection = {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    items: [
      { to: "/", label: "My Dashboard", icon: Home }
    ]
  };
  
  // Get current active section
  // If activeSection is 'dashboard', always use the default dashboard section
  // This guarantees the dashboard menu is always available
  let currentSection;
  if (activeSection === 'dashboard') {
    currentSection = defaultDashboardSection;
  } else {
    // For other sections, try to find them in the navSections array
    currentSection = navSections.find(section => section.id === activeSection) || defaultDashboardSection;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-[#FF8BA8]/5 to-white">
      {/* Top Header Bar - Only show if hideTopMenu is not true */}
      {!hideTopMenu && (
        <header className="h-20 sticky top-0 z-50 bg-white shadow-sm border-b border-gray-100">
          <div className="flex items-center justify-between h-full max-w-[1400px] mx-auto px-6 py-3">
            {/* Left side - Logo and mobile menu */}
            <div className="flex items-center">
              {/* Mobile Navigation Menu */}
              <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
                <SheetTrigger asChild className="lg:hidden">
                  <Button variant="ghost" size="icon" className="mr-2 text-gray-500 hover:text-[#00A0B0] hover:bg-transparent">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px] p-0 border-r-gray-100">
                  <MobileNavigation 
                    navSections={navSections} 
                    onClose={() => setIsMobileNavOpen(false)} 
                  />
                </SheetContent>
              </Sheet>
              
              {/* A3CEND Logo */}
              <Link to="/" className="flex items-center">
                <div className="h-8 pl-1">
                  <img src={a3cendLogo} alt="A3CEND" className="h-full" />
                </div>
              </Link>
            </div>

            {/* Center - Main Navigation Tabs */}
            <nav className="hidden md:flex items-center absolute left-1/2 transform -translate-x-1/2">
              {/* Dashboard button always first and guaranteed to be visible */}
              <SectionButton
                key="dashboard"
                section={{
                  id: "dashboard",
                  label: "Dashboard",
                  icon: Home,
                  items: [
                    { to: "/", label: "My Dashboard", icon: Home }
                  ]
                }}
                isActive={activeSection === "dashboard"}
                onClick={() => {
                  setActiveSection("dashboard");
                  // For custom navigation, check if the dashboard item has an onClick handler
                  const firstItem = navSections.find(s => s.id === "dashboard")?.items[0];
                  if (firstItem && firstItem.onClick) {
                    firstItem.onClick();
                  } else {
                    navigate("/");
                  }
                }}
              />
              
              {/* Other section buttons */}
              {navSections.filter(section => section.id !== "dashboard").map(section => (
                <SectionButton
                  key={section.id}
                  section={section}
                  isActive={activeSection === section.id}
                  onClick={() => {
                    setActiveSection(section.id);
                    // If the first item has an onClick handler, use that instead of navigating
                    if (section.items && section.items.length > 0) {
                      if (section.items[0].onClick) {
                        section.items[0].onClick();
                      } else {
                        navigate(section.items[0].to);
                      }
                    }
                  }}
                />
              ))}
            </nav>

            {/* Right side - User Profile and Logout */}
            {user && (
              <div className="flex items-center">
                <div className="flex flex-col">
                  <div className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                    <Avatar className="h-9 w-9 ring-1 ring-gray-100">
                      <AvatarImage src={user.profileImage || undefined} />
                      <AvatarFallback className="bg-gray-50 text-[#FF8BA8]">
                        {user.displayName?.[0] || user.username[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="md:flex flex-col">
                      <span className="text-sm font-medium leading-none text-gray-700">
                        {user.displayName || user.username}
                      </span>
                      <span className="text-xs text-gray-500 mt-1">
                        {user.isAdmin ? 'Administrator' : user.userType === 'coach' ? 'Coach' : 'Learner'}
                      </span>
                      <Button
                        onClick={handleLogout}
                        variant="ghost"
                        size="sm"
                        className="mt-1 text-xs text-red-500 hover:text-red-600 hover:bg-red-50 h-6 px-2 py-0"
                        disabled={logoutMutation.isPending}
                      >
                        {logoutMutation.isPending ? (
                          <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                        ) : (
                          <LogOut className="mr-1 h-3 w-3" />
                        )}
                        <span>Logout</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>
      )}

      {/* Main Content Area with Sidebar and Content */}
      <div className={`flex max-w-[1400px] mx-auto ${hideTopMenu ? 'min-h-screen' : 'min-h-[calc(100vh-5rem)]'}`}>
        {/* Sidebar Navigation with Pink Color Scheme */}
        <aside className="hidden lg:block w-64 border-r pt-10 bg-gradient-to-b from-white to-[#FF8BA8]/10">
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
        <main className="flex-1 p-8 bg-gradient-to-br from-white to-[#FF8BA8]/5 overflow-hidden">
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