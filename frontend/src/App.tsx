import React, { Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { startEphemeralDemoSession } from './utils/demoSession';
import { ThemeProvider } from './hooks/useTheme';
import { ToastProvider } from './hooks/useToast';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { AwarenessPage } from './pages/AwarenessPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { Footer } from './components/Footer';

const DashboardPage = React.lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ScannerPage = React.lazy(() => import('./pages/ScannerPage').then((m) => ({ default: m.ScannerPage })));
const ResultsPage = React.lazy(() => import('./pages/ResultsPage').then((m) => ({ default: m.ResultsPage })));
const HistoryPage = React.lazy(() => import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage })));
const ThreatIntelPage = React.lazy(() => import('./pages/ThreatIntelPage').then((m) => ({ default: m.ThreatIntelPage })));
const ReportsPage = React.lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = React.lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AdminPage = React.lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[var(--text-secondary)]">
        Verifying session...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function DemoEntryRoute() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (user) {
      navigate('/scanner', { replace: true });
      return;
    }
    startEphemeralDemoSession(register)
      .then(() => navigate('/scanner', { replace: true }))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to start demo session'));
  }, [user, loading, register, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm text-rose-400" role="alert">
        {error}
      </div>
    );
  }
  return (
    <div className="min-h-screen flex items-center justify-center text-sm text-[var(--text-secondary)]">
      Starting isolated ScamShield AI demo session...
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense
              fallback={
                <div className="min-h-screen flex items-center justify-center text-sm text-[var(--text-secondary)]">
                  Loading ScamShield AI...
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/demo" element={<DemoEntryRoute />} />
                <Route path="/login" element={<AuthPage initialMode="login" />} />
                <Route path="/register" element={<AuthPage initialMode="register" />} />
                <Route path="/forgot-password" element={<AuthPage initialMode="forgot" />} />
                <Route path="/verify-email" element={<AuthPage initialMode="verify" />} />
                <Route path="/auth" element={<Navigate to="/login" replace />} />
                <Route
                  path="/learn"
                  element={
                    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
                      <div className="flex-1 p-6 sm:p-10 max-w-6xl mx-auto w-full">
                        <AwarenessPage />
                      </div>
                      <Footer />
                    </div>
                  }
                />
                <Route path="/awareness" element={<Navigate to="/learn" replace />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />

                <Route
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/scanner" element={<ScannerPage />} />
                  <Route path="/analysis/:scanId" element={<ResultsPage />} />
                  <Route path="/results/:scanId" element={<ResultsPage />} />
                  <Route path="/history" element={<HistoryPage />} />
                  <Route path="/threat-intelligence" element={<ThreatIntelPage />} />
                  <Route path="/threat-intel" element={<Navigate to="/threat-intelligence" replace />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
