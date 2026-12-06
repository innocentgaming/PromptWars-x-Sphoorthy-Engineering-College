import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/api';

type AuthMode = 'login' | 'register' | 'forgot' | 'verify';

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'Weak', score, color: 'bg-rose-500' };
  if (score === 2) return { label: 'Fair', score, color: 'bg-amber-500' };
  if (score === 3) return { label: 'Good', score, color: 'bg-sky-500' };
  return { label: 'Strong', score, color: 'bg-emerald-500' };
}

export function AuthPage({ initialMode = 'login' }: { initialMode?: AuthMode }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/dashboard');
      } else if (mode === 'register') {
        await register(email, fullName, password);
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        const res = await api.forgotPassword(email);
        setInfo(res.message);
      } else {
        const res = await api.verifyEmail(email, verifyToken);
        setInfo(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHackathonDemo = async () => {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const randBytes = new Uint8Array(12);
      window.crypto.getRandomValues(randBytes);
      const suffix = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
      const demoEmail = `judge_${Date.now()}_${suffix.slice(0, 6)}@demo.scamshield.local`;
      const demoPassword = `Demo!${suffix}`;
      await register(demoEmail, 'Hackathon Judge', demoPassword);
      navigate('/scanner');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo session failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--bg-primary)] text-[var(--text-primary)] tactical-grid">
      <div className="w-full max-w-4xl surface-card rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Trust Panel */}
        <div className="md:col-span-5 bg-[var(--bg-secondary)] border-b md:border-b-0 md:border-r border-[var(--border-subtle)] p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2 font-bold text-lg">
              <div className="p-1.5 rounded-lg bg-sky-500/12 border border-sky-500/25">
                <Shield className="w-5 h-5 text-sky-500" aria-hidden="true" />
              </div>
              <span>ScamShield AI</span>
            </Link>
            <h2 className="text-xl font-extrabold tracking-tight">Privacy-First Threat Analysis</h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Detect. Understand. Stay Protected. Inspect suspicious messages, emails, and domains safely.
            </p>
          </div>

          <ul className="space-y-3 text-xs text-[var(--text-secondary)]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Raw scanned messages are not persisted by default.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>SSRF-safe URL analysis never fetches arbitrary links.</span>
            </li>
            <li className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Session-revocation &amp; user-isolated scan history.</span>
            </li>
          </ul>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              {mode === 'login' && 'Sign in to Console'}
              {mode === 'register' && 'Create Protected Account'}
              {mode === 'forgot' && 'Reset Password'}
              {mode === 'verify' && 'Verify Email Address'}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {mode === 'login' && 'Enter your credentials to access your security dashboard.'}
              {mode === 'register' && 'Register to run 5-layer scam scans and track threat history.'}
              {mode === 'forgot' && 'Enter your account email to request a password reset.'}
              {mode === 'verify' && 'Confirm your verification code to activate email alerts.'}
            </p>
          </div>

          {(mode === 'login' || mode === 'register') && (
            <div
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-muted)]"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfo(null);
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'login'
                    ? 'bg-[var(--bg-elevated)] shadow-sm text-sky-500'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setInfo(null);
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'register'
                    ? 'bg-[var(--bg-elevated)] shadow-sm text-sky-500'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Register
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-500 text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-500 text-xs font-medium"
            >
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="full-name" className="block text-xs font-semibold mb-1.5">
                  Full Name
                </label>
                <input
                  id="full-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-xs font-semibold mb-1.5">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
              />
            </div>

            {(mode === 'login' || mode === 'register') && (
              <div>
                <label htmlFor="password" className="block text-xs font-semibold mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'register' && password.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((bar) => (
                        <span
                          key={bar}
                          className={`h-1 flex-1 rounded-full ${
                            bar <= strength.score ? strength.color : 'bg-[var(--bg-muted)]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-[var(--text-tertiary)]">
                      Password strength: <strong className="text-[var(--text-primary)]">{strength.label}</strong>
                    </p>
                  </div>
                )}
              </div>
            )}

            {mode === 'verify' && (
              <div>
                <label htmlFor="verify-token" className="block text-xs font-semibold mb-1.5">
                  Verification Code
                </label>
                <input
                  id="verify-token"
                  type="text"
                  required
                  minLength={4}
                  value={verifyToken}
                  onChange={(e) => setVerifyToken(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] font-mono text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-semibold text-sm transition-colors"
            >
              {submitting
                ? 'Processing...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : mode === 'forgot'
                      ? 'Send Reset Instructions'
                      : 'Verify Email'}
            </button>

            {(mode === 'login' || mode === 'register') && (
              <button
                type="button"
                onClick={handleHackathonDemo}
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 disabled:opacity-60 text-sky-400 font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hackathon Demo Mode (1-Click Isolated Session)</span>
              </button>
            )}
          </form>

          <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            {mode !== 'forgot' ? (
              <Link to="/forgot-password" onClick={() => setMode('forgot')} className="hover:text-sky-500">
                Forgot password?
              </Link>
            ) : (
              <Link to="/login" onClick={() => setMode('login')} className="hover:text-sky-500">
                Back to Sign In
              </Link>
            )}
            {mode !== 'verify' && (
              <Link to="/verify-email" onClick={() => setMode('verify')} className="hover:text-sky-500">
                Verify email code
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
