import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Home from './pages/Home.jsx';
import Auth from './pages/Auth.jsx';
import DonorDashboard from './pages/dashboards/DonorDashboard.jsx';
import ReceiverDashboard from './pages/dashboards/ReceiverDashboard.jsx';
import AdminDashboard from './pages/dashboards/AdminDashboard.jsx';
import Tracking from './pages/Tracking.jsx';
import Analytics from './pages/Analytics.jsx';
import Profile from './pages/Profile.jsx';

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
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
      <Navbar />

      <main className="flex-1">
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
      </main>
      {!isAdmin && <Footer />}
    </div>
  );
}

export default App;
