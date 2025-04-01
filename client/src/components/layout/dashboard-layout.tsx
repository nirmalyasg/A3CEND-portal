import { ReactNode, useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
  Menu,
  ImageOff,
  Calendar,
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
  items: NavItem[];
}

const getNavigationConfig = (user: any): NavSection[] => {
  const isAdmin = user?.isAdmin || false;
  // Define all possible navigation sections
  
  // Dashboard section - Home dashboard
  const dashboardSection: NavSection = {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    items: [
      { to: "/", label: "My Dashboard", icon: Home },
      { to: "/user-profile", label: "My Profile", icon: User },
      { to: "/reports", label: "Reports", icon: FileText },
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
        label: "Courses", 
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
  const notesAndActionsSection: NavSection = {
    id: "notes-actions",
    label: "Notes & Actions",
    icon: CheckSquare,
    items: [
      { to: "/coaching/notes-and-actions", label: "Notes & Actions", icon: CheckSquare }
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
      { to: "/coaching", label: "Find Coaches", icon: Users2 },
      // Items only visible for coaches
      { to: "/coach-dashboard", label: "Coach Dashboard", icon: Home, coach: true },
      { to: "/coaching/clients", label: "My Clients", icon: Users, coach: true }
    ]
  };
  
  // Skills management section - Admin tools for skills framework
  const skillsSection: NavSection = {
    id: "skills",
    label: "Skills Framework",
    icon: Network,
    adminOnly: true,
    items: [
      { to: "/skill-framework", label: "Skill Framework", icon: Network, adminOnly: true },
      { to: "/skill-management", label: "Skill Management", icon: Settings, adminOnly: true },
      { to: "/lominger-import", label: "Lominger Import", icon: Database, adminOnly: true }
    ]
  };
  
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
  
  // System configuration section for admins only
  const configSection: NavSection = {
    id: "configuration",
    label: "Configuration",
    icon: Settings,
    adminOnly: true,
    items: [
      { to: "/teams-config", label: "Teams Integration", icon: Calendar },
      { to: "/email-test", label: "Email Configuration", icon: Mail }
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
  const navSections = [
    dashboardSection,
    learningSection,
    developmentSection,
    notesAndActionsSection
  ];
  
  // Add coaching section for all users (both learners and coaches)
  navSections.push(coachingSection);
  
  // Add admin sections for admin users
  if (isAdmin) {
    navSections.push(contentManagementSection, skillsSection, peopleSection, configSection);
  }
  
  // Filter out admin-only items for non-admin users, and filter coach-only items for non-coaches
  return navSections.map(section => {
    if (!isAdmin && section.adminOnly) {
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
  }, [location.pathname, hasSubItems, item.items]);
  
  if (hasSubItems) {
    return (
      <Collapsible
        open={isOpen}
        onOpenChange={setIsOpen}
        className={cn(
          "w-full",
          depth > 0 && "ml-4"
        )}
      >
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-between hover:bg-white/80 px-4 py-2.5 rounded-lg transition-all duration-300",
              isActive && "bg-gradient-to-r from-[#FF8BA8]/10 to-transparent text-[#FF8BA8] font-medium shadow-sm"
            )}
          >
            <div className="flex items-center gap-3">
              <div className={cn(
                "p-1.5 rounded-full transition-all",
                isActive ? "bg-[#FF8BA8]/20" : "bg-[#FF8BA8]/5"
              )}>
                <item.icon className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-500")} />
              </div>
              <span className={cn("text-sm font-medium", isActive ? "text-[#FF8BA8]" : "text-gray-600")}>{item.label}</span>
            </div>
            {isOpen ? 
              <ChevronDown className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-400")} /> : 
              <ChevronRight className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-400")} />
            }
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-1 space-y-1.5 pl-2">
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
          "flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-300 w-full text-left",
          isActive
            ? "bg-gradient-to-r from-[#FF8BA8]/10 to-transparent text-[#FF8BA8] font-medium shadow-sm"
            : "hover:bg-white/80 text-gray-600 hover:text-gray-800 hover:shadow-sm",
          depth > 0 && "ml-4"
        )}
      >
        <div className={cn(
          "p-1.5 rounded-full transition-all",
          isActive ? "bg-[#FF8BA8]/20" : "bg-[#FF8BA8]/5"
        )}>
          <item.icon className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-500")} />
        </div>
        <span className="text-sm font-medium">{item.label}</span>
      </button>
    );
  }

  // Otherwise use a regular link
  return (
    <Link
      to={item.to}
      className={cn(
        "flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-300",
        isActive
          ? "bg-gradient-to-r from-[#FF8BA8]/10 to-transparent text-[#FF8BA8] font-medium shadow-sm"
          : "hover:bg-white/80 text-gray-600 hover:text-gray-800 hover:shadow-sm",
        depth > 0 && "ml-4"
      )}
    >
      <div className={cn(
        "p-1.5 rounded-full transition-all",
        isActive ? "bg-[#FF8BA8]/20" : "bg-[#FF8BA8]/5"
      )}>
        <item.icon className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-500")} />
      </div>
      <span className="text-sm font-medium">{item.label}</span>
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
      variant={isActive ? "default" : "ghost"}
      className={cn(
        "relative flex items-center gap-2 px-5 py-2 rounded-lg transition-all duration-300",
        isActive
          ? "bg-white text-[#FF8BA8] shadow-md hover:shadow-lg border border-[#FF8BA8]/20"
          : "hover:bg-white text-gray-600 hover:text-[#FF8BA8]"
      )}
      onClick={onClick}
    >
      {isActive && (
        <span className="absolute inset-x-0 -bottom-px h-[2px] bg-gradient-to-r from-[#FF8BA8] to-[#FFA3B5]" />
      )}
      <div className={cn(
        "p-1.5 rounded-full transition-all",
        isActive 
          ? "bg-[#FF8BA8]/10" 
          : "bg-transparent"
      )}>
        <section.icon className={cn("h-4 w-4", isActive ? "text-[#FF8BA8]" : "text-gray-500")} />
      </div>
      <span className={cn(
        "font-medium text-sm",
        isActive ? "text-[#FF8BA8]" : "text-gray-600"
      )}>
        {section.label}
      </span>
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
            <img src="https://a3cend-kb.s3.ap-south-1.amazonaws.com/branding/logo-horizontal.png" alt="A3CEND" className="h-8" />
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
  navSections: customNavSections
}: DashboardLayoutProps) {
  const { user, logoutMutation } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  
  // Get navigation configuration based on user role or use the provided custom sections
  const navSections = customNavSections || getNavigationConfig(user);
  
  // Determine active section based on current path
  const getActiveSectionFromPath = (path: string): string => {
    for (const section of navSections) {
      if (section.items.some(item => 
        path === item.to || (item.to !== '/' && path.startsWith(item.to)) ||
        (item.items && item.items.some(subItem => 
          path === subItem.to || (subItem.to !== '/' && path.startsWith(subItem.to))
        ))
      )) {
        return section.id;
      }
    }
    return "dashboard"; // Default to dashboard if no match found
  };
  
  const [activeSection, setActiveSection] = useState(getActiveSectionFromPath(location.pathname));
  
  // Update active section when route changes
  useEffect(() => {
    setActiveSection(getActiveSectionFromPath(location.pathname));
  }, [location.pathname]);
  
  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      navigate('/auth');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };
  
  // Get current active section
  const currentSection = navSections.find(section => section.id === activeSection);

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-[#FF8BA8]/5 to-white">
      {/* Top Header Bar */}
      <header className="h-16 sticky top-0 z-50 bg-white shadow-md">
        <div className="flex items-center h-full max-w-[1400px] mx-auto px-4">
          {/* Left side - Logo and mobile menu */}
          <div className="flex items-center mr-4">
            {/* Mobile Navigation Menu */}
            <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon" className="hover:bg-[#FF8BA8]/10 text-[#FF8BA8] mr-2">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] p-0 border-r-[#FF8BA8]/20">
                <MobileNavigation 
                  navSections={navSections} 
                  onClose={() => setIsMobileNavOpen(false)} 
                />
              </SheetContent>
            </Sheet>
            
            {/* A3CEND Logo */}
            <Link to="/" className="flex items-center">
              <div className="h-8">
                <img src="https://a3cend-kb.s3.ap-south-1.amazonaws.com/branding/logo-horizontal.png" alt="A3CEND" className="h-full" />
              </div>
            </Link>
          </div>

          {/* Center - Main Navigation Tabs */}
          <nav className="hidden md:flex items-center justify-center flex-1 gap-2">
            {/* Section buttons */}
            {navSections.map(section => (
              <SectionButton
                key={section.id}
                section={section}
                isActive={activeSection === section.id}
                onClick={() => {
                  setActiveSection(section.id);
                  // Navigate to the first link in the section if it exists
                  if (section.items && section.items.length > 0) {
                    navigate(section.items[0].to);
                  }
                }}
              />
            ))}
          </nav>

          {/* Right side - User Profile and Logout */}
          {user && (
            <div className="flex items-center gap-3 md:gap-2 ml-auto">
              <div className="hidden md:flex items-center gap-3 bg-white shadow-sm px-4 py-1.5 rounded-lg border border-gray-100">
                <Avatar className="h-9 w-9 ring-1 ring-[#FF8BA8]/20 transition-shadow hover:ring-[#FF8BA8]/40 border-2 border-white">
                  <AvatarImage src={user.profileImage || undefined} />
                  <AvatarFallback className="bg-gradient-to-br from-[#FF8BA8]/20 to-[#FF8BA8]/10 text-[#FF8BA8]">
                    {user.displayName?.[0] || user.username[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold leading-none text-gray-800">
                    {user.displayName || user.username}
                  </span>
                  <span className="text-xs text-[#FF8BA8] mt-1 font-medium">
                    {user.isAdmin ? 'Administrator' : user.userType === 'coach' ? 'Coach' : 'Learner'}
                  </span>
                </div>
              </div>

              <Button
                onClick={handleLogout}
                variant="outline"
                size="sm"
                className="border border-gray-200 bg-white shadow-sm hover:shadow text-gray-700 hover:text-[#FF8BA8] hover:bg-white hover:border-[#FF8BA8]/30 transition-all rounded-lg"
                disabled={logoutMutation.isPending}
              >
                {logoutMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                <span className="hidden md:block ml-2 font-medium">Logout</span>
              </Button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area with Sidebar and Content */}
      <div className="flex min-h-[calc(100vh-4rem)] max-w-[1400px] mx-auto">
        {/* Sidebar Navigation with Pink Color Scheme */}
        <aside className="hidden lg:block w-64 border-r pt-10 bg-gradient-to-b from-white to-[#FF8BA8]/10">
          {currentSection && (
            <div className="px-6 space-y-6">
              <div className="flex items-center gap-3 mb-8 px-2">
                <div className="p-2.5 rounded-full bg-gradient-to-r from-[#FF8BA8]/30 to-[#FF8BA8]/10 shadow-sm">
                  <currentSection.icon className="h-5 w-5 text-[#FF8BA8]" />
                </div>
                <h2 className="font-semibold text-lg bg-gradient-to-r from-[#FF8BA8] to-[#FFA3B5] bg-clip-text text-transparent">
                  {currentSection.label}
                </h2>
              </div>
              <ScrollArea className="h-[calc(100vh-140px)]">
                <div className="pr-4 pb-10 space-y-2">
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
}