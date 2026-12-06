import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, GitCompare, History, Search, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { ScanAnalysisResponse, ScanHistoryItem } from '../types/api';
import { RiskBadge } from '../components/RiskBadge';
import { PageHeader } from '../components/PageHeader';
import { EmptyState } from '../components/EmptyState';
import { PageLoading } from '../components/PageState';
import { downloadCsv } from '../utils/export';

const PAGE_SIZE = 15;

export function HistoryPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ScanHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [riskFilter, setRiskFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [dateFrom, setDateFrom] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [comparedScans, setComparedScans] = useState<[ScanAnalysisResponse, ScanAnalysisResponse] | null>(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listScans({
        risk_level: riskFilter || undefined,
        scan_mode: modeFilter || undefined,
        search: debouncedSearch || undefined,
        date_from: dateFrom || undefined,
        sort_by: sortBy,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      });
      setItems(res.items);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [riskFilter, modeFilter, debouncedSearch, dateFrom, sortBy, page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDelete = async (scanId: string) => {
    await api.deleteScan(scanId);
    setItems((prev) => prev.filter((i) => i.scan_id !== scanId));
    setTotal((t) => Math.max(0, t - 1));
    setSelectedIds((prev) => prev.filter((id) => id !== scanId));
  };

  const toggleCompareId = (scanId: string) => {
    setComparedScans(null);
    setSelectedIds((prev) => {
      if (prev.includes(scanId)) return prev.filter((id) => id !== scanId);
      if (prev.length >= 2) return [prev[1], scanId];
      return [...prev, scanId];
    });
  };

  const handleCompare = async () => {
    if (selectedIds.length !== 2) return;
    setComparing(true);
    try {
      const [first, second] = await Promise.all([api.getScan(selectedIds[0]), api.getScan(selectedIds[1])]);
      setComparedScans([first, second]);
    } finally {
      setComparing(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      'scamshield-scan-history.csv',
      ['scan_id', 'scan_mode', 'risk_score', 'risk_level', 'scam_category', 'created_at', 'preview'],
      items.map((i) => [
        i.scan_id,
        i.scan_mode,
        i.risk_score,
        i.risk_level,
        i.scam_category,
        i.created_at,
        i.redacted_preview || '',
      ])
    );
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit & Retention"
        title="Scan History"
        description={`Showing ${items.length} of ${total} scans. Only redacted previews are retained by default.`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length === 2 && (
              <button
                type="button"
                onClick={handleCompare}
                disabled={comparing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold disabled:opacity-50"
              >
                <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{comparing ? 'Comparing...' : 'Compare Selected (2)'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={items.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold hover:bg-[var(--bg-muted)] disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="surface-card rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <label htmlFor="history-search" className="sr-only">Search scans</label>
          <input
            id="history-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search keyword or category..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs"
          />
        </div>

        <div>
          <label htmlFor="risk-filter" className="sr-only">Filter by risk level</label>
          <select
            id="risk-filter"
            value={riskFilter}
            onChange={(e) => {
              setRiskFilter(e.target.value);
              setPage(0);
            }}
            className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-medium"
          >
            <option value="">All Risk Levels</option>
            <option value="Low">Low Risk</option>
            <option value="Moderate">Moderate Risk</option>
            <option value="High">High Risk</option>
            <option value="Critical">Critical Risk</option>
          </select>
        </div>

        <div>
          <label htmlFor="mode-filter" className="sr-only">Filter by scan mode</label>
          <select
            id="mode-filter"
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value);
              setPage(0);
            }}
            className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-medium"
          >
            <option value="">All Scan Types</option>
            <option value="text">Text / SMS</option>
            <option value="url">Website URL</option>
            <option value="email">Email</option>
            <option value="offer">Fake Offer</option>
            <option value="social_engineering">Social Engineering</option>
          </select>
        </div>

        <div>
          <label htmlFor="date-from" className="sr-only">Filter from date</label>
          <input
            id="date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(0);
            }}
            className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs"
          />
        </div>

        <div>
          <label htmlFor="sort-by" className="sr-only">Sort order</label>
          <select
            id="sort-by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-medium"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="risk_desc">Highest Risk First</option>
          </select>
        </div>
      </div>

      <div className="surface-card rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-4">
            <PageLoading label="Loading scan history" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={History}
            title="No matching scans"
            description="Run a scan or adjust your search/filter criteria."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/50 text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-3 w-10">Cmp</th>
                  <th className="px-4 py-3">Preview</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Risk</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {items.map((item) => (
                  <tr key={item.scan_id} className="hover:bg-[var(--bg-muted)]/40 transition-colors">
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.scan_id)}
                        onChange={() => toggleCompareId(item.scan_id)}
                        aria-label={`Select scan ${item.scan_id} for comparison`}
                        className="rounded border-[var(--border-subtle)]"
                      />
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate font-medium">
                      <Link to={`/analysis/${item.scan_id}`} className="hover:text-sky-500">
                        {item.redacted_preview || '(No preview)'}
                      </Link>
                    </td>
                    <td className="px-4 py-3 uppercase font-mono text-xs">{item.scan_mode}</td>
                    <td className="px-4 py-3 capitalize text-xs">{item.scam_category.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3">
                      <RiskBadge level={item.risk_level} score={item.risk_score} />
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-[var(--text-tertiary)]">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.scan_id)}
                        aria-label={`Delete scan ${item.scan_id}`}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/12"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Side-by-Side Scan Comparison */}
      {comparedScans && (
        <section aria-label="Scan Comparison" className="surface-card rounded-xl p-5 space-y-4 border-sky-500/30">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-sky-400 flex items-center gap-2">
              <GitCompare className="w-4 h-4" aria-hidden="true" />
              <span>Side-by-Side Scan Comparison</span>
            </h2>
            <button
              type="button"
              onClick={() => setComparedScans(null)}
              className="text-xs font-semibold text-[var(--text-secondary)] hover:underline"
            >
              Close Comparison
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {comparedScans.map((scan) => (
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
      )}

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>
            Page {page + 1} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
