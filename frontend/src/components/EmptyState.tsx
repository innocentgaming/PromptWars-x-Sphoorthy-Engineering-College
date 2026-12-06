import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      <div className="w-11 h-11 rounded-xl bg-[var(--bg-muted)] border border-[var(--border-subtle)] flex items-center justify-center mb-3">
        <Icon className="w-5 h-5 text-[var(--text-secondary)]" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-bold">{title}</h3>
      <p className="text-xs text-[var(--text-secondary)] max-w-sm mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
