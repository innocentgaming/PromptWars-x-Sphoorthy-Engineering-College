import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[var(--bg-primary)] text-[var(--text-primary)] tactical-grid">
      <div className="surface-card rounded-2xl p-8 max-w-md w-full text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6 text-amber-500" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs font-bold text-sky-500">ERROR 404</p>
        <h1 className="text-2xl font-extrabold tracking-tight">Page Not Found</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          The page you requested does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Return Home</span>
        </Link>
      </div>
    </div>
  );
}
