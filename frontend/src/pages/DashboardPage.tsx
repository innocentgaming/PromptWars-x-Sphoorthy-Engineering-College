import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { DashboardStats } from '../types/api';
import { RiskBadge } from '../components/RiskBadge';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { EmptyState } from '../components/EmptyState';

const RISK_COLORS: Record<string, string> = {
  Low: '#10b981',
  Moderate: '#f59e0b',
  High: '#f97316',
  Critical: '#f43f5e',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#0d162b',
  border: '1px solid rgba(148,163,184,0.22)',
  borderRadius: '0.75rem',
  color: '#f1f5f9',
  fontSize: '12px',
};

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboardStats()
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="h-14 w-72 rounded-xl bg-[var(--bg-muted)] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-[var(--bg-muted)] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div role="alert" className="p-4 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-500 text-sm">
        {error || 'Dashboard unavailable'}
      </div>
    );
  }

  const riskChartData = Object.entries(stats.risk_distribution).map(([name, value]) => ({
    name,
    value,
  }));

  const categoryChartData = Object.entries(stats.category_distribution).map(([name, count]) => ({
    name: name.replace(/_/g, ' '),
    count,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Security Operations"
        title="Security Dashboard"
        description="Real-time telemetry across your scanned messages, URLs, emails, and detection engine layers."
        action={
          <Link
            to="/scanner"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold transition-colors"
          >
            <ScanSearch className="w-4 h-4" aria-hidden="true" />
            <span>New Scam Scan</span>
          </Link>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Scans"
          value={stats.total_scans}
          caption="User-isolated scan records"
          icon={ShieldCheck}
          tone="sky"
        />
        <StatCard
          label="Threats Detected"
          value={stats.threats_detected}
          caption="Moderate, High & Critical"
          icon={ShieldAlert}
          tone="amber"
        />
        <StatCard
          label="Critical Alerts"
          value={stats.critical_alerts}
          caption="Immediate action advised"
          icon={AlertOctagon}
          tone="rose"
        />
        <StatCard
          label="Low-Risk Scans"
          value={stats.low_risk_scans ?? stats.risk_distribution?.Low ?? 0}
          caption="No strong indicators found"
          icon={Activity}
          tone="emerald"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Risk Distribution
            </h2>
          </div>
          {stats.total_scans === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No scans yet"
              description="Run your first scan to populate risk distribution."
            />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {riskChartData.map((entry) => (
                      <Cell key={entry.name} fill={RISK_COLORS[entry.name] || '#38bdf8'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="surface-card rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Scam Categories
          </h2>
          {categoryChartData.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No categories yet"
              description="Category breakdown appears after scanning."
            />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="surface-card rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Detection Trends
          </h2>
          {stats.daily_trends.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No trend data"
              description="Daily scan volume and threat counts appear here."
            />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.daily_trends}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Area type="monotone" dataKey="scans" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.18} />
                  <Area type="monotone" dataKey="threats" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Recent Scans & System Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 surface-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Recent Scans
            </h2>
            <Link
              to="/history"
              className="text-xs font-semibold text-sky-500 hover:underline inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          {stats.recent_scans.length === 0 ? (
            <EmptyState
              icon={ScanSearch}
              title="No recent scans"
              description="Submit a suspicious message, URL, or email to inspect it."
              action={
                <Link
                  to="/scanner"
                  className="px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold"
                >
                  Open AI Scanner
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {stats.recent_scans.map((scan) => (
                <li
                  key={scan.scan_id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/analysis/${scan.scan_id}`}
                      className="text-sm font-semibold hover:text-sky-500 truncate block"
                    >
                      {scan.redacted_preview || '(No preview)'}
                    </Link>
                    <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                      <span className="uppercase font-mono">{scan.scan_mode}</span> •{' '}
                      <span className="capitalize">{scan.scam_category.replace(/_/g, ' ')}</span>
                    </p>
                  </div>
                  <RiskBadge level={scan.risk_level} score={scan.risk_score} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="surface-card rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            System Health
          </h2>
          <ul className="space-y-2 text-xs">
            {Object.entries(stats.provider_health).map(([key, status]) => {
              const healthy = status === 'online' || status.startsWith('configured');
              return (
                <li
                  key={key}
                  className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)] last:border-0"
                >
                  <span className="capitalize font-medium text-[var(--text-secondary)]">
                    {key.replace(/_/g, ' ')}
                  </span>
                  <span
                    className={`font-mono px-2 py-0.5 rounded-md border ${
                      healthy
                        ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                        : 'bg-[var(--bg-muted)] text-[var(--text-tertiary)] border-[var(--border-subtle)]'
                    }`}
                  >
                    {status}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
