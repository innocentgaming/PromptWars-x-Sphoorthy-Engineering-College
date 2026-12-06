import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, KeyRound, Laptop, Save, Trash2, User } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useToast } from '../hooks/useToast';
import type { SessionInfo, UserSettings } from '../types/api';
import { PageHeader } from '../components/PageHeader';
import { PageLoading } from '../components/PageState';
import { downloadTextFile } from '../utils/export';

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const { setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [settings, setSettings] = useState<UserSettings>({
    theme: 'dark',
    retention_days: 30,
    store_raw_content: false,
    region_code: 'IN',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getSettings(), api.listSessions()])
      .then(([s, sess]) => {
        setSettings(s);
        setSessions(sess);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await api.updateSettings(settings);
    setSettings(updated);
    setTheme(updated.theme);
    showToast('Privacy and theme preferences saved', 'success');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.updateProfile(fullName);
    await refreshUser();
    showToast('Profile updated', 'success');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated successfully', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to change password', 'error');
    }
  };

  const handleRevokeSession = async (id: string) => {
    await api.revokeSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    showToast('Session revoked', 'info');
  };

  const handleExportData = async () => {
    const data = await api.exportUserData();
    downloadTextFile('scamshield-user-data.json', JSON.stringify(data, null, 2), 'application/json');
    showToast('User data exported', 'success');
  };

  const handleDeleteAccount = async () => {
    await api.deleteAccount();
    await logout();
    navigate('/');
  };

  if (loading) return <PageLoading label="Loading settings" />;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Account & Privacy"
        title="User Settings"
        description="Manage personal information, password, active sessions, data retention, and export controls."
      />

      {/* Profile */}
      <form onSubmit={handleSaveProfile} className="surface-card rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
          <User className="w-4 h-4 text-sky-500" aria-hidden="true" />
          <span>Personal Information</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold mb-1.5">Full Name</label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
            />
          </div>
          <div>
            <label htmlFor="profile-email" className="block text-xs font-semibold mb-1.5">Email Address</label>
            <input
              id="profile-email"
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-sm opacity-75"
            />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold">
          Update Profile
        </button>
      </form>

      {/* Password */}
      <form onSubmit={handleChangePassword} className="surface-card rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-indigo-500" aria-hidden="true" />
          <span>Password Management</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="curr-pw" className="block text-xs font-semibold mb-1.5">Current Password</label>
            <input
              id="curr-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
            />
          </div>
          <div>
            <label htmlFor="new-pw" className="block text-xs font-semibold mb-1.5">New Password (min 8 chars)</label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
            />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-muted)] text-xs font-semibold">
          Change Password
        </button>
      </form>

      {/* Privacy & Theme Preferences */}
      <form onSubmit={handleSavePrefs} className="surface-card rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Privacy, Retention &amp; Theme
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pref-theme" className="block text-xs font-semibold mb-1.5">Theme</label>
            <select
              id="pref-theme"
              value={settings.theme}
              onChange={(e) => setSettings({ ...settings, theme: e.target.value as 'dark' | 'light' })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
            >
              <option value="dark">Dark Navy</option>
              <option value="light">Light</option>
            </select>
          </div>
          <div>
            <label htmlFor="pref-retention" className="block text-xs font-semibold mb-1.5">Retention (Days)</label>
            <input
              id="pref-retention"
              type="number"
              min={1}
              max={365}
              value={settings.retention_days}
              onChange={(e) => setSettings({ ...settings, retention_days: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
            />
          </div>
          <div>
            <label htmlFor="pref-region" className="block text-xs font-semibold mb-1.5">Guidance Region</label>
            <select
              id="pref-region"
              value={settings.region_code}
              onChange={(e) => setSettings({ ...settings, region_code: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm"
            >
              <option value="IN">India (1930)</option>
              <option value="GLOBAL">Global</option>
            </select>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--bg-muted)]/60 border border-[var(--border-subtle)]">
          <input
            id="pref-raw"
            type="checkbox"
            checked={settings.store_raw_content}
            onChange={(e) => setSettings({ ...settings, store_raw_content: e.target.checked })}
            className="mt-1 h-4 w-4 rounded"
          />
          <label htmlFor="pref-raw" className="text-xs">
            <span className="font-semibold block">Store full raw message content</span>
            <span className="text-[var(--text-secondary)]">
              Disabled by default. When off, only a SHA-256 hash and short redacted preview are saved.
            </span>
          </label>
        </div>

        <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold">
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>Save Preferences</span>
        </button>
      </form>

      {/* Active Sessions */}
      <section className="surface-card rounded-xl p-6 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
          <Laptop className="w-4 h-4 text-emerald-500" aria-hidden="true" />
          <span>Active Sessions ({sessions.length})</span>
        </h2>
        <ul className="divide-y divide-[var(--border-subtle)] text-xs">
          {sessions.map((s) => (
            <li key={s.id} className="py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium truncate">
                  {s.user_agent} {s.is_current && <span className="text-emerald-500 font-mono">(Current)</span>}
                </p>
                <p className="text-[var(--text-tertiary)] font-mono">
                  Created: {new Date(s.created_at).toLocaleString()}
                </p>
              </div>
              {!s.is_current && (
                <button
                  type="button"
                  onClick={() => handleRevokeSession(s.id)}
                  className="px-2.5 py-1 rounded-lg border border-rose-500/30 text-rose-500 font-semibold hover:bg-rose-500/10"
                >
                  Revoke
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Export & Delete Account */}
      <section className="surface-card rounded-xl p-6 flex flex-wrap items-center justify-between gap-4 border-rose-500/25">
        <button
          type="button"
          onClick={handleExportData}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-muted)]"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export My Data (JSON)</span>
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/12 text-rose-500 border border-rose-500/30 text-xs font-semibold"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete Account</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-rose-500 font-semibold">Confirm permanent deletion?</span>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
            >
              Yes, Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
