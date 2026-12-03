import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Leaf, LogOut } from 'lucide-react';

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const checkAuth = () => {
      try {
        const stored = JSON.parse(localStorage.getItem('user') || 'null');
        const token = localStorage.getItem('token');
        if (token && stored && typeof stored === 'object' && stored.role) {
          setUser(stored);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
    };

    checkAuth();
    window.addEventListener('storage', checkAuth);
    window.addEventListener('auth-change', checkAuth);
    return () => {
      window.removeEventListener('storage', checkAuth);
      window.removeEventListener('auth-change', checkAuth);
    };
  }, [location.pathname]);

  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    document.documentElement.classList.remove('admin-dark');
    document.body.classList.remove('admin-dark');
    window.dispatchEvent(new Event('auth-change'));
    navigate('/auth', { replace: true });
  };

  const isRole = (role) => {
    if (!user?.role) return false;
    const r = user.role.toUpperCase();
    if (role === 'provider') return r === 'DONOR';
    if (role === 'ngo') return r === 'RECEIVER';
    if (role === 'admin') return r === 'ADMIN';
    return false;
  };

  const getLinkClass = (path) => {
    const isActive = location.pathname === path;
    if (isActive) {
      return 'rounded-md px-3 py-2 text-sm font-medium bg-secondary text-secondary-foreground transition-colors';
    }
    return 'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors';
  };

  const isAdmin = isRole('admin');

  const getBrandHome = () => {
    if (isAdmin) return '/admin-dashboard';
    return '/';
  };

  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 py-2">
        <Link
          to={getBrandHome()}
          className="flex items-center gap-2 font-display text-lg font-bold text-foreground"
        >
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Leaf className="h-4 w-4" />
          </span>
          FoodLoop
          {isAdmin && (
            <span className="ml-1.5 inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-400 border border-emerald-500/30">
              Admin Ops
            </span>
          )}
        </Link>

        <nav className="flex flex-wrap items-center gap-1">
          {user && isRole('provider') && (
            <Link to="/provider" className={getLinkClass('/provider')}>
              Dashboard
            </Link>
          )}

          {user && isRole('ngo') && (
            <>
              <Link to="/ngo" className={getLinkClass('/ngo')}>
                Available
              </Link>
              <Link to="/tracking" className={getLinkClass('/tracking')}>
                Tracking
              </Link>
            </>
          )}

          {user && isAdmin && (
            <Link to="/admin-dashboard" className={getLinkClass('/admin-dashboard')}>
              Admin Panel
            </Link>
          )}

          {user && !isAdmin && (
            <Link to="/analytics" className={getLinkClass('/analytics')}>
              Impact
            </Link>
          )}

          {user && (
            <Link to="/profile" className={getLinkClass('/profile')}>
              Profile
            </Link>
          )}

          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
