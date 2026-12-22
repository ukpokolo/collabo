import { CalendarDays, Flag } from 'lucide-react';
import { describeDue } from '@/lib/dates';
import { cn, labelColor } from '@/lib/utils';
import type { Priority } from '@/features/tasks/types';

export const PRIORITY_META: Record<Priority, { label: string; color: string }> = {
  low: { label: 'Low', color: 'text-slate-400' },
  medium: { label: 'Medium', color: 'text-primary' },
  high: { label: 'High', color: 'text-amber-600' },
  urgent: { label: 'Urgent', color: 'text-danger' },
};

export function PriorityFlag({ priority, showLabel }: { priority: Priority; showLabel?: boolean }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.medium;

  return (
    <span className={cn('inline-flex items-center gap-1', meta.color)} title={`${meta.label} priority`}>
      <Flag className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
      <span className={showLabel ? 'text-xs font-semibold' : 'sr-only'}>{meta.label}</span>
    </span>
  );
}

export function DueChip({ date, done }: { date: string; done?: boolean }) {
  const { text, tone } = describeDue(date);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
        done
          ? 'bg-success-soft text-success-foreground'
          : tone === 'overdue'
            ? 'bg-danger-soft text-danger-foreground'
            : tone === 'soon'
              ? 'bg-warning-soft text-warning-foreground'
              : 'bg-surface-muted text-foreground-muted',
      )}
    >
      <CalendarDays className="h-3 w-3" aria-hidden="true" />
      {!done && tone === 'overdue' && <span className="sr-only">Overdue:</span>}
      {text}
    </span>
  );
}

export function LabelChip({ label }: { label: string }) {
  return (
    <span className={cn('rounded-md px-1.5 py-0.5 text-[11px] font-semibold', labelColor(label))}>
      {label}
    </span>
  );
}
