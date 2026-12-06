import { Activity, ShieldAlert, ShieldCheck } from 'lucide-react';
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
import type { DashboardStats } from '../types/api';
import { EmptyState } from './EmptyState';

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

export function DashboardCharts({ stats }: { stats: DashboardStats }) {
  const riskChartData = Object.entries(stats.risk_distribution).map(([name, value]) => ({
    name,
    value,
  }));

  const categoryChartData = Object.entries(stats.category_distribution).map(([name, count]) => ({
    name: name.replace(/_/g, ' '),
    count,
  }));

  const riskSummary = riskChartData.map((r) => `${r.name}: ${r.value}`).join(', ');
  const categorySummary = categoryChartData.map((c) => `${c.name}: ${c.count}`).join(', ');
  const trendSummary = stats.daily_trends
    .map((t) => `${t.date}: ${t.scans} scans, ${t.threats} threats`)
    .join('; ');

  return (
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
          <>
            <p className="sr-only">Risk distribution summary: {riskSummary}</p>
            <div className="h-60" aria-hidden="true">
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
          </>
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
          <>
            <p className="sr-only">Scam categories summary: {categorySummary}</p>
            <div className="h-60" aria-hidden="true">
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
          </>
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
          <>
            <p className="sr-only">Detection trends summary: {trendSummary}</p>
            <div className="h-60" aria-hidden="true">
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
          </>
        )}
      </section>
    </div>
  );
}
