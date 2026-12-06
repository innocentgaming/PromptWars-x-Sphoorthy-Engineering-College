import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  caption?: string;
  icon: LucideIcon;
  tone?: 'sky' | 'amber' | 'rose' | 'emerald' | 'indigo';
}

const TONE_MAP = {
  sky: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
  amber: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
  rose: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
  emerald: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
  indigo: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
};

export function StatCard({ label, value, caption, icon: Icon, tone = 'sky' }: StatCardProps) {
  return (
    <div className="surface-card rounded-xl p-5 transition-colors hover:border-[var(--border-strong)]">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
          {label}
        </span>
        <span className={`p-2 rounded-lg border ${TONE_MAP[tone]}`}>
          <Icon className="w-4 h-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <p className="text-3xl font-extrabold font-mono tabular-nums tracking-tight">{value}</p>
      </div>
      {caption && <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">{caption}</p>}
    </div>
  );
}
