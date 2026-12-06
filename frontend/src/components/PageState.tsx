import { AlertCircle } from 'lucide-react';

export function PageLoading({ label = 'Loading...' }: { label?: string }) {
  return (
    <div role="status" className="space-y-4 py-4" aria-busy="true" aria-label={label}>
      <div className="h-8 w-56 rounded-lg bg-[var(--bg-muted)] animate-pulse" />
      <div className="h-32 rounded-xl bg-[var(--bg-muted)] animate-pulse" />
    </div>
  );
}

export function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 p-4 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-500 text-sm"
    >
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
