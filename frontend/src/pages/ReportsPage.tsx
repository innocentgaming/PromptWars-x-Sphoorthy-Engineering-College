import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Share2 } from 'lucide-react';
import { api } from '../services/api';
import type { ScanHistoryItem, UserReport } from '../types/api';
import { PageHeader } from '../components/PageHeader';
import { RiskBadge } from '../components/RiskBadge';
import { EmptyState } from '../components/EmptyState';
import { PageLoading } from '../components/PageState';
import { useToast } from '../hooks/useToast';
import { downloadCsv } from '../utils/export';

export function ReportsPage() {
  const { showToast } = useToast();
  const [scans, setScans] = useState<ScanHistoryItem[]>([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.listScans({ limit: 25 }), api.listReports()])
      .then(([scanRes, repRes]) => {
        setScans(scanRes.items);
        setReports(repRes);
      })
      .catch(() => showToast('Failed to load reports', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const exportCsv = () => {
    downloadCsv(
      'scamshield-security-reports.csv',
      ['scan_id', 'scan_mode', 'risk_score', 'risk_level', 'scam_category', 'created_at'],
      scans.map((s) => [s.scan_id, s.scan_mode, s.risk_score, s.risk_level, s.scam_category, s.created_at])
    );
    showToast('Security reports exported as CSV', 'success');
  };

  const shareSummary = async (scan: ScanHistoryItem) => {
    const text = `ScamShield AI Security Report\nScan ID: ${scan.scan_id}\nMode: ${scan.scan_mode}\nRisk: ${scan.risk_level} (${scan.risk_score}/100)\nCategory: ${scan.scam_category}\nDate: ${new Date(scan.created_at).toLocaleString()}\nDisclaimer: Heuristic risk index, not a calibrated probability.`;
    await navigator.clipboard.writeText(text);
    showToast('Report summary copied to clipboard', 'success');
  };

  if (loading) return <PageLoading label="Loading security reports" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Compliance & Sharing"
        title="Security Reports"
        description="Export structured scan reports as PDF or CSV, or copy sanitized summaries for incident reporting."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              disabled={scans.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold hover:bg-[var(--bg-muted)] disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </button>
          </div>
        }
      />

      {/* Generated Scan Reports */}
      <section className="surface-card rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Generated Scan Reports ({scans.length})
          </h2>
        </div>
        {scans.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No reports available"
            description="Run a scan in the AI Scanner to generate downloadable security reports."
            action={
              <Link to="/scanner" className="px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold">
                Go to Scanner
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/50 text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Scan ID</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Classification</th>
                  <th className="px-4 py-3">Risk</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {scans.map((s) => (
                  <tr key={s.scan_id} className="hover:bg-[var(--bg-muted)]/40">
                    <td className="px-4 py-3 font-mono text-xs">
                      <Link to={`/analysis/${s.scan_id}`} className="text-sky-500 hover:underline">
                        {s.scan_id.slice(0, 8)}...
                      </Link>
                    </td>
                    <td className="px-4 py-3 uppercase font-mono text-xs">{s.scan_mode}</td>
                    <td className="px-4 py-3 capitalize text-xs">{s.scam_category.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3"><RiskBadge level={s.risk_level} score={s.risk_score} /></td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--text-tertiary)]">
                      {new Date(s.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Link
                        to={`/analysis/${s.scan_id}`}
                        className="text-xs font-semibold text-sky-500 hover:underline"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => shareSummary(s)}
                        aria-label={`Copy report summary for ${s.scan_id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Submitted Abuse / Feedback Reports */}
      <section className="surface-card rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Submitted Feedback &amp; Abuse Reports ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">No feedback reports submitted yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)] text-xs">
            {reports.map((r) => (
              <li key={r.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-bold uppercase text-amber-500">{r.report_type}</span>
                  <p className="text-[var(--text-secondary)] mt-0.5">{r.notes}</p>
                </div>
                <span className="font-mono text-[var(--text-tertiary)]">
                  {r.status} • {new Date(r.created_at).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
