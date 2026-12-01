import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  TrendingUp,
  Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSubmit } from '../hooks/useQuery';
import { Field } from '../components/ui';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'superadmin@estatehub.com', password: 'Admin@123' },
  { label: 'Admin', email: 'admin@estatehub.com', password: 'Admin@123' },
  { label: 'Sales Agent', email: 'rahul@estatehub.com', password: 'Agent@123' }
];

const HERO_POINTS = [
  { icon: Building2, title: 'One property pipeline', text: 'Listings, images, pricing and availability in a single register.' },
  { icon: Users, title: 'Every lead accounted for', text: 'Assign, follow up, convert and never lose track of a buyer.' },
  { icon: TrendingUp, title: 'Revenue you can see', text: 'Deals, collections and performance reports that update live.' }
];

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const { busy, error: submitError, submit } = useSubmit();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (params.get('expired')) {
      toast.warning('Session expired', 'Please sign in again to continue.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (user) {
    const target = location.state?.from || '/dashboard';
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = await submit(() => login({ email: email.trim(), password }));
    if (result) {
      toast.success('Welcome back', `Signed in as ${result.fullName}.`);
      const target = location.state?.from || '/dashboard';
      navigate(target, { replace: true });
    }
  };

  const fillDemo = (account) => {
    setEmail(account.email);
    setPassword(account.password);
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="auth-brand">
          <span className="brand-mark">
            <ShieldCheck size={22} />
          </span>
          <div>
            <strong>EstateHub</strong>
            <div style={{ fontSize: '0.7rem', letterSpacing: '0.14em', color: '#94a3b8', textTransform: 'uppercase' }}>
              Real Estate CRM
            </div>
          </div>
        </div>

        <div className="auth-hero-copy">
          <h1>
            Close more deals with a CRM built <em>for property teams</em>.
          </h1>
          <p>
            Manage listings, leads, site visits, follow-ups and revenue from one workspace designed for
            fast-moving real estate businesses.
          </p>

          <div className="auth-points">
            {HERO_POINTS.map((point) => {
              const Icon = point.icon;
              return (
                <div className="auth-point" key={point.title}>
                  <span className="auth-point-icon">
                    <Icon size={16} />
                  </span>
                  <div>
                    <strong>{point.title}</strong>
                    <span>{point.text}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="auth-hero-foot">© {new Date().getFullYear()} EstateHub CRM · Built with Spring Boot &amp; React</div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h2>Sign in to your workspace</h2>
          <p className="muted">Use your work email to access the CRM.</p>

          {submitError ? (
            <div className="alert alert-error" style={{ marginTop: 16 }}>
              {submitError}
            </div>
          ) : null}

          <form className="auth-form" onSubmit={handleSubmit}>
            <Field label="Email address" required htmlFor="email">
              <div className="input-icon">
                <Mail size={16} />
                <input
                  id="email"
                  className="input"
                  type="email"
                  autoComplete="username"
                  placeholder="you@estatehub.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </Field>

            <Field label="Password" required htmlFor="password">
              <div className="input-icon">
                <Lock size={16} />
                <input
                  id="password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  style={{ paddingRight: 40 }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--muted)',
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                    padding: 4
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            <div className="auth-meta">
              <label className="checkbox-row">
                <input type="checkbox" defaultChecked /> Remember me
              </label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={busy} style={{ height: 44 }}>
              {busy ? <span className="spinner sm light" /> : null}
              {busy ? 'Signing in…' : 'Sign in'}
              {!busy ? <ArrowRight size={16} /> : null}
            </button>
          </form>

          <div className="auth-demo">
            <strong>
              <KeyRound size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
              Demo accounts — tap to fill
            </strong>
            {DEMO_ACCOUNTS.map((account) => (
              <div className="demo-account" key={account.email}>
                <div>
                  <div style={{ fontWeight: 600 }}>{account.label}</div>
                  <code>{account.email}</code>
                </div>
                <button type="button" className="btn btn-secondary btn-xs" onClick={() => fillDemo(account)}>
                  Use
                </button>
              </div>
            ))}
            <p className="tiny muted" style={{ marginTop: 8 }}>
              <CheckCircle2 size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> Passwords are hashed with BCrypt;
              reset tokens expire after 30 minutes.
            </p>
          </div>

          <p className="auth-switch">
            New sales agent? <Link to="/login">Ask an admin to create your account.</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
