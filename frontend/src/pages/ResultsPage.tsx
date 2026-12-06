import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Flag,
  HelpCircle,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../services/api';
import type { ScanAnalysisResponse } from '../types/api';
import { RiskBadge } from '../components/RiskBadge';
import { RiskGauge } from '../components/RiskGauge';
import { PageLoading } from '../components/PageState';
import { downloadTextFile } from '../utils/export';

export function ResultsPage() {
  const { scanId } = useParams<{ scanId: string }>();
  const location = useLocation();
  const initial = (location.state as { result?: ScanAnalysisResponse } | null)?.result ?? null;

  const [result, setResult] = useState<ScanAnalysisResponse | null>(initial);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);

  useEffect(() => {
    if (initial || !scanId) return;
    api
      .getScan(scanId)
      .then(setResult)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load analysis'))
      .finally(() => setLoading(false));
  }, [scanId, initial]);

  if (loading) return <PageLoading label="Loading analysis report" />;

  if (error || !result) {
    return (
      <div role="alert" className="p-6 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-500 space-y-3">
        <p className="font-semibold">{error || 'Analysis not found'}</p>
        <Link to="/scanner" className="inline-flex items-center gap-1.5 text-sm underline">
          <ArrowLeft className="w-4 h-4" /> Back to Scanner
        </Link>
      </div>
    );
  }

  const handleCopy = async () => {
    const text = [
      `ScamShield AI Report (${result.scan_id})`,
      `Risk Score: ${result.risk_score}/100 (${result.risk_level})`,
      `Category: ${result.scam_category}`,
      `What was detected: ${result.explanation.what_was_detected}`,
      `Why suspicious: ${result.explanation.why_suspicious}`,
      `Recommended actions:\n- ${result.explanation.recommended_actions.join('\n- ')}`,
    ].join('\n\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportJson = () => {
    downloadTextFile(
      `scamshield-report-${result.scan_id.slice(0, 8)}.json`,
      JSON.stringify(result, null, 2),
      'application/json'
    );
  };

  const handleQuickReport = async (reportType: 'scam_confirmed' | 'false_positive') => {
    await api.createReport({
      scan_id: result.scan_id,
      report_type: reportType,
      notes: `User feedback from results view (${result.risk_level} / ${result.risk_score})`,
    });
    setReportSubmitted(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/scanner"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-500 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Scanner</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold hover:bg-[var(--bg-muted)]"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold hover:bg-[var(--bg-muted)]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold hover:bg-[var(--bg-muted)]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export PDF</span>
          </button>
          <Link
            to="/scanner"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
          >
            <span>Analyze Another</span>
          </Link>
        </div>
      </div>

      {/* Verdict Banner */}
      <section className="surface-card rounded-2xl p-6 flex flex-col md:flex-row items-center gap-6">
        <RiskGauge score={result.risk_score} level={result.risk_level} />
        <div className="flex-1 space-y-3 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <RiskBadge level={result.risk_level} score={result.risk_score} />
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/12 text-indigo-500 border border-indigo-500/25 capitalize">
              {result.scam_category.replace(/_/g, ' ')}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-muted)] text-[var(--text-secondary)]">
              Confidence: {result.confidence_level}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {result.explanation.what_was_detected}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {result.explanation.why_suspicious}
          </p>
          <div className="w-full max-w-md mx-auto md:mx-0 space-y-1">
            <div
              role="progressbar"
              aria-label="Risk score meter"
              aria-valuenow={result.risk_score}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 w-full rounded-full bg-[var(--bg-muted)] overflow-hidden"
            >
              <div
                className={`h-full rounded-full ${
                  result.risk_level === 'Critical'
                    ? 'bg-rose-500'
                    : result.risk_level === 'High'
                      ? 'bg-orange-500'
                      : result.risk_level === 'Moderate'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.max(4, result.risk_score)}%` }}
              />
            </div>
          </div>
          <p className="text-xs font-mono text-[var(--text-tertiary)]">
            {new Date(result.analyzed_at).toLocaleString()} • MODE: {result.scan_mode.toUpperCase()}
          </p>
        </div>
      </section>

      <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
        <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          {result.score_disclaimer}
          {result.risk_level === 'Low' &&
            ' Note: An absence of known malicious indicators never guarantees a website or message is completely safe.'}
        </span>
      </div>

      {/* 2-Column Analysis & Safety Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          {/* Evidence Cards */}
          <section className="surface-card rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Detected Indicators &amp; Evidence ({result.indicators.length})
            </h2>
            {result.indicators.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No suspicious rule or URL indicators were triggered.
              </p>
            ) : (
              <div className="space-y-3">
                {result.indicators.map((ind, idx) => (
                  <article
                    key={idx}
                    className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/12 text-amber-500 border border-amber-500/25">
                        {ind.severity}
                      </span>
                      <span className="text-[11px] font-mono text-[var(--text-tertiary)]">{ind.layer}</span>
                    </div>
                    <h3 className="text-sm font-bold">{ind.title}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">{ind.description}</p>
                    {ind.evidence_snippet && (
                      <p className="text-xs font-mono p-2 rounded-lg bg-[var(--bg-muted)] text-[var(--text-primary)] break-all">
                        Evidence: {ind.evidence_snippet}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Uncertain Info */}
          <section className="surface-card rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-sky-500" aria-hidden="true" />
              <span>What Information Remains Uncertain?</span>
            </h2>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc pl-5">
              {result.explanation.uncertain_information.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Emergency Actions */}
          <section className="surface-card rounded-xl p-5 space-y-3 border-rose-500/30">
            <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-rose-500">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              <span>Immediate Actions</span>
            </h2>
            {result.guidance.emergency_actions.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No urgent emergency action required.</p>
            ) : (
              <ul className="space-y-2 text-xs leading-relaxed list-disc pl-5">
                {result.guidance.emergency_actions.map((act, idx) => (
                  <li key={idx}>{act}</li>
                ))}
              </ul>
            )}
            {result.guidance.reporting_channels.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-500 mb-1.5">
                  Official Reporting Channels
                </h3>
                <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {result.guidance.reporting_channels.map((ch, idx) => (
                    <li key={idx}>{ch}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Potential Impact & General Awareness */}
          <section className="surface-card rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-emerald-500">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Potential Impact &amp; Safety</span>
            </h2>
            <p className="text-xs font-semibold leading-relaxed">{result.explanation.potential_impact}</p>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc pl-5">
              {result.guidance.general_awareness.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </section>

          {/* Intelligence Provider Status */}
          <section className="surface-card rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-[var(--text-secondary)]">
              <AlertTriangle className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>Intelligence Providers</span>
            </h2>
            <ul className="space-y-2 text-xs">
              {result.threat_intel.map((ti, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between py-1.5 border-b border-[var(--border-subtle)] last:border-0"
                >
                  <span className="capitalize font-medium">{ti.provider.replace(/_/g, ' ')}</span>
                  <span className="font-mono px-2 py-0.5 rounded bg-[var(--bg-muted)]">
                    {ti.status} / {ti.verdict}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Feedback */}
      <section className="surface-card rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Flag className="w-4 h-4 text-sky-500" aria-hidden="true" />
          <span>Help improve detection accuracy by submitting feedback:</span>
        </div>
        {reportSubmitted ? (
          <span className="text-xs font-semibold text-emerald-500">Feedback recorded. Thank you!</span>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleQuickReport('scam_confirmed')}
              className="px-3 py-1.5 rounded-lg bg-rose-500/12 text-rose-500 border border-rose-500/30 text-xs font-semibold hover:bg-rose-500/20"
            >
              Confirm Scam
            </button>
            <button
              type="button"
              onClick={() => handleQuickReport('false_positive')}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold hover:bg-[var(--bg-muted)]"
            >
              Report False Positive
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
