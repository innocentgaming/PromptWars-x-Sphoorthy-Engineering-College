import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../hooks/useTheme';
import { ToastProvider } from '../hooks/useToast';
import { AuthProvider } from '../hooks/useAuth';
import { AuthPage } from '../pages/AuthPage';
import { ScannerPage } from '../pages/ScannerPage';
import { DashboardPage } from '../pages/DashboardPage';
import { HistoryPage } from '../pages/HistoryPage';
import { SettingsPage } from '../pages/SettingsPage';
import { AdminPage } from '../pages/AdminPage';
import { api, getAuthToken, setAuthToken } from '../services/api';
import { SafetyChatbot } from '../components/SafetyChatbot';
import { downloadCsv, downloadTextFile } from '../utils/export';

function wrapProviders(ui: React.ReactNode, initialRoute = '/') {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialRoute]}>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('ScamShield AI Behavioral & Workflow Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('AuthPage displays error on invalid login and triggers ephemeral Hackathon Demo Mode', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'login').mockRejectedValueOnce(new Error('Invalid email or password'));
    const regSpy = vi.spyOn(api, 'register').mockResolvedValueOnce({
      access_token: 'demo-tok',
      token_type: 'bearer',
      user: {
        id: 'u-demo',
        email: 'judge_1@demo.scamshield.local',
        full_name: 'Hackathon Judge',
        role: 'user',
        created_at: new Date().toISOString(),
      },
    });

    wrapProviders(
      <Routes>
        <Route path="/login" element={<AuthPage initialMode="login" />} />
        <Route path="/scanner" element={<div>Scanner Destination</div>} />
      </Routes>,
      '/login'
    );

    await user.type(screen.getByLabelText(/Email Address/i), 'bad@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'WrongPass!1');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');

    await user.click(screen.getByRole('button', { name: /Hackathon Demo Mode/i }));
    await waitFor(() => expect(regSpy).toHaveBeenCalledTimes(1));
    expect(regSpy.mock.calls[0][0].email).toMatch(/@demo\.scamshield\.local$/);
    expect(await screen.findByText('Scanner Destination')).toBeInTheDocument();
  });

  it('ScannerPage loads demo sample, validates empty submit, and handles API failure', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'runScan').mockRejectedValueOnce(new Error('Backend timeout'));

    wrapProviders(
      <Routes>
        <Route path="/scanner" element={<ScannerPage />} />
      </Routes>,
      '/scanner'
    );

    // Load Demo Sample populates text
    await user.click(screen.getByRole('button', { name: /Load Demo Sample/i }));
    const textarea = screen.getByLabelText(/Message or Email Content/i) as HTMLTextAreaElement;
    expect(textarea.value.length).toBeGreaterThan(20);

    // Submitting when API fails surfaces error alert
    await user.click(screen.getByRole('button', { name: 'Analyze Now' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Backend timeout');

    // Switching to Website URL tab updates form input
    await user.click(screen.getByRole('tab', { name: /Website URL/i }));
    expect(screen.getByLabelText(/Website URL to Inspect/i)).toBeInTheDocument();
  });

  it('DashboardPage handles loading, empty state, and API error state', async () => {
    vi.spyOn(api, 'getDashboardStats').mockRejectedValueOnce(new Error('Database unavailable'));
    wrapProviders(<DashboardPage />);
    expect(screen.getByLabelText('Loading dashboard')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');

    vi.spyOn(api, 'getDashboardStats').mockResolvedValueOnce({
      total_scans: 0,
      threats_detected: 0,
      critical_alerts: 0,
      low_risk_scans: 0,
      risk_distribution: { Low: 0, Moderate: 0, High: 0, Critical: 0 },
      category_distribution: {},
      daily_trends: [],
      recent_scans: [],
      provider_health: { rule_engine: 'online', ml_classifier: 'online' },
    });
    wrapProviders(<DashboardPage />);
    expect(await screen.findByText(/No recent scans/i)).toBeInTheDocument();
  });

  it('HistoryPage renders empty state and populated rows', async () => {
    vi.spyOn(api, 'listScans').mockResolvedValueOnce({ items: [], total: 0 });
    wrapProviders(<HistoryPage />);
    expect(await screen.findByText(/No matching scans/i)).toBeInTheDocument();

    vi.spyOn(api, 'listScans').mockResolvedValueOnce({
      items: [
        {
          scan_id: 's-1',
          scan_mode: 'url',
          redacted_preview: 'http://paypa1-check.xyz',
          risk_score: 91,
          risk_level: 'Critical',
          scam_category: 'phishing',
          confidence_level: 'High',
          created_at: new Date().toISOString(),
        },
      ],
      total: 1,
    });
    wrapProviders(<HistoryPage />);
    expect(await screen.findByText(/paypa1-check\.xyz/i)).toBeInTheDocument();
  });

  it('SettingsPage loads and updates preferences', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getSettings').mockResolvedValueOnce({
      theme: 'dark',
      retention_days: 30,
      store_raw_content: false,
      region_code: 'IN',
    });
    vi.spyOn(api, 'listSessions').mockResolvedValueOnce([]);
    const updateSpy = vi.spyOn(api, 'updateSettings').mockResolvedValueOnce({
      theme: 'light',
      retention_days: 30,
      store_raw_content: false,
      region_code: 'IN',
    });

    wrapProviders(<SettingsPage />);
    const saveBtn = await screen.findByRole('button', { name: /Save Preferences/i });
    await user.click(saveBtn);
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
  });

  it('AdminPage shows error on unauthorized access and renders metrics for admin', async () => {
    vi.spyOn(api, 'getAdminOverview').mockRejectedValueOnce(new Error('Administrator privileges required'));
    wrapProviders(<AdminPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Administrator privileges required');

    vi.spyOn(api, 'getAdminOverview').mockResolvedValueOnce({
      total_users: 4,
      total_scans: 12,
      total_reports: 2,
      critical_scans: 5,
      users: [],
      model_metrics: {},
      recent_audit_events: [],
      recent_reports: [],
    });
    wrapProviders(<AdminPage />);
    expect(await screen.findByRole('heading', { name: 'Admin Security Console' })).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('api.login surfaces clear error on empty or non-JSON server response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(new Response('', { status: 200, headers: { 'Content-Type': 'text/html' } }))
    );
    await expect(api.login({ email: 'a@b.com', password: 'Password!1' })).rejects.toThrow(
      /Empty response from server/i
    );
  });

  it('api client handles auth tokens, query params, 204 responses, and FastAPI error arrays', async () => {
    setAuthToken('tok-123');
    expect(getAuthToken()).toBe('tok-123');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [], total: 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: [{ msg: 'Invalid email' }, { msg: 'Too short' }] }), {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(new Response('<html>Not JSON</html>', { status: 200 }));

    vi.stubGlobal('fetch', fetchMock);

    const scans = await api.listScans({ risk_level: 'High', limit: 10 });
    expect(scans.total).toBe(0);
    const firstCallInit = fetchMock.mock.calls[0][1] as RequestInit;
    expect((firstCallInit.headers as Record<string, string>)['Authorization']).toBe('Bearer tok-123');
    expect(String(fetchMock.mock.calls[0][0])).toContain('risk_level=High');

    await api.deleteScan('scan-1');
    await expect(api.runScan({ scan_mode: 'text', content: 'x' })).rejects.toThrow(/Invalid email; Too short/);
    await expect(api.me()).rejects.toThrow(/unexpected non-JSON response/i);

    setAuthToken(null);
    expect(getAuthToken()).toBeNull();
  });

  it('export utilities generate RFC-4180 CSV and clean up object URLs', () => {
    const createUrl = vi.fn(() => 'blob:mock-url');
    const revokeUrl = vi.fn();
    vi.stubGlobal('URL', { ...URL, createObjectURL: createUrl, revokeObjectURL: revokeUrl });

    const clickSpy = vi.fn();
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = origCreate(tag);
      if (tag === 'a') {
        el.click = clickSpy;
      }
      return el;
    });

    downloadTextFile('report.json', '{"ok":true}', 'application/json');
    downloadCsv('history.csv', ['Name', 'Notes'], [['Alice', 'Has, "quotes"\nline2']]);

    expect(createUrl).toHaveBeenCalledTimes(2);
    expect(clickSpy).toHaveBeenCalledTimes(2);
    expect(revokeUrl).toHaveBeenCalledTimes(2);
  });

  it('SafetyChatbot opens dialog, sends message, and displays risk badge + actions', async () => {
    const user = userEvent.setup();
    const chatSpy = vi.spyOn(api, 'chatWithAssistant').mockResolvedValueOnce({
      reply: 'Quick 5-layer check: Critical Risk (85/100).',
      provider_used: 'deterministic_safety_assistant',
      suggested_actions: ['Call 1930 immediately'],
      detected_risk_score: 85,
      detected_risk_level: 'Critical',
    });

    wrapProviders(<SafetyChatbot />);
    await user.click(screen.getByRole('button', { name: /AI Safety Assistant/i }));
    expect(screen.getByRole('dialog', { name: /ScamShield AI Safety Assistant/i })).toBeInTheDocument();

    const input = screen.getByLabelText(/Ask ScamShield AI Safety Assistant/i);
    await user.type(input, 'URGENT: verify OTP at http://sbi-kyc.xyz');
    await user.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() => expect(chatSpy).toHaveBeenCalledTimes(1));
    expect((await screen.findAllByText(/Critical Risk \(85\/100\)/i)).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Call 1930 immediately/i)).toBeInTheDocument();
  });
});
