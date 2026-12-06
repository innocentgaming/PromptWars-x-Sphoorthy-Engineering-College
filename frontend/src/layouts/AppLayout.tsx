import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  BookOpen,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  ScanSearch,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { Footer } from '../components/Footer';
import { SafetyChatbot } from '../components/SafetyChatbot';

const NAV_GROUPS = [
  {
    label: 'Operations',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/scanner', label: 'AI Scanner', icon: ScanSearch },
      { to: '/history', label: 'Scan History', icon: History },
    ],
  },
  {
    label: 'Intelligence & Safety',
    items: [
      { to: '/threat-intelligence', label: 'Threat Intelligence', icon: Activity },
      { to: '/reports', label: 'Security Reports', icon: FileText },
      { to: '/learn', label: 'Awareness Center', icon: BookOpen },
    ],
  },
  {
    label: 'Account',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/history?search=${encodeURIComponent(q)}` : '/history');
  };

  const initials = (user?.full_name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navContent = (
    <nav aria-label="Primary navigation" className="flex flex-col gap-5 px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
            {group.label}
          </p>
          {group.items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-sky-500/12 text-sky-600 dark:text-sky-300 border border-sky-500/25'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      ))}

      {user?.role === 'admin' && (
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
            Administration
          </p>
          <NavLink
            to="/admin"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] border border-transparent'
              }`
            }
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Admin Panel</span>
          </NavLink>
        </div>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] sticky top-0 z-30">
        <Link to="/dashboard" className="flex items-center gap-2 font-bold text-base tracking-tight">
          <Shield className="w-5 h-5 text-sky-500" aria-hidden="true" />
          <span>ScamShield AI</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Logout"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/30 text-xs font-semibold text-[var(--text-secondary)] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Logout</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="p-2 rounded-lg border border-[var(--border-subtle)]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="lg:hidden border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          {navContent}
          <div className="px-4 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-xs text-[var(--text-secondary)] truncate">{user?.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs font-semibold text-rose-500 hover:underline"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="flex items-center justify-between px-5 h-16 border-b border-[var(--border-subtle)]">
          <Link to="/dashboard" className="flex items-center gap-2.5 font-bold text-base tracking-tight">
            <div className="p-1.5 rounded-lg bg-sky-500/12 border border-sky-500/25">
              <Shield className="w-4 h-4 text-sky-500" aria-hidden="true" />
            </div>
            <span>ScamShield AI</span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">{navContent}</div>

        <div className="p-3.5 border-t border-[var(--border-subtle)] space-y-2.5">
          <Link
            to="/settings"
            className="flex items-center gap-2.5 p-2 rounded-lg bg-[var(--bg-muted)]/60 hover:bg-[var(--bg-muted)] transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-sky-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate">{user?.full_name}</p>
              <p className="text-[11px] text-[var(--text-tertiary)] truncate">{user?.email}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/30 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="hidden lg:flex items-center justify-between h-16 px-8 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 backdrop-blur-sm gap-4">
          <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="global-scan-search" className="sr-only">
              Search scan history
            </label>
            <input
              id="global-scan-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scan history or categories..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-xs"
            />
          </form>

          <div className="flex items-center gap-2.5 relative">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Toggle system notifications"
              aria-expanded={notifOpen}
              className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] text-[var(--text-secondary)]"
            >
              <Bell className="w-4 h-4" />
            </button>
            {notifOpen && (
              <div
                role="dialog"
                aria-label="System notifications"
                className="absolute right-0 top-12 w-72 surface-card rounded-xl p-4 z-40 space-y-2 text-xs"
              >
                <p className="font-bold">Security Engine Status</p>
                <p className="text-[var(--text-secondary)]">
                  All 5 core detection layers (Rules, URL/SSRF, ML, Threat Intel, Explainable AI) are active.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] text-[var(--text-secondary)]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to="/scanner"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Scan</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout from header"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/30 text-xs font-semibold text-[var(--text-secondary)] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 tactical-grid">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>

        <Footer />
      </div>
      <SafetyChatbot />
    </div>
  );
}
