import { Laptop } from 'lucide-react';
import type { SessionInfo } from '../types/api';

interface SessionManagementCardProps {
  sessions: SessionInfo[];
  onRevoke: (sessionId: string) => void;
}

export function SessionManagementCard({ sessions, onRevoke }: SessionManagementCardProps) {
  return (
    <section className="surface-card rounded-xl p-6 space-y-3">
      <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
        <Laptop className="w-4 h-4 text-emerald-500" aria-hidden="true" />
        <span>Active Sessions ({sessions.length})</span>
      </h2>
      <ul className="divide-y divide-[var(--border-subtle)] text-xs">
        {sessions.map((s) => (
          <li key={s.id} className="py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium truncate">
                {s.user_agent} {s.is_current && <span className="text-emerald-500 font-mono">(Current)</span>}
              </p>
              <p className="text-[var(--text-tertiary)] font-mono">
                Created: {new Date(s.created_at).toLocaleString()}
              </p>
            </div>
            {!s.is_current && (
              <button
                type="button"
                onClick={() => onRevoke(s.id)}
                className="px-2.5 py-1 rounded-lg border border-rose-500/30 text-rose-500 font-semibold hover:bg-rose-500/10"
              >
                Revoke
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
