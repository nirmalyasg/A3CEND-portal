import {
  BarChart2 as BarChart,
  BookOpen,
  Video,
  BookText,
  Award,
  Target,
  Headphones,
  Calendar,
  Users,
  FileText,
  Settings,
  Network,
  Home,
  User,
  Building2,
  BrainCircuit,
  Images,
  VenetianMask,
  BicepsFlexed,
} from "lucide-react";

// Define NavSection interface
export interface NavItem {
  to: string;
  label: string;
  icon: any;
  adminOnly?: boolean;
  coach?: boolean;
  items?: NavItem[];
  onClick?: () => void;
}

export interface NavSection {
  id: string;
  label: string;
  icon: any;
  adminOnly?: boolean;
  coach?: boolean;
  items: NavItem[];
  to?: string; // Add optional direct URL for the section header
}

// Create a function that returns dashboard items for user
export const getDashboardItems = (isAdmin: boolean) => {
  const baseItems = [
    { to: "/", label: "My Dashboard", icon: Home },
    { to: "/user-profile", label: "My Profile", icon: User },
  ];

  // Add Development Plan only for non-admin users
  if (!isAdmin) {
    baseItems.push({
      to: "/development-plan",
      label: "My Development Plan",
      icon: Target,
    });
  }

  return baseItems;
};

// Create default dashboard section
export const createDashboardSection = (isAdmin: boolean): NavSection => {
  return {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    items: getDashboardItems(isAdmin),
  };
};

// Define standardized admin navigation sections
export const getAdminNavigationSections = (): NavSection[] => {
  return [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: BarChart,
      items: [
        { to: "/admin/dashboard", label: "Overview", icon: BarChart },
        // { to: "/admin/analytics", label: "Analytics", icon: BarChart }, // Route not yet implemented
        // { to: "/reports", label: "Reports", icon: BarChart },
      ],
      to: "/admin/dashboard",
    },
    {
      id: "learning",
      label: "Learning",
      icon: BookOpen,
      items: [
        { to: "/courses", label: "Manage Courses", icon: BookOpen },
        { to: "/webinars", label: "Manage Live Sessions", icon: Video },
        { to: "/learning-paths", label: "Learning Paths", icon: BookText },
        // { to: "/scenarios", label: "Scenarios", icon: Images },
      ],
      to: "/courses",
    },
    {
      id: "assessments",
      label: "Assessments",
      icon: Award,
      items: [
        { to: "/assessments", label: "Assessments", icon: Award },
        {
          to: "/admin-assessment-assignments",
          label: "My Assigned Assessments",
          icon: FileText,
        },
        {
          to: "/chryselys-assessment-status",
          label: "Chryselys Assessment Status",
          icon: Building2,
        },
        { to: "/development-plan", label: "Development Plan", icon: Target },
      ],
      to: "/assessments",
    },
    {
      id: "coaching",
      label: "Coaching",
      icon: Headphones,
      items: [
        { to: "/coaching/sessions", label: "Sessions", icon: Calendar },
        { to: "/coaching/admin", label: "Coaches", icon: Users },
      ],
      // Set default URL for when the Coaching main item is clicked
      to: "/coaching/sessions",
    },
    {
      id: "content-management",
      label: "Content Management",
      icon: FileText,
      items: [
        { to: "/courses", label: "Manage Courses", icon: BookOpen },
        { to: "/webinars", label: "Manage Live Sessions", icon: Video },
        { to: "/course-enrollments", label: "Course Enrollments", icon: Users },
        {
          to: "/webinar-enrollments",
          label: "Live Session Enrollments",
          icon: Users,
        },
      ],
      to: "/courses",
    },
    {
      id: "people",
      label: "People",
      icon: Users,
      items: [
        { to: "/admin/employees", label: "Employees", icon: Users },
        { to: "/employee-cohorts", label: "Cohorts", icon: Users },
        { to: "/admin/coaching-companies", label: "Companies", icon: Building2 },
      ],
      to: "/admin/employees",
    },
    {
      id: "avatar",
      label: "AI Avatar",
      icon: BrainCircuit,
      items: [
        { to: "/admin/avatar/scenarios", label: "Scenarios", icon: Images },
        { to: "/admin/avatar/personas", label: "Personas", icon: VenetianMask },
        { to: "/admin/avatar/tones", label: "Tones", icon: BicepsFlexed },
      ],
      to: "/admin/avatar/scenarios",
    },
    {
      id: "configuration",
      label: "Configuration",
      icon: Settings,
      items: [
        { to: "/teams-config", label: "Teams Integration", icon: Settings },
        { to: "/email-test", label: "Email Configuration", icon: Settings },
        { to: "/skill-framework", label: "Skill Framework", icon: Network },
        { to: "/skill-management", label: "Skill Management", icon: Settings },
        { to: "/admin/skill-catalog", label: "Skill Catalog", icon: BookOpen },
        { to: "/admin/role-skill-mapping", label: "Role-Skill Mapping", icon: Target },
        { to: "/admin/skill-gap-analysis", label: "Skill Gap Analysis", icon: BarChart },
        { to: "/manager/team-skills", label: "Team Skills", icon: Users },
      ],
      to: "/skill-framework",
    },
  ];
};
