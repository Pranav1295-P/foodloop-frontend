import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, ArrowRight, Building2, Loader2, Lock, Mail, Phone, Store, UserRound } from 'lucide-react';
import API from '../services/api';
import { SuccessNote } from '../components/StatusBadge';
import LoopField from '../components/motion/LoopField.jsx';
import SplitText from '../components/motion/SplitText.jsx';
import Field from '../components/ui/Field.jsx';
import Select from '../components/ui/Select.jsx';
import Tabs from '../components/ui/Tabs.jsx';

const MODES = [{ id: 'login', label: 'Sign in' }, { id: 'register', label: 'Register' }];
const ROLES = [{ id: 'provider', label: 'Food Provider', icon: Store }, { id: 'ngo', label: 'NGO', icon: Building2 }];
const ACCOUNT_TYPES = {
  provider: [
    { value: 'RESTAURANT', label: 'Restaurant' },
    { value: 'HOTEL', label: 'Hotel' },
    { value: 'SUPERMARKET', label: 'Supermarket' },
    { value: 'INDIVIDUAL', label: 'Individual Donor' }
  ],
  ngo: [
    { value: 'NGO', label: 'NGO / Charity' },
    { value: 'INDIVIDUAL', label: 'Individual Receiver' }
  ]
};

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

  // Reserves a control's error wiring for assistive tech.
  const invalid = (key) => ({ 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? `${key}-error` : undefined });

  return (
    <div className="grid min-h-screen gap-4 p-3 pt-24 sm:p-5 sm:pt-28 lg:grid-cols-2">
      <aside className="on-ink relative isolate hidden min-h-[38rem] flex-col justify-end overflow-hidden rounded-[2.25rem] bg-ink p-12 text-on-ink lg:flex">
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'radial-gradient(70% 60% at 50% 35%, #1b4436, transparent)' }} />
        <LoopField scale={1.1} className="absolute inset-x-0 -top-24 -z-10 h-full w-full" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={mode + role} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }}>
            <p className="display text-5xl xl:text-6xl">
              <SplitText parts={mode === 'login' ? ['Good food is', { text: 'waiting.', className: 'text-heat pr-1' }] : role === 'ngo' ? ['Feed people', { text: 'sooner.', className: 'text-heat pr-1' }] : ['Nothing good', { text: 'goes to waste.', className: 'text-heat pr-1' }]} />
            </p>
          </motion.div>
        </AnimatePresence>
        <p className="mt-5 max-w-md text-on-ink-muted">FoodLoop connects verified food providers with local NGOs so wholesome food feeds people instead of filling landfills.</p>
      </aside>

      <div className="grid place-items-center py-6">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="glass w-full max-w-lg p-5 sm:p-9">
          <Tabs
            full
            label="Account"
            items={MODES}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setErrors({});
              setFeedback({ type: '', text: '' });
            }}
          />

          <h1 className="display mt-8 text-4xl sm:text-5xl"><SplitText key={mode} parts={[mode === 'login' ? 'Welcome back' : 'Create your account']} /></h1>

          {feedback.text && (
            <div className="mt-5">
              {feedback.type === 'success' ? <SuccessNote message={feedback.text} /> : (
                <div key={feedback.text} role="alert" className="shake flex items-center gap-3 rounded-[1.125rem] bg-destructive-soft p-4 font-medium text-destructive"><AlertCircle className="size-5 shrink-0" /><span>{feedback.text}</span></div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <AnimatePresence initial={false}>
              {mode === 'register' && (
                <motion.div key="register" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }} exit={{ height: 0, opacity: 0, overflow: 'hidden' }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="space-y-5 overflow-hidden">
                  <fieldset>
                    <legend className="label">I am a…</legend>
                    <div className="mt-2 grid grid-cols-2 gap-3">
                      {ROLES.map(({ id, label, icon: Icon }) => {
                        const on = role === id;
                        return (
                          <button key={id} type="button" onClick={() => handleRoleChange(id)} aria-pressed={on} className={`border-heat relative flex flex-col items-center gap-2.5 rounded-[1.125rem] border bg-card p-4 font-semibold transition-all duration-300 active:scale-[0.97] ${on ? 'is-on text-foreground shadow-card' : 'text-muted-foreground'}`}>
                            <motion.span animate={{ scale: on ? 1 : 0.86, rotate: on ? 0 : -8 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }} className={`grid size-12 place-items-center rounded-2xl transition-colors ${on ? 'bg-ink text-pistachio' : 'bg-muted'}`}><Icon className="size-5" /></motion.span>
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <Field label={role === 'ngo' ? 'Organisation name' : 'Name / Business name'} htmlFor="name" error={errors.name} icon={UserRound}>
                    <input id="name" name="name" type="text" value={formData.name} onChange={handleChange} autoComplete="organization" className="control !pl-11" placeholder={role === 'ngo' ? 'e.g. Hope Community Meals' : 'e.g. Green Bakery'} {...invalid('name')} />
                  </Field>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Account Type" htmlFor="accountType">
                      <Select id="accountType" label="Account Type" value={accountType} onChange={(e) => setAccountType(e.target.value)} options={ACCOUNT_TYPES[role]} />
                    </Field>
                    <Field label="Phone (Optional)" htmlFor="phone" icon={Phone}>
                      <input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} autoComplete="tel" className="control !pl-11" placeholder="e.g. +91 98765 43210" />
                    </Field>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Field label="Email" htmlFor="email" error={errors.email} icon={Mail}>
              <input id="email" name="email" type="email" value={formData.email} onChange={handleChange} autoComplete="email" className="control !pl-11" placeholder="you@example.com" {...invalid('email')} />
            </Field>

            <Field label="Password" htmlFor="password" error={errors.password} icon={Lock}>
              <input id="password" name="password" type="password" value={formData.password} onChange={handleChange} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="control !pl-11" placeholder="••••••••" {...invalid('password')} />
            </Field>

            <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
              {loading && <Loader2 className="animate-spin" />}
              {mode === 'login' ? 'Sign in' : 'Create account'}
              {!loading && <ArrowRight />}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}

export default Auth;
