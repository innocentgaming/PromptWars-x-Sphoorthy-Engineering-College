import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Gift,
  Globe,
  Lock,
  Mail,
  MessageSquareWarning,
  ScanSearch,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import type { ScanMode } from '../types/api';
import { PageHeader } from '../components/PageHeader';

const MODES: Array<{ id: ScanMode; label: string; icon: typeof MessageSquareWarning; desc: string; instructions: string }> = [
  {
    id: 'text',
    label: 'Text / SMS',
    icon: MessageSquareWarning,
    desc: 'SMS, WhatsApp, or Telegram',
    instructions: 'Paste the suspicious SMS, WhatsApp, or Telegram message. We check for OTP/PIN requests, fake KYC, delivery lures, and embedded links.',
  },
  {
    id: 'url',
    label: 'Website URL',
    icon: Globe,
    desc: 'Domain & homograph check',
    instructions: 'Enter an HTTP or HTTPS URL. Our SSRF-protected analyzer inspects lookalikes, IP literals, TLDs, and reputation feeds without fetching the page.',
  },
  {
    id: 'email',
    label: 'Email',
    icon: Mail,
    desc: 'Sender, body, links & headers',
    instructions: 'Provide sender details, subject, body, embedded links, and optional SPF/DKIM/DMARC headers to detect spoofing and credential harvesting.',
  },
  {
    id: 'offer',
    label: 'Fake Offer',
    icon: Gift,
    desc: 'Prizes, lotteries & crypto',
    instructions: 'Paste promotional messages, prize notifications, job offers, or investment pitches to detect advance-fee traps and unrealistic returns.',
  },
  {
    id: 'social_engineering',
    label: 'Social Eng.',
    icon: Users,
    desc: 'Impersonation & coercion',
    instructions: 'Paste messages involving authority impersonation, secrecy demands, remote-access requests (AnyDesk/TeamViewer), or emotional urgency.',
  },
];

export function ScannerPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<ScanMode>('text');
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderName, setSenderName] = useState('');
  const [subject, setSubject] = useState('');
  const [linksText, setLinksText] = useState('');
  const [headersText, setHeadersText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeModeMeta = MODES.find((m) => m.id === mode) ?? MODES[0];

  const loadSample = () => {
    setError(null);
    if (mode === 'url') {
      setUrl('http://paypa1-security-check.xyz/login');
      setContent('');
    } else if (mode === 'email') {
      setSenderEmail('alert.hdfc@gmail.com');
      setSenderName('HDFC Bank Security');
      setSubject('URGENT: Your KYC is suspended');
      setContent(
        'Dear customer, your KYC is pending. Enter your OTP and ATM PIN at http://hdfc-kyc-update.xyz/verify within 2 hours.'
      );
      setHeadersText('Authentication-Results: spf=fail dkim=fail');
    } else if (mode === 'offer') {
      setContent(
        'CONGRATULATIONS! You are the lucky winner of Rs 50,000 cash prize and a FREE iPhone! Pay Rs 999 processing fee at http://prize-claim-win.top'
      );
    } else if (mode === 'social_engineering') {
      setContent(
        'This is Inspector Sharma from Cyber Crime Cell. Your Aadhaar is linked to money laundering. Stay on video call, do not tell anyone, and install AnyDesk.'
      );
    } else {
      setContent(
        'URGENT: Your SBI netbanking account will be blocked today. Share your OTP at http://sbi-kyc-online.xyz/auth immediately.'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const parsedLinks = linksText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const result = await api.runScan({
        scan_mode: mode,
        content,
        url: url || undefined,
        sender_email: senderEmail || undefined,
        sender_name: senderName || undefined,
        subject: subject || undefined,
        headers_text: headersText || undefined,
        links: parsedLinks.length > 0 ? parsedLinks : undefined,
      });
      navigate(`/analysis/${result.scan_id}`, { state: { result } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="5-Layer Detection Engine"
        title="AI Scam Scanner"
        description="Paste suspicious content below. URLs are inspected statically and via reputation APIs—never fetched by our server."
        action={
          <button
            type="button"
            onClick={loadSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold hover:bg-[var(--bg-muted)] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />
            <span>Load Safe Synthetic Sample</span>
          </button>
        }
      />

      {/* Segmented Mode Tabs */}
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5"
        role="tablist"
        aria-label="Scanner analysis modes"
      >
        {MODES.map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(m.id)}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                active
                  ? 'bg-sky-500/12 border-sky-500/45 text-sky-600 dark:text-sky-300 shadow-sm'
                  : 'surface-card hover:border-[var(--border-strong)]'
              }`}
            >
              <Icon className="w-4 h-4 mb-2" aria-hidden="true" />
              <div className="text-sm font-bold">{m.label}</div>
              <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{m.desc}</div>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-500 text-sm"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {submitting && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-sky-500 text-xs font-mono"
        >
          Running 5-layer inspection (rules, SSRF-safe URL analysis, ML classifier, threat intel, explainable AI)...
        </div>
      )}

      <form onSubmit={handleSubmit} className="surface-card rounded-xl p-6 space-y-5">
        <div className="p-3 rounded-lg bg-[var(--bg-muted)]/70 border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">{activeModeMeta.label}:</strong> {activeModeMeta.instructions}
        </div>
        {mode === 'url' && (
          <div>
            <label htmlFor="scan-url" className="block text-xs font-semibold uppercase tracking-wider mb-2">
              Website URL to Inspect
            </label>
            <input
              id="scan-url"
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example-login-verify.xyz/auth"
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] font-mono text-sm"
            />
          </div>
        )}

        {mode === 'email' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sender-email" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                Sender Email
              </label>
              <input
                id="sender-email"
                type="text"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="support@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="sender-name" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                Sender Display Name
              </label>
              <input
                id="sender-name"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="HDFC Bank Alerts"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="email-subject" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                Email Subject
              </label>
              <input
                id="email-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="URGENT: Verify your account"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="scan-content" className="block text-xs font-semibold uppercase tracking-wider">
              {mode === 'url' ? 'Optional Context / Notes' : 'Message or Email Content'}
            </label>
            <span className="text-[11px] font-mono text-[var(--text-tertiary)] tabular-nums">
              {content.length} / 20,000
            </span>
          </div>
          <textarea
            id="scan-content"
            rows={6}
            required={mode !== 'url'}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Paste the suspicious SMS, email body, job offer, or message here..."
            className="w-full px-4 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm leading-relaxed"
          />
        </div>

        {mode === 'email' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="email-links" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                Optional Embedded Links (comma or newline separated)
              </label>
              <input
                id="email-links"
                type="text"
                value={linksText}
                onChange={(e) => setLinksText(e.target.value)}
                placeholder="https://example-verify.xyz/login"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="email-headers" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                Optional Email Headers (SPF / DKIM / Reply-To)
              </label>
              <textarea
                id="email-headers"
                rows={3}
                value={headersText}
                onChange={(e) => setHeadersText(e.target.value)}
                placeholder="Authentication-Results: spf=fail ..."
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] font-mono text-xs"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <p className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
            <span>Raw content is not stored permanently by default.</span>
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-semibold text-sm transition-colors"
          >
            <ScanSearch className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'Analyzing...' : 'Analyze Now'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
