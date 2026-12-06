import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  Eye,
  Globe,
  Lock,
  Mail,
  Menu,
  MessageSquareWarning,
  Moon,
  ScanSearch,
  Shield,
  ShieldAlert,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import { startEphemeralDemoSession } from '../utils/demoSession';
import { Footer } from '../components/Footer';

const PREVIEW_SAMPLES = [
  {
    id: 'sms',
    label: 'Phishing SMS',
    icon: MessageSquareWarning,
    text: 'URGENT: Your SBI KYC is suspended. Enter your OTP at http://sbi-kyc-update.xyz/verify within 2 hours.',
    score: 88,
    level: 'CRITICAL',
    category: 'Credential Theft / Phishing',
    signals: ['OTP Harvesting Request', 'Artificial 2-Hour Urgency', 'Non-Official Domain (.xyz)'],
  },
  {
    id: 'url',
    label: 'Lookalike URL',
    icon: Globe,
    text: 'http://paypa1-security-check.xyz/login',
    score: 82,
    level: 'CRITICAL',
    category: 'Lookalike / Homograph',
    signals: ['Leetspeak Brand Spoof (paypa1)', 'Unencrypted HTTP', 'High-Abuse TLD (.xyz)'],
  },
  {
    id: 'email',
    label: 'Spoofed Email',
    icon: Mail,
    text: 'From: HDFC Alert <security@gmail.com> | SPF: fail | "Verify ATM PIN to avoid account freeze."',
    score: 84,
    level: 'CRITICAL',
    category: 'Impersonation Attack',
    signals: ['Free Webmail Brand Impersonation', 'SPF/DKIM Header Failure', 'ATM PIN Request'],
  },
];

const CATEGORIES = [
  'Phishing Messages',
  'Fraudulent Websites',
  'Fake Offers & Lotteries',
  'Suspicious Emails',
  'SMS & UPI Scams',
  'Social Engineering',
  'Authority Impersonation',
  'Fake Job Offers',
];

const AWARENESS_ARTICLES = [
  {
    tag: 'UPI & Banking',
    title: 'Why Entering a UPI PIN Never Credits Cashback',
    summary: 'Scammers send Collect requests disguised as refunds. Learn how to spot them before approving.',
  },
  {
    tag: 'Impersonation',
    title: 'Recognizing Fake "Digital Arrest" Video Calls',
    summary: 'Law enforcement never conducts arrests or demands money over Skype or WhatsApp video calls.',
  },
  {
    tag: 'Web Security',
    title: 'Spotting Lookalike Domains & Subdomain Spoofs',
    summary: 'How attackers hide fake domains behind trusted brand names like paypal.com.verify-login.xyz.',
  },
];

const FAQS = [
  {
    q: 'Does ScamShield AI visit suspicious URLs directly from my device or server?',
    a: 'No. Arbitrary user-submitted URLs are never fetched by our application server. We inspect domain structure, homographs, DNS safety (SSRF-blocked), and optional reputation APIs safely.',
  },
  {
    q: 'Is my pasted message or email stored permanently?',
    a: 'By default, raw scanned content is not stored. Only a SHA-256 hash and a short redacted preview are retained according to your retention settings.',
  },
  {
    q: 'What does the 0–100 Risk Score mean?',
    a: 'It is a weighted heuristic index combining rule signals, URL indicators, ML classification, and threat intelligence. It is not a statistically calibrated probability.',
  },
  {
    q: 'What should I do if I already lost money in India?',
    a: 'Call the National Cyber Crime Helpline at 1930 immediately, contact your bank’s official fraud line, and file a report at https://cybercrime.gov.in.',
  },
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [previewIdx, setPreviewIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const activePreview = PREVIEW_SAMPLES[previewIdx];

  const handleTryDemo = async () => {
    if (user) {
      navigate('/scanner');
      return;
    }
    setDemoError(null);
    setDemoLoading(true);
    try {
      await startEphemeralDemoSession(register);
      navigate('/scanner');
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Unable to start demo session');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] tactical-grid">
      {/* 1. Sticky Responsive Navbar */}
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-base tracking-tight">
            <div className="p-1.5 rounded-lg bg-sky-500/12 border border-sky-500/25">
              <Shield className="w-4 h-4 text-sky-500" aria-hidden="true" />
            </div>
            <span>ScamShield AI</span>
          </Link>

          <nav aria-label="Marketing navigation" className="hidden md:flex items-center gap-6 text-xs font-semibold text-[var(--text-secondary)]">
            <a href="#top" className="hover:text-[var(--text-primary)]">Home</a>
            <a href="#features" className="hover:text-[var(--text-primary)]">Features</a>
            <a href="#how-it-works" className="hover:text-[var(--text-primary)]">How It Works</a>
            <Link to="/learn" className="hover:text-[var(--text-primary)]">Learn</Link>
            <Link to="/contact" className="hover:text-[var(--text-primary)]">Contact</Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {!user && (
              <Link
                to="/login"
                className="hidden sm:inline-block px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-muted)]"
              >
                Login
              </Link>
            )}
            <Link
              to={user ? '/scanner' : '/register'}
              className="hidden sm:inline-block px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
            >
              {user ? 'Open Scanner' : 'Get Protected'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg border border-[var(--border-subtle)]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile marketing navigation"
            className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-4 flex flex-col gap-3 text-sm font-semibold"
          >
            <a href="#top" onClick={() => setMobileMenuOpen(false)}>Home</a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
            <Link to="/learn" onClick={() => setMobileMenuOpen(false)}>Learn</Link>
            <Link to="/contact" onClick={() => setMobileMenuOpen(false)}>Contact</Link>
            <div className="pt-2 border-t border-[var(--border-subtle)] flex gap-2">
              <Link to="/login" className="flex-1 text-center py-2 rounded-lg border border-[var(--border-subtle)] text-xs">
                Login
              </Link>
              <Link to={user ? '/scanner' : '/register'} className="flex-1 text-center py-2 rounded-lg bg-sky-600 text-white text-xs">
                {user ? 'Open Scanner' : 'Get Protected'}
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* 2. Hero + 3. Interactive Scanner Preview */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-600 dark:text-sky-300 border border-sky-500/25">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Detect. Understand. Stay Protected.</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.08]">
              Don&apos;t Get Scammed.{' '}
              <span className="bg-gradient-to-r from-sky-500 to-indigo-500 bg-clip-text text-transparent">
                Stay One Step Ahead.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
              Detect phishing messages, fraudulent websites, fake offers and digital scams with
              intelligent AI-powered protection.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => void handleTryDemo()}
                disabled={demoLoading}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{demoLoading ? 'Starting Live Demo...' : 'Try Live Demo (No Login)'}</span>
              </button>
              <Link
                to={user ? '/scanner' : '/login'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-muted)] text-sm font-semibold transition-colors"
              >
                <span>{user ? 'Open Scanner' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <span>Learn More</span>
              </a>
            </div>
            {demoError && (
              <p role="alert" className="text-xs text-rose-400">
                {demoError}
              </p>
            )}
          </motion.div>

          {/* 3. Interactive Scanner Preview */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Sample scam previews">
                  {PREVIEW_SAMPLES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={previewIdx === idx}
                      onClick={() => setPreviewIdx(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        previewIdx === idx
                          ? 'bg-sky-500/15 text-sky-500 border border-sky-500/30'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-500 font-mono">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  {activePreview.score}/100 {activePreview.level}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--bg-muted)] font-mono text-xs text-[var(--text-primary)] break-all">
                {activePreview.text}
              </div>

              <div className="space-y-2 text-xs">
                <p className="font-bold text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">
                  Detected Signals ({activePreview.category})
                </p>
                <div className="flex flex-wrap gap-2">
                  {activePreview.signals.map((sig) => (
                    <span
                      key={sig}
                      className="px-2.5 py-1 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-subtle)] font-medium"
                    >
                      {sig}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-[var(--border-subtle)]">
                <span className="text-[11px] text-[var(--text-tertiary)]">Interactive preview • Safe synthetic data</span>
                <Link
                  to={user ? '/scanner' : '/login'}
                  className="text-xs font-semibold text-sky-500 hover:underline inline-flex items-center gap-1"
                >
                  <span>Test in Real Scanner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        {/* 4. Trust & Product Architecture Specs */}
        <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <div>
              <p className="text-2xl font-extrabold font-mono text-sky-500">5 Layers</p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">Rules, URL, ML, Intel &amp; XAI</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold font-mono text-indigo-500">8 Classes</p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">Scam &amp; Phishing Categories</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold font-mono text-emerald-500">SSRF-Safe</p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">Zero Arbitrary Server Fetches</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold font-mono text-amber-500">1930 Ready</p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">India Cybercrime Guidance</p>
            </div>
          </div>
        </section>

        {/* 5. Scam Detection Categories */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Comprehensive Scam Coverage</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Purpose-built detection across messaging, email, web links, financial traps, and social engineering.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CATEGORIES.map((cat) => (
              <div key={cat} className="surface-card rounded-xl p-4 flex items-center gap-2.5 text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />
                <span>{cat}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Product Features */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-5">
          <article className="surface-card rounded-xl p-6 space-y-2.5">
            <ScanSearch className="w-6 h-6 text-sky-500" aria-hidden="true" />
            <h3 className="text-lg font-bold">5 Specialized Scanner Modes</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Dedicated workflows for SMS/messages, website URLs, email headers, fake offers, and social-engineering manipulation.
            </p>
          </article>
          <article className="surface-card rounded-xl p-6 space-y-2.5">
            <Eye className="w-6 h-6 text-indigo-500" aria-hidden="true" />
            <h3 className="text-lg font-bold">Explainable AI Breakdown</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Every scan explains what was detected, why it appears suspicious, exact matched evidence, and what information remains uncertain.
            </p>
          </article>
          <article className="surface-card rounded-xl p-6 space-y-2.5">
            <Lock className="w-6 h-6 text-emerald-500" aria-hidden="true" />
            <h3 className="text-lg font-bold">OWASP &amp; Privacy Controls</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Strict SSRF blocking, XSS sanitization, prompt-injection quarantine, and zero raw-content storage by default.
            </p>
          </article>
        </section>

        {/* 7. How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">How ScamShield AI Works</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { step: '01', title: 'Submit Untrusted Input', desc: 'Paste a suspicious SMS, email with headers, job offer, or website URL.' },
              { step: '02', title: '5-Layer Signal Analysis', desc: 'Rules, homograph URL checks, calibrated ML, and threat intel evaluate signals without fetching unsafe links.' },
              { step: '03', title: 'Act Safely With Clarity', desc: 'Review your 0–100 risk index, evidence cards, and immediate emergency or reporting steps.' },
            ].map((item) => (
              <div key={item.step} className="surface-card rounded-xl p-6 space-y-2">
                <span className="font-mono text-xs font-bold text-sky-500">STEP {item.step}</span>
                <h3 className="text-base font-bold">{item.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 8. Explainable AI Demonstration */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="surface-card rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400">
                <Brain className="w-4 h-4" aria-hidden="true" />
                <span>Explainable AI Architecture</span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">Every Risk Score Answers 5 Plain-English Questions</h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                ScamShield AI never relies solely on an opaque LLM score. Every claim is traced directly to verified rule, URL, or ML signals.
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                ['1. What was detected?', 'Critical Risk (88/100) — Credential Theft'],
                ['2. Why does it look suspicious?', 'Requests OTP + uses lookalike .xyz domain'],
                ['3. Which indicators were found?', 'OTP prompt, 2-hour countdown, insecure HTTP'],
                ['4. What could happen?', 'Account takeover or unauthorized bank debit'],
                ['5. What should you do?', 'Do not click; verify in bank app or call 1930'],
              ].map(([q, a]) => (
                <div key={q} className="p-3.5 rounded-xl bg-[var(--bg-muted)]/60 border border-[var(--border-subtle)] space-y-1">
                  <p className="font-bold text-sky-500">{q}</p>
                  <p className="text-[var(--text-secondary)]">{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 9. Scam Awareness Articles */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-500 mb-1">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Scam Awareness Center</span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">Latest Safety Guides</h2>
            </div>
            <Link to="/learn" className="text-xs font-semibold text-sky-500 hover:underline">
              Explore all 8 categories &amp; quizzes →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {AWARENESS_ARTICLES.map((art) => (
              <article key={art.title} className="surface-card rounded-xl p-5 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold">
                    {art.tag}
                  </span>
                  <h3 className="text-sm font-bold">{art.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{art.summary}</p>
                </div>
                <Link to="/learn" className="text-xs font-semibold text-sky-500 hover:underline">
                  Read Guide →
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* 10. FAQ */}
        <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-4">
          <h2 className="text-2xl font-extrabold tracking-tight text-center mb-6">Frequently Asked Questions</h2>
          {FAQS.map((f, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={f.q} className="surface-card rounded-xl overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-bold"
                >
                  <span>{f.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {f.a}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </main>

      {/* 11. Professional Footer */}
      <Footer />
    </div>
  );
}
