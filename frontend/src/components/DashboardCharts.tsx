import { Activity, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { DashboardStats } from '../types/api';
import { EmptyState } from './EmptyState';

const RISK_COLORS: Record<string, string> = {
  Low: '#10b981',
  Moderate: '#f59e0b',
  High: '#f97316',
  Critical: '#f43f5e',
};

export function DashboardCharts({ stats }: { stats: DashboardStats }) {
  const riskChartData = Object.entries(stats.risk_distribution).map(([name, value]) => ({
    name,
    value,
  }));
  const totalRisk = Math.max(1, riskChartData.reduce((acc, d) => acc + d.value, 0));

  const categoryChartData = Object.entries(stats.category_distribution).map(([name, count]) => ({
    name: name.replace(/_/g, ' '),
    count,
  }));
  const maxCat = Math.max(1, ...categoryChartData.map((c) => c.count));

  const maxTrend = Math.max(1, ...stats.daily_trends.map((t) => Math.max(t.scans, t.threats)));

  const riskSummary = riskChartData.map((r) => `${r.name}: ${r.value}`).join(', ');
  const categorySummary = categoryChartData.map((c) => `${c.name}: ${c.count}`).join(', ');
  const trendSummary = stats.daily_trends
    .map((t) => `${t.date}: ${t.scans} scans, ${t.threats} threats`)
    .join('; ');

  // Build SVG donut segments
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* 1. Risk Distribution Donut */}
      <section className="surface-card rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Risk Distribution
        </h2>
        {stats.total_scans === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No scans yet"
            description="Run your first scan to populate risk distribution."
          />
        ) : (
          <>
            <p className="sr-only">Risk distribution summary: {riskSummary}</p>
            <div className="h-60 flex flex-col items-center justify-center gap-4">
              <svg viewBox="0 0 180 180" className="w-40 h-40" role="img" aria-label={`Risk distribution donut: ${riskSummary}`}>
                <circle cx="90" cy="90" r={radius} fill="none" stroke="var(--bg-muted)" strokeWidth="20" />
                {riskChartData
                  .filter((d) => d.value > 0)
                  .map((d) => {
                    const frac = d.value / totalRisk;
                    const dash = frac * circumference;
                    const offset = -cumulative * circumference;
                    cumulative += frac;
                    return (
                      <circle
                        key={d.name}
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="none"
                        stroke={RISK_COLORS[d.name] || '#38bdf8'}
                        strokeWidth="20"
                        strokeDasharray={`${dash} ${circumference - dash}`}
                        strokeDashoffset={offset}
                        transform="rotate(-90 90 90)"
                      >
                        <title>{`${d.name}: ${d.value}`}</title>
                      </circle>
                    );
                  })}
                <text x="90" y="88" textAnchor="middle" className="fill-[var(--text-primary)] text-xl font-extrabold">
                  {stats.total_scans}
                </text>
                <text x="90" y="106" textAnchor="middle" className="fill-[var(--text-tertiary)] text-[10px] uppercase">
                  Total Scans
                </text>
              </svg>
              <div className="flex flex-wrap justify-center gap-3 text-[11px]">
                {riskChartData.map((d) => (
                  <span key={d.name} className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: RISK_COLORS[d.name] || '#38bdf8' }} />
                    <span>{d.name}: {d.value}</span>
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      {/* 2. Scam Categories Bar Chart */}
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
            <div className="h-60 flex flex-col justify-center gap-2.5 overflow-y-auto pr-1">
              {categoryChartData.map((c) => {
                const pct = Math.round((c.count / maxCat) * 100);
                return (
                  <div key={c.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="capitalize text-[var(--text-secondary)] truncate">{c.name}</span>
                      <span className="font-mono font-semibold text-[var(--text-primary)]">{c.count}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--bg-muted)] overflow-hidden" aria-hidden="true">
                      <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* 3. Detection Trends SVG Area Chart */}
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
            <div className="h-60 flex flex-col justify-between">
              <svg viewBox="0 0 320 150" className="w-full h-44" role="img" aria-label={`Detection trends chart: ${trendSummary}`}>
                <line x1="24" y1="130" x2="310" y2="130" stroke="var(--border-subtle)" strokeWidth="1" />
                {stats.daily_trends.map((pt, idx) => {
                  const n = stats.daily_trends.length;
                  const slotW = 280 / Math.max(1, n);
                  const x = 28 + idx * slotW;
                  const barW = Math.min(22, Math.max(6, slotW * 0.35));
                  const scansH = Math.max(4, Math.round((pt.scans / maxTrend) * 110));
                  const threatsH = Math.round((pt.threats / maxTrend) * 110);
                  return (
                    <g key={pt.date}>
                      <rect x={x} y={130 - scansH} width={barW} height={scansH} rx="3" fill="#38bdf8" opacity="0.85">
                        <title>{`${pt.date}: ${pt.scans} scans`}</title>
                      </rect>
                      {threatsH > 0 && (
                        <rect x={x + barW + 2} y={130 - threatsH} width={barW} height={threatsH} rx="3" fill="#f43f5e" opacity="0.9">
                          <title>{`${pt.date}: ${pt.threats} threats`}</title>
                        </rect>
                      )}
                    </g>
                  );
                })}
              </svg>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-tertiary)] font-mono">
                <span>{stats.daily_trends[0]?.date}</span>
                <span className="inline-flex items-center gap-3 font-sans">
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-400" />Scans</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" />Threats</span>
                </span>
                <span>{stats.daily_trends[stats.daily_trends.length - 1]?.date}</span>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
