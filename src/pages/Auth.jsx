import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Store, Building2, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import API from '../services/api';

function Auth() {
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState(() => {
    return location.pathname === '/register' ? 'register' : 'login';
  });

  const [role, setRole] = useState('provider'); // 'provider' (DONOR) | 'ngo' (RECEIVER)
  const [accountType, setAccountType] = useState('RESTAURANT');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: ''
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Update role and default account type
  const handleRoleChange = (newRole) => {
    setRole(newRole);
    setAccountType(newRole === 'provider' ? 'RESTAURANT' : 'NGO');
    setErrors({});
  };

  useEffect(() => {
    const user = (() => {
      try {
        return JSON.parse(localStorage.getItem('user') || 'null');
      } catch {
        return null;
      }
    })();
    const token = localStorage.getItem('token');
    if (token && user?.role) {
      if (user.role === 'ADMIN') navigate('/admin-dashboard', { replace: true });
      else navigate('/', { replace: true });
    }
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (mode === 'register' && !formData.name.trim()) {
      errs.name = role === 'ngo' ? 'Organisation name is required' : 'Name is required';
    }
    if (!formData.email.trim()) {
      errs.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = 'Enter a valid email address';
    }
    if (!formData.password) {
      errs.password = 'Password is required';
    } else if (mode === 'register' && formData.password.length < 8) {
      errs.password = 'Password must be at least 8 characters';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    if (!validate()) return;

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await API.post('/auth/login', {
          email: formData.email.trim(),
          password: formData.password
        });

        const { token, user } = res.data;
        if (!token || !user) throw new Error('Invalid login response');

        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        window.dispatchEvent(new Event('auth-change'));

        if (user.role === 'ADMIN') navigate('/admin-dashboard', { replace: true });
        else navigate('/', { replace: true });
      } else {
        // Register
        const backendRole = role === 'provider' ? 'DONOR' : 'RECEIVER';
        const res = await API.post('/auth/register', {
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim() || undefined,
          password: formData.password,
          role: backendRole,
          account_type: accountType
        });

        setFeedback({
          type: 'success',
          text: res.data.message || 'Account created! Signing you in...'
        });

        // Automatically log in with the new credentials
        try {
          const loginRes = await API.post('/auth/login', {
            email: formData.email.trim(),
            password: formData.password
          });
          const { token, user } = loginRes.data;
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify(user));
          window.dispatchEvent(new Event('auth-change'));

          setTimeout(() => {
            if (user.role === 'ADMIN') navigate('/admin-dashboard', { replace: true });
            else navigate('/', { replace: true });
          }, 800);
        } catch {
          setMode('login');
          setFeedback({
            type: 'success',
            text: 'Account created! Please sign in with your password.'
          });
        }
      }
    } catch (err) {
      console.error('Auth error:', err);
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Authentication failed. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-hero min-h-[calc(100vh-4rem)] px-4 py-12">
      <div className="mx-auto max-w-md rounded-2xl border bg-card p-6 shadow-card md:p-8">
        {/* Mode Toggle */}
        <div className="grid grid-cols-2 rounded-lg bg-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrors({});
              setFeedback({ type: '', text: '' });
            }}
            className={`rounded-md py-2 text-sm font-semibold transition ${
              mode === 'login' ? 'bg-card text-foreground shadow-card' : 'text-muted-foreground'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrors({});
              setFeedback({ type: '', text: '' });
            }}
            className={`rounded-md py-2 text-sm font-semibold transition ${
              mode === 'register' ? 'bg-card text-foreground shadow-card' : 'text-muted-foreground'
            }`}
          >
            Register
          </button>
        </div>

        <h1 className="mt-6 font-display text-2xl font-bold text-foreground">
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h1>

        {feedback.text && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-sm ${
              feedback.type === 'success'
                ? 'border border-primary/30 bg-primary-soft text-primary font-medium'
                : 'border border-destructive/30 bg-destructive/10 text-destructive'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {mode === 'register' && (
            <>
              {/* Role Selector */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">I am a…</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRoleChange('provider')}
                    aria-pressed={role === 'provider'}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-sm font-medium transition ${
                      role === 'provider'
                        ? 'border-primary bg-primary-soft text-primary font-semibold shadow-xs'
                        : 'border-border text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    <Store className="h-5 w-5" />
                    <span>Food Provider</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleChange('ngo')}
                    aria-pressed={role === 'ngo'}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-sm font-medium transition ${
                      role === 'ngo'
                        ? 'border-primary bg-primary-soft text-primary font-semibold shadow-xs'
                        : 'border-border text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    <Building2 className="h-5 w-5" />
                    <span>NGO</span>
                  </button>
                </div>
              </div>

              {/* Name */}
              <div className="space-y-1.5">
                <label htmlFor="name" className="text-sm font-medium text-foreground">
                  {role === 'ngo' ? 'Organisation name' : 'Name / Business name'}
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder={role === 'ngo' ? 'e.g. Hope Community Meals' : 'e.g. Green Bakery'}
                />
                {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
              </div>

              {/* Account Type */}
              <div className="space-y-1.5">
                <label htmlFor="accountType" className="text-sm font-medium text-foreground">
                  Account Type
                </label>
                <select
                  id="accountType"
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-xs transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {role === 'provider' ? (
                    <>
                      <option value="RESTAURANT">Restaurant</option>
                      <option value="HOTEL">Hotel</option>
                      <option value="SUPERMARKET">Supermarket</option>
                      <option value="INDIVIDUAL">Individual Donor</option>
                    </>
                  ) : (
                    <>
                      <option value="NGO">NGO / Charity</option>
                      <option value="INDIVIDUAL">Individual Receiver</option>
                    </>
                  )}
                </select>
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label htmlFor="phone" className="text-sm font-medium text-foreground">
                  Phone (Optional)
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder="e.g. +91 98765 43210"
                />
              </div>
            </>
          )}

          {/* Email */}
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium text-foreground">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder="you@example.com"
            />
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium text-foreground">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder="••••••••"
            />
            {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Auth;
