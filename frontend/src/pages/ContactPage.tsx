import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Mail, Send, Shield } from 'lucide-react';
import { Footer } from '../components/Footer';
import { api } from '../services/api';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.submitContact({ name, email, message });
      setSent(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send inquiry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] h-16 px-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-base">
          <Shield className="w-5 h-5 text-sky-500" aria-hidden="true" />
          <span>ScamShield AI</span>
        </Link>
        <Link to="/" className="text-xs font-semibold text-sky-500 hover:underline">Back Home</Link>
      </header>
      <main className="flex-1 max-w-2xl mx-auto w-full px-6 py-12 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-wider text-sky-500">Contact &amp; Support</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Get in Touch</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Questions, security disclosures, or feedback? Send us a message below. For active financial fraud in India,
            call <strong>1930</strong> immediately.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {sent ? (
          <div role="status" className="surface-card rounded-xl p-6 flex items-center gap-3 text-emerald-500">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold">{sent}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="surface-card rounded-xl p-6 space-y-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-semibold mb-1.5">Your Name</label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-xs font-semibold mb-1.5">Email Address</label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="contact-msg" className="block text-xs font-semibold mb-1.5">Message</label>
              <textarea
                id="contact-msg"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-sm font-semibold"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Sending...' : 'Send Message'}</span>
            </button>
          </form>
        )}

        <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
          <Mail className="w-4 h-4" aria-hidden="true" />
          <span>Security contact: security@scamshield.local</span>
        </div>
      </main>
      <Footer />
    </div>
  );
}
