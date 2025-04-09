import { ReactNode, useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Logo from "@/components/ui/logo";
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
      { to: "/user-profile", label: "My Profile", icon: User },
      { to: "/development-plan", label: "My Development Plan", icon: Target },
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
        to: "/learning-paths", 
        label: "Learning Paths", 
        icon: RouteIcon
      },
      { 
        to: "/courses", 
        label: "Content", 
        icon: BookOpen,
      },
      { 
        to: "/webinars", 
        label: "Webinars", 
        icon: Video
      }
    ]
  };
  
  // Assessments section - Assessments, Development Plan
  const assessmentsSection: NavSection = {
    id: "assessments",
    label: "Assessments",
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
      { to: "/coach-dashboard?tab=learners", label: "My Coachees", icon: Users, coach: true },
      { to: "/coach-dashboard?tab=notes", label: "Notes & Actions", icon: CheckSquare, coach: true },
      { to: "/coach-dashboard?tab=availability", label: "Manage Availability", icon: CalendarDays, coach: true },
      { to: "/coaching/clients", label: "My Clients", icon: Users, coach: true }
    ]
  };

  // Import the dynamic coaching sidebar items function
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
      // Coach-specific items
      { to: "/coach-dashboard?tab=learners", label: "My Coachees", icon: Users, coach: true },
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
      { to: "/learning-paths", label: "Learning Paths", icon: RouteIcon, adminOnly: true },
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
    assessmentsSection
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
                ? "text-primary bg-white font-medium" 
                : "text-gray-700 hover:text-primary hover:bg-white"
            )}
          >
            <div className="flex items-center gap-2.5">
              <item.icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-gray-500")} />
              <span className="text-sm">{item.label}</span>
            </div>
            {isOpen ? 
              <ChevronDown className={cn("h-4 w-4", isActive ? "text-primary" : "text-gray-400")} /> : 
              <ChevronRight className={cn("h-4 w-4", isActive ? "text-primary" : "text-gray-400")} />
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
            ? "text-primary bg-white font-medium"
            : "text-gray-700 hover:text-primary hover:bg-white",
          depth > 0 && "ml-3"
        )}
      >
        <item.icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-gray-500")} />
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
            ? "text-primary bg-white font-medium"
            : "text-gray-700 hover:text-primary hover:bg-white",
        depth > 0 && "ml-3"
      )}
    >
      <item.icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-gray-500")} />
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
          ? "text-white font-medium"
          : "text-white/70 hover:text-white"
      )}
      onClick={onClick}
    >
      <section.icon className={cn("h-4 w-4", isActive ? "text-white" : "text-white/70")} />
      <span>{section.label}</span>
      {isActive && (
        <span className="absolute inset-x-0 -bottom-px h-[2px] bg-white" />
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
  // Create dashboard items based on user role
  const getDashboardItems = () => {
    const baseItems = [
      { to: "/", label: "My Dashboard", icon: Home },
      { to: "/user-profile", label: "My Profile", icon: User },
    ];
    
    // Add Development Plan only for non-admin users
    if (!user?.isAdmin) {
      baseItems.push({ to: "/development-plan", label: "My Development Plan", icon: Target });
    }
    
    return baseItems;
  };
  
  // Function to get the coaching session section for admins and coaches
  const getCoachingSessions = () => {
    if (user?.isAdmin) {
      return [
        { to: "/coaching/sessions", label: "All Sessions", icon: Calendar },
        { to: "/coaching/sessions/by-coach", label: "Sessions by Coach", icon: Users },
        { to: "/coaching/sessions/by-learner", label: "Sessions by Learner", icon: User }
      ];
    } else if (user?.userType === 'coach') {
      return [
        { to: "/coaching/sessions", label: "My Sessions", icon: Calendar },
        { to: "/coaching/coachees", label: "My Coachees", icon: Users }
      ];
    } else {
      return [
        { to: "/coaching/sessions", label: "My Sessions", icon: Calendar }
      ];
    }
  };

  const defaultDashboardSection = {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    items: getDashboardItems()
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
    <div className="min-h-screen bg-gradient-to-br from-white via-primary/5 to-white">
      {/* Top Header Bar - Only show if hideTopMenu is not true */}
      {!hideTopMenu && (
        <header className="h-20 sticky top-0 z-50 bg-primary text-white shadow-sm">
          <div className="flex items-center justify-between h-full max-w-[1400px] mx-auto px-6 py-3">
            {/* Left side - Logo and mobile menu */}
            <div className="flex items-center">
              {/* Mobile Navigation Menu */}
              <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
                <SheetTrigger asChild className="lg:hidden">
                  <Button variant="ghost" size="icon" className="mr-2 text-white hover:text-white/80 hover:bg-primary-dark">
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
              
              {/* Logo is shown in the left area */}
              <div className="pl-1 flex items-center">
                <span className="text-xl font-bold text-white">A</span>
                <span className="text-xl font-bold text-accent">3</span>
                <span className="text-xl font-bold text-white">CEND</span>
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
                  items: getDashboardItems()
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
                        {user.isAdmin ? 'Administrator' : user.userType === 'coach' ? 'Coach' : 'Learner'}
                      </span>
                      <Button
                        onClick={handleLogout}
                        variant="ghost"
                        size="sm"
                        className="mt-1 text-xs text-white hover:text-white hover:bg-primary-dark h-6 px-2 py-0"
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
              )}
            </div>
          </div>
        </header>
      )}

      {/* Main Content Area with Sidebar and Content */}
      <div className={`flex max-w-[1400px] mx-auto ${hideTopMenu ? 'min-h-screen' : 'min-h-[calc(100vh-5rem)]'}`}>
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