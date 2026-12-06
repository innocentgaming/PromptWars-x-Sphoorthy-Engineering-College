import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { Footer } from '../components/Footer';

export function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] h-16 px-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-base">
          <Shield className="w-5 h-5 text-sky-500" aria-hidden="true" />
          <span>ScamShield AI</span>
        </Link>
        <Link to="/" className="text-xs font-semibold text-sky-500 hover:underline">Back Home</Link>
      </header>
      <main className="flex-1 max-w-3xl mx-auto px-6 py-12 space-y-5 text-sm text-[var(--text-secondary)]">
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">Terms &amp; Conditions</h1>
        <p><strong>1. Decision-Support Tool:</strong> ScamShield AI provides heuristic risk scores (0–100) and explainable indicators to assist users in evaluating suspicious content. A low-risk score does not guarantee safety.</p>
        <p><strong>2. Acceptable Use:</strong> Do not use the platform for unauthorized scanning of internal networks or automated abuse; rate limits and SSRF protections are enforced.</p>
        <p><strong>3. Emergency Incidents:</strong> In case of financial fraud, contact your bank and official cybercrime authorities (India Helpline 1930 / cybercrime.gov.in) immediately.</p>
      </main>
      <Footer />
    </div>
  );
}
