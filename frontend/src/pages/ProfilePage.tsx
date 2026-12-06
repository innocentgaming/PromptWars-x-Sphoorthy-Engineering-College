import { Link } from 'react-router-dom';
import { Calendar, Mail, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { PageHeader } from '../components/PageHeader';

export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Account Identity"
        title="User Profile"
        description="Your account details, role permissions, and quick links to privacy and security settings."
        action={
          <Link
            to="/settings"
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
          >
            Edit in Settings
          </Link>
        }
      />

      <div className="surface-card rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-600 text-white text-xl font-extrabold flex items-center justify-center">
            {user.full_name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold">{user.full_name}</h2>
            <p className="text-xs text-[var(--text-secondary)] font-mono">{user.email}</p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-subtle)] text-xs">
          <div className="p-3.5 rounded-xl bg-[var(--bg-muted)]/60 space-y-1">
            <dt className="text-[var(--text-tertiary)] flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />
              <span>Account Role</span>
            </dt>
            <dd className="font-mono font-bold uppercase">{user.role}</dd>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-muted)]/60 space-y-1">
            <dt className="text-[var(--text-tertiary)] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
              <span>Member Since</span>
            </dt>
            <dd className="font-mono font-semibold">{new Date(user.created_at).toLocaleDateString()}</dd>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-muted)]/60 space-y-1">
            <dt className="text-[var(--text-tertiary)] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <span>Primary Email</span>
            </dt>
            <dd className="font-mono">{user.email}</dd>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-muted)]/60 space-y-1">
            <dt className="text-[var(--text-tertiary)] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span>Data Isolation</span>
            </dt>
            <dd className="font-semibold">User-Scoped History Active</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
