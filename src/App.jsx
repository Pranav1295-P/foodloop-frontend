import { lazy, Suspense, useState, useEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { Routes, Route, Navigate } from 'react-router-dom';

import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Ambient from './components/motion/Ambient.jsx';
import Cursor from './components/motion/Cursor.jsx';
import PageTransition from './components/motion/PageTransition.jsx';
import Preloader from './components/motion/Preloader.jsx';
import ScrollProgress from './components/motion/ScrollProgress.jsx';
import SmoothScroll from './components/motion/SmoothScroll.jsx';
import FeedbackHost from './components/ui/FeedbackHost.jsx';
import { PageSkeleton } from './components/ui/Skeleton.jsx';

import Home from './pages/Home.jsx';
import Auth from './pages/Auth.jsx';

// Signed-in areas load on demand so first-time visitors download less.
const DonorDashboard = lazy(() => import('./pages/dashboards/DonorDashboard.jsx'));
const ReceiverDashboard = lazy(() => import('./pages/dashboards/ReceiverDashboard.jsx'));
const AdminDashboard = lazy(() => import('./pages/dashboards/AdminDashboard.jsx'));
const Tracking = lazy(() => import('./pages/Tracking.jsx'));
const Analytics = lazy(() => import('./pages/Analytics.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));

function App() {
  const [user, setUser] = useState(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || 'null');
      const token = localStorage.getItem('token');
      return token && u?.role ? u : null;
    } catch {
      return null;
    }
  });

  // Track auth changes
  useEffect(() => {
    const handleAuthChange = () => {
      try {
        const u = JSON.parse(localStorage.getItem('user') || 'null');
        const token = localStorage.getItem('token');
        setUser(token && u?.role ? u : null);
      } catch {
        setUser(null);
      }
    };

    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('auth-change', handleAuthChange);
    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('auth-change', handleAuthChange);
    };
  }, []);

  // Sync exclusive Admin Dark Theme with <html> and <body>
  useEffect(() => {
    const isAdmin = Boolean(user?.role === 'ADMIN');
    if (isAdmin) {
      document.documentElement.classList.add('admin-dark');
      document.body.classList.add('admin-dark');
    } else {
      document.documentElement.classList.remove('admin-dark');
      document.body.classList.remove('admin-dark');
    }
  }, [user]);

  const role = (user?.role || '').toUpperCase();
  const isAdmin = role === 'ADMIN';

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col font-sans text-foreground">
        <a href="#main" className="btn btn-hot fixed left-4 top-4 z-[95] -translate-y-24 focus:translate-y-0">Skip to content</a>
        <Ambient />
        <ScrollProgress />
        <Navbar />

        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          <PageTransition>
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                {/* Public & Role-tailored Home (Admins bypass Home directly to Admin Operations) */}
                <Route
                  path="/"
                  element={
                    isAdmin ? (
                      <Navigate to="/admin-dashboard" replace />
                    ) : (
                      <Home />
                    )
                  }
                />
                <Route path="/auth" element={<Auth />} />
                <Route path="/login" element={<Auth />} />
                <Route path="/register" element={<Auth />} />

                {/* Provider / Donor Routes */}
                <Route
                  path="/provider"
                  element={
                    <ProtectedRoute allowedRole="DONOR">
                      <DonorDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donor-dashboard"
                  element={
                    <ProtectedRoute allowedRole="DONOR">
                      <DonorDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* NGO / Receiver Routes */}
                <Route
                  path="/ngo"
                  element={
                    <ProtectedRoute allowedRole="RECEIVER">
                      <ReceiverDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/receiver-dashboard"
                  element={
                    <ProtectedRoute allowedRole="RECEIVER">
                      <ReceiverDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Tracking */}
                <Route
                  path="/tracking"
                  element={
                    <ProtectedRoute>
                      <Tracking />
                    </ProtectedRoute>
                  }
                />

                {/* Impact Analytics */}
                <Route
                  path="/analytics"
                  element={
                    <ProtectedRoute>
                      <Analytics />
                    </ProtectedRoute>
                  }
                />

                {/* Profile & Settings */}
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Dashboard */}
                <Route
                  path="/admin-dashboard"
                  element={
                    <ProtectedRoute allowedRole="ADMIN">
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </PageTransition>
        </main>
        {!isAdmin && <Footer />}
      </div>
      <SmoothScroll />
      <FeedbackHost />
      <Preloader />
      <Cursor />
    </MotionConfig>
  );
}

export default App;
