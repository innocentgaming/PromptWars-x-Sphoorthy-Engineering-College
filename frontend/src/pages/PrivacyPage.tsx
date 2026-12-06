import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { Footer } from '../components/Footer';

export function PrivacyPage() {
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
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">Privacy Policy</h1>
        <p><strong>1. Minimal Data Retention:</strong> By default, ScamShield AI does not store raw scanned message or email bodies. Only a SHA-256 content hash, a bounded redacted preview, and detection indicators are saved for your scan history.</p>
        <p><strong>2. User Controls:</strong> You can adjust retention days, export all your scan records as JSON/CSV, or permanently delete your account from Settings at any time.</p>
        <p><strong>3. URL &amp; Network Safety:</strong> Submitted URLs are inspected statically and via configured reputation APIs; our server never fetches arbitrary user-provided URLs.</p>
      </main>
      <Footer />
    </div>
  );
}
