import { GitCompare } from 'lucide-react';
import type { ScanAnalysisResponse } from '../types/api';
import { RiskBadge } from './RiskBadge';

interface ScanComparisonPanelProps {
  scans: [ScanAnalysisResponse, ScanAnalysisResponse];
  onClose: () => void;
}

export function ScanComparisonPanel({ scans, onClose }: ScanComparisonPanelProps) {
  return (
    <section aria-label="Scan Comparison" className="surface-card rounded-xl p-5 space-y-4 border-sky-500/30">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-sky-400 flex items-center gap-2">
          <GitCompare className="w-4 h-4" aria-hidden="true" />
          <span>Side-by-Side Scan Comparison</span>
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold text-[var(--text-secondary)] hover:underline"
        >
          Close Comparison
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {scans.map((scan) => (
          <div
            key={scan.scan_id}
            className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <RiskBadge level={scan.risk_level} score={scan.risk_score} />
              <span className="text-[11px] font-mono text-[var(--text-tertiary)]">
                {scan.scan_mode.toUpperCase()} • {scan.scam_category.replace(/_/g, ' ')}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
              {scan.redacted_preview || '(No preview)'}
            </p>
            <div>
              <div className="text-[11px] font-bold uppercase text-[var(--text-tertiary)] mb-1">
                Indicators ({scan.indicators.length})
              </div>
              <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc pl-4">
                {scan.indicators.length === 0 ? (
                  <li>No suspicious indicators triggered</li>
                ) : (
                  scan.indicators.map((ind, i) => <li key={i}>{ind.title}</li>)
                )}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
