import { AlertOctagon, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { RiskLevel } from '../types/api';

const CONFIG: Record<RiskLevel, { classes: string; icon: typeof CheckCircle2; label: string }> = {
  Low: {
    classes: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    icon: CheckCircle2,
    label: 'Low Risk',
  },
  Moderate: {
    classes: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
    icon: AlertTriangle,
    label: 'Moderate Risk',
  },
  High: {
    classes: 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30',
    icon: ShieldAlert,
    label: 'High Risk',
  },
  Critical: {
    classes: 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30',
    icon: AlertOctagon,
    label: 'Critical Risk',
  },
};

export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const cfg = CONFIG[level] ?? CONFIG.Moderate;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.classes}`}
      aria-label={`${cfg.label}${score !== undefined ? `, score ${score} out of 100` : ''}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
      {score !== undefined && <span className="font-mono font-bold">({score})</span>}
    </span>
  );
}
