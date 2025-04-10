import React from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import {
  BarChart3,
  BookOpen,
  Calendar,
  GraduationCap,
  Home,
  LifeBuoy,
  LucideIcon,
  Settings,
  Trophy,
  User,
  Users,
  LogOut,
  Database,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Toaster } from "@/components/ui/toaster";

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  admin?: boolean;
}

const navItems: NavItem[] = [
  {
    title: "Home",
    href: "/",
    icon: Home,
  },
  {
    title: "User Profile",
    href: "/user-profile",
    icon: User,
  },
  {
    title: "Development Plan",
    href: "/development-plan", 
    icon: Trophy,
  },
  {
    title: "Courses",
    href: "/courses",
    icon: BookOpen,
  },
  {
    title: "Assessments",
    href: "/assessments",
    icon: GraduationCap,
  },
  {
    title: "Webinars",
    href: "/webinars",
    icon: Calendar,
  },
  {
    title: "Coaching",
    href: "/coaching",
    icon: LifeBuoy,
  },
  {
    title: "Coaching Sessions",
    href: "/coaching-sessions",
    icon: Users,
  },
  {
    title: "Skills",
    href: "/skills",
    icon: Trophy,
  },
  {
    title: "Analytics",
    href: "/skill-analytics",
    icon: BarChart3,
    admin: true,
  },
  {
    title: "Role Management",
    href: "/role-management",
    icon: Users,
    admin: true,
  },
  {
    title: "Coaching Admin",
    href: "/coaching-admin",
    icon: Users,
    admin: true,
  },
  {
    title: "Lominger Import",
    href: "/lominger-import",
    icon: Database,
    admin: true,
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

function TopNavigation() {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const initials = user?.displayName
    ? user.displayName
        .split(" ")
        .map((n) => n[0])
        .join("")
    : "U";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-[#04aac4] text-white px-4 md:px-6">
      <Link to="/" className="flex items-center gap-2 font-semibold">
        <img 
          src="https://lh3.googleusercontent.com/pw/AP1GczPiVp-V_m4N8vViS6JQcVgjjaupX3HT3t9CMSHknMZxarntvAg_lwXxs5DpIDAArJ9713M60mBLXfj0_dTJN_nFvxoY5L70eiCoonNyCxvcewUyX2aq=w2400" 
          alt="A3CEND" 
          className="h-8" 
        />
      </Link>
      <nav className="hidden flex-1 md:flex">
        <ul className="flex flex-1 items-center gap-4 sm:gap-6">
          <li className="ml-auto flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-8 w-8 rounded-full"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage
                      src={user?.profileImage || ""}
                      alt={user?.displayName || "User"}
                    />
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user?.displayName}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="cursor-pointer hover:text-[#028096] focus:text-[#028096]">
                    <User className="mr-2 h-4 w-4 text-[#04aac4]" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/settings" className="cursor-pointer hover:text-[#028096] focus:text-[#028096]">
                    <Settings className="mr-2 h-4 w-4 text-[#04aac4]" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
                {user?.isAdmin && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link to="/teams-config" className="cursor-pointer hover:text-[#028096] focus:text-[#028096]">
                        <Calendar className="mr-2 h-4 w-4 text-[#04aac4]" />
                        <span>Teams Config</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/lominger-import" className="cursor-pointer hover:text-[#028096] focus:text-[#028096]">
                        <Database className="mr-2 h-4 w-4 text-[#04aac4]" />
                        <span>Lominger Import</span>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-[#fa6793] hover:text-[#fa6793]/80 focus:text-[#fa6793]/80"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        </ul>
      </nav>
    </header>
  );
}

function SideNavigation() {
  const [location] = useLocation();
  const { user } = useAuth();

  return (
    <div className="border-r bg-background h-full w-[220px] py-6 px-2">
      <nav className="flex flex-col gap-4">
        {navItems.map((item) => {
          if (item.admin && !user?.isAdmin) return null;
          
          const isActive = location === item.href;
          
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                isActive
                  ? "bg-[#04aac4] text-white font-medium"
                  : "hover:bg-[#04aac4]/10 hover:text-[#028096]"
              )}
            >
              <item.icon className={cn("h-5 w-5", isActive ? "text-white" : "text-[#028096]")} />
              <span>{item.title}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <TopNavigation />
      <div className="flex flex-1">
        <aside className="hidden md:block">
          <SideNavigation />
        </aside>
        <main className="flex-1">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}