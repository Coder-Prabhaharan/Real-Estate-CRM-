import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Copy, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { authApi } from '../api/auth';
import { useToast } from '../context/ToastContext';
import { useSubmit } from '../hooks/useQuery';
import { Field } from '../components/ui';
import { formatDateTime } from '../utils/format';

export default function ForgotPassword() {
  const toast = useToast();
  const navigate = useNavigate();
  const { busy, error, submit } = useSubmit();

  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState('');

  const requestToken = async (event) => {
    event.preventDefault();
    const result = await submit(() => authApi.forgotPassword({ email: email.trim() }));
    if (result) {
      setResetToken(result.resetToken || '');
      setExpiresAt(result.expiresAt || null);
      setToken(result.resetToken || '');
      setStep('reset');
      toast.success('Reset token generated', 'Use the token below to choose a new password.');
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setLocalError('');
    if (newPassword.length < 8) {
      setLocalError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }
    const result = await submit(() => authApi.resetPassword({ token: token.trim(), newPassword }));
    if (result) {
      toast.success('Password updated', 'You can now sign in with your new password.');
      navigate('/login', { replace: true });
    }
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
            Locked out? <em>Let&apos;s fix that.</em>
          </h1>
          <p>
            Enter the email address linked to your account and we&apos;ll generate a one-time reset token so you can set a
            new password straight away.
          </p>
          <div className="auth-points">
            <div className="auth-point">
              <span className="auth-point-icon">
                <KeyRound size={16} />
              </span>
              <div>
                <strong>Single-use tokens</strong>
                <span>Tokens expire after 30 minutes and can only be used once.</span>
              </div>
            </div>
            <div className="auth-point">
              <span className="auth-point-icon">
                <ShieldCheck size={16} />
              </span>
              <div>
                <strong>Secure by default</strong>
                <span>Every password is hashed with BCrypt before it is stored.</span>
              </div>
            </div>
          </div>
        </div>
        <div className="auth-hero-foot">© {new Date().getFullYear()} EstateHub CRM</div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <Link to="/login" className="link-btn" style={{ marginBottom: 16 }}>
            <ArrowLeft size={14} /> Back to sign in
          </Link>

          {step === 'request' ? (
            <>
              <h2>Reset your password</h2>
              <p className="muted">We&apos;ll verify your account and generate a reset token.</p>

              {error ? <div className="alert alert-error mt-4">{error}</div> : null}

              <form className="auth-form" onSubmit={requestToken}>
                <Field label="Email address" required htmlFor="reset-email">
                  <div className="input-icon">
                    <Mail size={16} />
                    <input
                      id="reset-email"
                      className="input"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@estatehub.com"
                      required
                    />
                  </div>
                </Field>
                <button type="submit" className="btn btn-primary btn-block" disabled={busy} style={{ height: 44 }}>
                  {busy ? <span className="spinner sm light" /> : null}
                  {busy ? 'Generating…' : 'Generate reset token'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h2>Choose a new password</h2>
              <p className="muted">Paste the token you were given, then set a strong password.</p>

              {error ? <div className="alert alert-error mt-4">{error}</div> : null}

              {resetToken ? (
                <div className="alert alert-info" style={{ marginTop: 16, display: 'block' }}>
                  <div style={{ fontWeight: 650, marginBottom: 4 }}>
                    Development reset token
                    {expiresAt ? <span className="tiny" style={{ fontWeight: 400 }}> · expires {formatDateTime(expiresAt)}</span> : null}
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
                    <code style={{ wordBreak: 'break-all', fontSize: '0.72rem', flex: 1 }}>{resetToken}</code>
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      onClick={() => {
                        navigator.clipboard?.writeText(resetToken);
                        toast.info('Copied', 'Reset token copied to clipboard.');
                      }}
                    >
                      <Copy size={12} /> Copy
                    </button>
                  </div>
                </div>
              ) : null}

              <form className="auth-form" onSubmit={resetPassword}>
                <Field label="Reset token" required htmlFor="token">
                  <input
                    id="token"
                    className="input"
                    value={token}
                    onChange={(event) => setToken(event.target.value)}
                    placeholder="Paste reset token"
                    required
                  />
                </Field>
                <Field label="New password" required htmlFor="new-password">
                  <input
                    id="new-password"
                    className="input"
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    minLength={8}
                    required
                  />
                </Field>
                <Field label="Confirm new password" required error={localError} htmlFor="confirm-password">
                  <input
                    id="confirm-password"
                    className="input"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Repeat your new password"
                    minLength={8}
                    required
                  />
                </Field>
                <button type="submit" className="btn btn-primary btn-block" disabled={busy} style={{ height: 44 }}>
                  {busy ? <span className="spinner sm light" /> : null}
                  {busy ? 'Updating…' : 'Update password'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={() => {
                    setStep('request');
                    setToken('');
                    setNewPassword('');
                    setConfirmPassword('');
                    setLocalError('');
                  }}
                >
                  Use a different email
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
