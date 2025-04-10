import { useAuth } from "@/hooks/use-auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, User, LogOut } from "lucide-react";
import { Link } from "react-router-dom";

export default function Navbar() {
  const { user, logoutMutation } = useAuth();

  return (
    <header className="h-16 border-b px-4">
      <div className="h-full flex items-center justify-between">
        <div className="font-bold text-xl">
          <img 
            src="/attached_assets/Logo horizontal.png" 
            alt="A3CEND" 
            className="h-8" 
          />
        </div>

        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative flex items-center gap-2 px-2 rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>
                    {user.displayName?.[0] ?? user.username[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="font-medium text-sm hidden md:inline-block">
                  {user.displayName || user.username}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.displayName}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/user-profile" className="flex items-center cursor-pointer">
                  <User className="mr-2 h-4 w-4" />
                  <span>My Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  console.log("Logout button clicked");
                  
                  // First clear client-side state - multiple cookie clearing approaches
                  document.cookie = "connect.sid=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
                  document.cookie = "connect.sid=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=." + window.location.hostname;
                  localStorage.clear();
                  sessionStorage.clear();
                  
                  // Then attempt server-side logout
                  fetch('/api/logout', {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                      'Content-Type': 'application/json'
                    }
                  }).finally(() => {
                    console.log("Redirecting to login page regardless of server response");
                    
                    // Force redirect to login page
                    // Delay for 300ms to ensure cookies are fully cleared
                    setTimeout(() => {
                      window.location.href = '/auth';
                    }, 300);
                  });
                }}
                className="text-red-600 focus:text-red-600 cursor-pointer"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
