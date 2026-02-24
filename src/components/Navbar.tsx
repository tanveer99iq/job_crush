import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Briefcase, Heart, User, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Navbar = () => {
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const getDashboardLink = () => {
    if (role === "employer") return "/employer/dashboard";
    if (role === "job_seeker") return "/dashboard";
    return "/";
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Heart className="w-5 h-5 text-primary-foreground fill-current" />
          </div>
          <span className="font-display text-xl font-bold text-foreground">
            JOB<span className="text-primary">CRUSH</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <Link to="/jobs" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
            Find Jobs
          </Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
            Companies
          </Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
            About
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2">
                    <User className="w-4 h-4" />
                    <span className="hidden md:inline">Account</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to={getDashboardLink()} className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="flex items-center gap-2">
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              {role === "employer" && (
                <Button size="sm" className="gap-2" asChild>
                  <Link to="/employer/dashboard">
                    <Briefcase className="w-4 h-4" />
                    <span className="hidden md:inline">Post a Job</span>
                  </Link>
                </Button>
              )}
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/auth">Sign In</Link>
              </Button>
              <Button size="sm" className="gap-2" asChild>
                <Link to="/auth">
                  <Briefcase className="w-4 h-4" />
                  <span className="hidden md:inline">Post a Job</span>
                </Link>
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-background border-b border-border px-4 py-4 space-y-3">
          <Link 
            to="/jobs" 
            className="block text-foreground font-medium py-2"
            onClick={() => setMobileMenuOpen(false)}
          >
            Find Jobs
          </Link>
          <Link 
            to="/" 
            className="block text-foreground font-medium py-2"
            onClick={() => setMobileMenuOpen(false)}
          >
            Companies
          </Link>
          <Link 
            to="/" 
            className="block text-foreground font-medium py-2"
            onClick={() => setMobileMenuOpen(false)}
          >
            About
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
