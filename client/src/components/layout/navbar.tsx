import { useAuth } from "@/hooks/use-auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, User, LogOut } from "lucide-react";
import { Link } from "react-router-dom";

export default function Navbar() {
  const { user, logout, logoutMutation } = useAuth();

  return (
    <header className="h-16 border-b px-4 bg-[#04aac4] text-white">
      <div className="h-full flex items-center justify-between">
        <div className="font-bold text-xl">
          <img 
            src="https://lh3.googleusercontent.com/pw/AP1GczPiVp-V_m4N8vViS6JQcVgjjaupX3HT3t9CMSHknMZxarntvAg_lwXxs5DpIDAArJ9713M60mBLXfj0_dTJN_nFvxoY5L70eiCoonNyCxvcewUyX2aq=w2400" 
            alt="A3CEND" 
            className="h-8" 
          />
        </div>

        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative flex items-center gap-2 px-2 rounded-full">
                <Avatar className="h-8 w-8">
                  {user.profileImage && <AvatarImage src={user.profileImage} alt={user.displayName || user.username} />}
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
                <Link to="/user-profile" className="flex items-center cursor-pointer hover:text-[#fa6793]">
                  <User className="mr-2 h-4 w-4" />
                  <span>My Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={logout}
                disabled={logoutMutation.isPending}
                className="text-red-600 focus:text-red-600 cursor-pointer"
              >
                {logoutMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="mr-2 h-4 w-4" />
                )}
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
