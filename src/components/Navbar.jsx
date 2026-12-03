import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { ArrowRight, BarChart3, LayoutDashboard, LogOut, Menu, PackageSearch, ShieldCheck, Truck, UserRound, X } from 'lucide-react';
import Logo from './Logo.jsx';
import Magnetic from './motion/Magnetic.jsx';
import { lockScroll } from '../lib/scroll';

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

  const isAdmin = isRole('admin');

  const getBrandHome = () => {
    if (isAdmin) return '/admin-dashboard';
    return '/';
  };

  // --- presentation only from here down
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(location.pathname);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    if (Math.abs(y - prev) > 4) setHidden(y > 220 && y > prev);
  });

  // Navigating closes the mobile menu.
  if (menuPath !== location.pathname) {
    setMenuPath(location.pathname);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return undefined;
    const unlock = lockScroll();
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      unlock();
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const links = [
    user && isRole('provider') && { to: '/provider', label: 'Dashboard', icon: LayoutDashboard },
    user && isRole('ngo') && { to: '/ngo', label: 'Available', icon: PackageSearch },
    user && isRole('ngo') && { to: '/tracking', label: 'Tracking', icon: Truck },
    user && isAdmin && { to: '/admin-dashboard', label: 'Admin Panel', icon: ShieldCheck },
    user && !isAdmin && { to: '/analytics', label: 'Impact', icon: BarChart3 },
    user && { to: '/profile', label: 'Profile', icon: UserRound }
  ].filter(Boolean);

  return (
    <header className="on-ink print-hide pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <motion.div
        animate={{ y: hidden && !menuOpen ? '-140%' : '0%' }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        onFocusCapture={() => setHidden(false)}
        className="pointer-events-auto mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 rounded-full border border-white/10 bg-ink/85 py-2 pl-3 pr-2.5 text-on-ink shadow-lift backdrop-blur-xl sm:pl-4"
      >
        <Link to={getBrandHome()} className="group flex items-center gap-2.5 rounded-full pr-2">
          <Logo />
          <span className="heading text-xl">FoodLoop</span>
          {isAdmin && <span className="badge hidden bg-pistachio/15 text-pistachio sm:inline-flex">Admin Ops</span>}
        </Link>

        {user ? (
          <>
            <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
              {links.map((l) => {
                const active = location.pathname === l.to;
                return (
                  <Link key={l.to} to={l.to} aria-current={active ? 'page' : undefined} className={`group relative rounded-full px-4 py-2.5 text-[0.9375rem] font-semibold transition-colors ${active ? 'text-ink' : 'text-on-ink-muted hover:text-on-ink'}`}>
                    {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-pistachio" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                    <span className="relative">{l.label}</span>
                    {!active && <span aria-hidden="true" className="absolute inset-x-4 bottom-1.5 h-0.5 origin-left scale-x-0 rounded-full bg-saffron transition-transform duration-400 ease-[var(--ease-out)] group-hover:scale-x-100" />}
                  </Link>
                );
              })}
              <button type="button" onClick={handleSignOut} aria-label="Sign out" className="btn btn-outline-ink ml-2">
                <LogOut /><span className="hidden lg:inline">Sign out</span>
              </button>
            </nav>
            <button type="button" className="btn btn-outline-ink btn-icon md:hidden" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen((o) => !o)}>
              {menuOpen ? <X /> : <Menu />}
            </button>
          </>
        ) : (
          <nav aria-label="Main">
            <Magnetic><Link to="/auth" className="btn btn-hot">Sign in<ArrowRight /></Link></Magnetic>
          </nav>
        )}
      </motion.div>

      <AnimatePresence>
        {menuOpen && user && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ opacity: 0, y: -18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="pointer-events-auto mx-auto mt-2 max-w-7xl overflow-hidden rounded-[1.75rem] border border-white/10 bg-ink p-3 text-on-ink shadow-lift md:hidden"
          >
            {links.map((l, i) => {
              const Icon = l.icon;
              const active = location.pathname === l.to;
              return (
                <motion.div key={l.to} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.05 }}>
                  <Link to={l.to} aria-current={active ? 'page' : undefined} className={`heading flex items-center gap-4 rounded-2xl px-4 py-4 text-2xl ${active ? 'bg-pistachio text-ink' : ''}`}><Icon className="size-5" />{l.label}</Link>
                </motion.div>
              );
            })}
            <button type="button" onClick={() => { setMenuOpen(false); handleSignOut(); }} className="heading mt-1 flex w-full items-center gap-4 rounded-2xl border-t border-white/10 px-4 py-4 text-left text-2xl text-saffron"><LogOut className="size-5" />Sign out</button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

export default Navbar;
