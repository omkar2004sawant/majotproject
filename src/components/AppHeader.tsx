import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import ThemeToggle from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { LayoutDashboard, FileText, Bookmark, LogOut, Menu, User, Settings } from 'lucide-react';
import logoIcon from '@/assets/logo-icon.png';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Applications', path: '/applications', icon: FileText },
  { label: 'Saved Jobs', path: '/saved', icon: Bookmark },
];

const AppHeader = () => {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const NavLinks = ({ mobile = false }: { mobile?: boolean }) => (
    <>
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link key={item.path} to={item.path} onClick={() => mobile && setMobileOpen(false)}>
            <Button
              variant="ghost"
              size={mobile ? 'default' : 'sm'}
              className={`gap-2 font-medium transition-all duration-200 ${mobile ? 'w-full justify-start' : ''} ${
                isActive
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Button>
          </Link>
        );
      })}
      {user && (
        <Link to="/profile" onClick={() => mobile && setMobileOpen(false)}>
          <Button
            variant="ghost"
            size={mobile ? 'default' : 'sm'}
            className={`gap-2 font-medium transition-all duration-200 ${mobile ? 'w-full justify-start' : ''} ${
              location.pathname === '/profile'
                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent'
            }`}
          >
            <Settings className="h-4 w-4" />
            Profile
          </Button>
        </Link>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border/50 shadow-sm">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img src={logoIcon} alt="JobMatch AI" className="h-8 w-8" />
            <span className="font-heading font-bold text-lg text-foreground hidden sm:inline">JobMatch AI</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            <NavLinks />
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="hidden md:inline-flex gap-2 text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </Button>
              {/* Mobile menu */}
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="md:hidden h-9 w-9">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-72 bg-card">
                  <div className="flex flex-col gap-2 mt-8">
                    <NavLinks mobile />
                    <Button
                      variant="ghost"
                      onClick={() => { handleSignOut(); setMobileOpen(false); }}
                      className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground mt-4"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => navigate('/auth')} className="font-semibold px-5 text-sm">
                Sign In
              </Button>
              <Button onClick={() => navigate('/auth?mode=signup')} className="font-semibold px-5 text-sm gradient-bg">
                Sign Up
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
