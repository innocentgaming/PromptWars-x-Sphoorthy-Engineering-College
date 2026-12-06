import { useEffect, useState } from 'react';
import { Activity, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { PageHeader } from '../components/PageHeader';
import { EmptyState } from '../components/EmptyState';
import { PageLoading } from '../components/PageState';

export function ThreatIntelPage() {
  const [data, setData] = useState<{
    providers: Record<string, string>;
    recent_lookups: Array<Record<string, unknown>>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getThreatIntelStatus()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoading label="Loading threat intelligence" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reputation & Feeds"
        title="Threat Intelligence"
        description="Live configuration status of reputation providers and recent URL lookups. Unavailable providers are never reported as clean."
      />

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data &&
          Object.entries(data.providers).map(([name, status]) => {
            const healthy = status === 'online' || status.startsWith('configured');
            return (
              <div key={name} className="surface-card rounded-xl p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-[var(--text-tertiary)]">
                    Provider
                  </p>
                  <p className="text-sm font-bold capitalize mt-1">{name.replace(/_/g, ' ')}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold border ${
                    healthy
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                      : 'bg-[var(--bg-muted)] text-[var(--text-tertiary)] border-[var(--border-subtle)]'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  {status}
                </span>
              </div>
            );
          })}
      </section>

      <section className="surface-card rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-sky-500" aria-hidden="true" />
          <span>Recent Intelligence Lookups</span>
        </h2>
        {!data || data.recent_lookups.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No intelligence lookups yet"
            description="Scan a website URL or message containing links to populate this log."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2.5">Provider</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Verdict</th>
                  <th className="px-3 py-2.5">Checked At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {data.recent_lookups.map((item) => (
                  <tr key={String(item.id)}>
                    <td className="px-3 py-2.5 capitalize font-medium">{String(item.provider).replace(/_/g, ' ')}</td>
                    <td className="px-3 py-2.5 font-mono text-xs">{String(item.status)}</td>
                    <td className="px-3 py-2.5 font-mono text-xs">{String(item.verdict)}</td>
                    <td className="px-3 py-2.5 text-xs font-mono text-[var(--text-tertiary)]">
                      {new Date(String(item.checked_at)).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
