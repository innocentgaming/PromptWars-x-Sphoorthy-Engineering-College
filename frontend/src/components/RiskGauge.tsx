import { motion } from 'framer-motion';
import type { RiskLevel } from '../types/api';

const COLOR_MAP: Record<RiskLevel, string> = {
  Low: '#10b981',
  Moderate: '#f59e0b',
  High: '#f97316',
  Critical: '#f43f5e',
};

export function RiskGauge({ score, level }: { score: number; level: RiskLevel }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const strokeColor = COLOR_MAP[level] ?? '#38bdf8';

  return (
    <div
      className="relative inline-flex flex-col items-center justify-center"
      role="img"
      aria-label={`Risk score ${clamped} out of 100, classified as ${level} Risk`}
    >
      <svg width="144" height="144" viewBox="0 0 144 144" className="-rotate-90">
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="12"
        />
        <motion.circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold font-mono tracking-tight">{clamped}</span>
        <span className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
          / 100
        </span>
      </div>
    </div>
  );
}
