import { Link } from 'react-router-dom';
import { Shield, Target, Users } from 'lucide-react';
import { Footer } from '../components/Footer';

export function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] h-16 px-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-base">
          <Shield className="w-5 h-5 text-sky-500" aria-hidden="true" />
          <span>ScamShield AI</span>
        </Link>
        <Link to="/scanner" className="text-xs font-semibold text-sky-500 hover:underline">Open Scanner</Link>
      </header>
      <main className="flex-1 max-w-4xl mx-auto px-6 py-12 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-wider text-sky-500">About ScamShield AI</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Helping People Make Safer Digital Decisions</h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            ScamShield AI combines rule-based heuristics, URL/homograph inspection, calibrated machine learning,
            threat intelligence, and explainable AI to identify digital scams—and clearly explain why content is risky.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="surface-card rounded-xl p-6 space-y-2">
            <Target className="w-6 h-6 text-sky-500" aria-hidden="true" />
            <h2 className="text-base font-bold">Our Mission</h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Make enterprise-grade scam detection understandable to everyday users, with transparent evidence and
              actionable emergency steps including India Cyber Crime Helpline 1930.
            </p>
          </div>
          <div className="surface-card rounded-xl p-6 space-y-2">
            <Users className="w-6 h-6 text-indigo-500" aria-hidden="true" />
            <h2 className="text-base font-bold">Security &amp; Privacy First</h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              We never fetch arbitrary user-supplied URLs from our server (SSRF-safe) and do not retain raw message
              content by default.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
