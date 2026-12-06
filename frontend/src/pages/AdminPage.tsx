import { useEffect, useState } from 'react';
import { AlertOctagon, Brain, Flag, ShieldCheck, Users } from 'lucide-react';
import { api } from '../services/api';
import type { AdminOverview } from '../types/api';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { useToast } from '../hooks/useToast';

export function AdminPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAdminOverview()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Access denied'));
  }, []);

  const toggleUserActive = async (userId: string, currentActive: boolean) => {
    try {
      const updated = await api.adminUpdateUser(userId, { is_active: !currentActive });
      setData((prev) =>
        prev
          ? {
              ...prev,
              users: prev.users.map((u) => (u.id === userId ? { ...u, is_active: updated.is_active } : u)),
            }
          : prev
      );
      showToast('User status updated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  if (error) {
    return (
      <div role="alert" className="p-5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-500 text-sm">
        {error}
      </div>
    );
  }

  if (!data) return <p className="p-6 text-sm text-[var(--text-secondary)]">Loading admin console...</p>;

  const stressMetrics = (data.model_metrics as { unseen_stress_test?: { binary_metrics?: Record<string, number>; category_accuracy?: number } })?.unseen_stress_test;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Role-Based Administration"
        title="Admin Security Console"
        description="User management, ML model evaluation metrics, abuse reports, and security audit trail."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={data.total_users} icon={Users} tone="sky" />
        <StatCard label="Total Scans" value={data.total_scans} icon={ShieldCheck} tone="indigo" />
        <StatCard label="Critical Scans" value={data.critical_scans} icon={AlertOctagon} tone="rose" />
        <StatCard label="User Reports" value={data.total_reports} icon={Flag} tone="amber" />
      </div>

      {/* ML Model Evaluation Metrics */}
      {stressMetrics?.binary_metrics && (
        <section className="surface-card rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
            <Brain className="w-4 h-4 text-indigo-500" aria-hidden="true" />
            <span>Model Evaluation (Unseen Stress Test)</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[var(--bg-muted)]">
              <p className="text-[var(--text-tertiary)]">Precision</p>
              <p className="text-lg font-extrabold font-mono">{stressMetrics.binary_metrics.precision}</p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-muted)]">
              <p className="text-[var(--text-tertiary)]">Recall</p>
              <p className="text-lg font-extrabold font-mono">{stressMetrics.binary_metrics.recall}</p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-muted)]">
              <p className="text-[var(--text-tertiary)]">F1 Score</p>
              <p className="text-lg font-extrabold font-mono">{stressMetrics.binary_metrics.f1_score}</p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-muted)]">
              <p className="text-[var(--text-tertiary)]">Brier Score</p>
              <p className="text-lg font-extrabold font-mono">{stressMetrics.binary_metrics.brier_score}</p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-muted)]">
              <p className="text-[var(--text-tertiary)]">Category Acc.</p>
              <p className="text-lg font-extrabold font-mono">{stressMetrics.category_accuracy}</p>
            </div>
          </div>
        </section>
      )}

      {/* User Management */}
      <section className="surface-card rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          User Management ({data.users.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase">
              <tr>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-3 font-semibold">{u.full_name}</td>
                  <td className="py-2.5 pr-3 font-mono">{u.email}</td>
                  <td className="py-2.5 pr-3 uppercase font-mono">{u.role}</td>
                  <td className="py-2.5 pr-3">
                    <span className={u.is_active ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                      {u.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleUserActive(u.id, u.is_active)}
                      className="px-2.5 py-1 rounded-md border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
                    >
                      {u.is_active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="surface-card rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Recent Audit Events
          </h2>
          <ul className="divide-y divide-[var(--border-subtle)] text-xs">
            {data.recent_audit_events.map((ev) => (
              <li key={ev.id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-mono font-semibold text-sky-500">{ev.action}</span>
                <span className="text-[var(--text-secondary)]">{ev.resource_type}</span>
                <span className="font-mono text-[var(--text-tertiary)]">
                  {new Date(ev.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="surface-card rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Abuse &amp; Feedback Reports
          </h2>
          {data.recent_reports.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No reports submitted yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] text-xs">
              {data.recent_reports.map((rep) => (
                <li key={rep.id} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase text-amber-500">{rep.report_type}</span>
                    <span className="font-mono text-[var(--text-tertiary)]">{rep.status}</span>
                  </div>
                  <p className="text-[var(--text-secondary)]">{rep.notes}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
