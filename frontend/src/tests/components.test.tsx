import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axe from 'axe-core';
import { RiskBadge } from '../components/RiskBadge';
import { RiskGauge } from '../components/RiskGauge';
import { ThemeProvider } from '../hooks/useTheme';
import { ToastProvider } from '../hooks/useToast';
import { AuthProvider } from '../hooks/useAuth';
import { LandingPage } from '../pages/LandingPage';
import { AuthPage } from '../pages/AuthPage';
import { AwarenessPage } from '../pages/AwarenessPage';
import { ScannerPage } from '../pages/ScannerPage';
import { ResultsPage } from '../pages/ResultsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ErrorAlert, PageLoading } from '../components/PageState';
import type { ScanAnalysisResponse } from '../types/api';

const AXE_JSDOM_OPTIONS = { rules: { 'color-contrast': { enabled: false } } };

describe('ScamShield AI Components & Accessibility', () => {
  it('renders RiskBadge with non-color-only label and score', () => {
    render(<RiskBadge level="Critical" score={88} />);
    expect(screen.getByText('Critical Risk')).toBeInTheDocument();
    expect(screen.getByText('(88)')).toBeInTheDocument();
    expect(screen.getByLabelText('Critical Risk, score 88 out of 100')).toBeInTheDocument();
  });

  it('renders RiskGauge with accessible img role and score', () => {
    render(<RiskGauge score={74} level="High" />);
    expect(screen.getByRole('img', { name: /Risk score 74 out of 100, classified as High Risk/i })).toBeInTheDocument();
  });

  it('LandingPage has zero critical/serious axe accessibility violations', async () => {
    const { container } = render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter>
              <LandingPage />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    );
    const results = await axe.run(container, AXE_JSDOM_OPTIONS);
    expect(results.violations).toEqual([]);
  });

  it('AuthPage has accessible form labels and zero axe violations', async () => {
    const { container } = render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter>
              <AuthPage />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    );
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
    const results = await axe.run(container, AXE_JSDOM_OPTIONS);
    expect(results.violations).toEqual([]);
  });

  it('AwarenessPage renders India 1930 guidance with zero axe violations', async () => {
    const { container } = render(<AwarenessPage />);
    expect(screen.getAllByText(/1930/).length).toBeGreaterThan(0);
    expect(screen.getByText(/cybercrime\.gov\.in/)).toBeInTheDocument();
    const results = await axe.run(container, AXE_JSDOM_OPTIONS);
    expect(results.violations).toEqual([]);
  });

  it('ScannerPage renders 5 modes with accessible tablist and zero axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <ScannerPage />
      </MemoryRouter>
    );
    expect(screen.getByRole('tablist', { name: /Scanner analysis modes/i })).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(5);
    const results = await axe.run(container, AXE_JSDOM_OPTIONS);
    expect(results.violations).toEqual([]);
  });

  it('ResultsPage renders explainable verdict and safety guidance with zero axe violations', async () => {
    const sampleResult: ScanAnalysisResponse = {
      scan_id: 'scan-1234',
      scan_mode: 'text',
      redacted_preview: 'URGENT: Share OTP...',
      risk_score: 85,
      risk_level: 'Critical',
      scam_category: 'credential_theft',
      confidence_level: 'High',
      score_disclaimer: 'Heuristic index, not a calibrated probability.',
      missing_information: ['VirusTotal unavailable'],
      indicators: [
        {
          layer: 'rule_engine',
          indicator_type: 'credential_request',
          severity: 'critical',
          title: 'Sensitive credential request',
          description: 'Requests OTP.',
          evidence_snippet: 'Share OTP',
          weight: 28,
        },
      ],
      threat_intel: [{ provider: 'virustotal', status: 'unavailable', verdict: 'unknown', details: {} }],
      explanation: {
        what_was_detected: 'Detected Critical Risk (85/100)',
        why_suspicious: 'Requests OTP.',
        specific_indicators: ['[CRITICAL] Sensitive credential request'],
        uncertain_information: ['VirusTotal unavailable'],
        potential_impact: 'Account takeover.',
        recommended_actions: ['Do not share OTP.'],
        ai_provider_used: 'deterministic_signal_grounded',
      },
      guidance: {
        emergency_actions: ['Do NOT share OTP.'],
        general_awareness: ['Enable MFA.'],
        reporting_channels: ['Call 1930 or visit https://cybercrime.gov.in'],
      },
      analyzed_urls: [],
      prompt_injection_detected: false,
      analyzed_at: new Date().toISOString(),
    };

    const { container } = render(
      <MemoryRouter initialEntries={[{ pathname: '/results/scan-1234', state: { result: sampleResult } }]}>
        <ResultsPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Detected Critical Risk/i)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: /Risk score meter/i })).toHaveAttribute('aria-valuenow', '85');
    expect(screen.getAllByText(/1930/).length).toBeGreaterThan(0);
    const results = await axe.run(container, AXE_JSDOM_OPTIONS);
    expect(results.violations).toEqual([]);
  });

  it('NotFoundPage and PageState primitives have zero axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <PageLoading label="Loading test" />
        <ErrorAlert message="Sample alert" />
        <NotFoundPage />
      </MemoryRouter>
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Sample alert');
    expect(screen.getByText('Page Not Found')).toBeInTheDocument();
    const results = await axe.run(container, AXE_JSDOM_OPTIONS);
    expect(results.violations).toEqual([]);
  });
});
