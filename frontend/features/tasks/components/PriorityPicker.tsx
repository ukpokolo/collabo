'use client';

import { Flag } from 'lucide-react';
import { PRIORITY_META } from '@/features/tasks/components/TaskMeta';
import { PRIORITIES, type Priority } from '@/features/tasks/types';
import { cn } from '@/lib/utils';

export function PriorityPicker({
  value,
  onChange,
  disabled,
}: {
  value: Priority;
  onChange: (priority: Priority) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Priority" className="grid grid-cols-4 gap-1">
      {PRIORITIES.map((priority) => (
        <button
          key={priority}
          type="button"
          role="radio"
          aria-checked={value === priority}
          disabled={disabled}
          onClick={() => onChange(priority)}
          className={cn(
            'flex flex-col items-center gap-1 rounded-lg border px-1 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-60',
            value === priority
              ? 'border-primary bg-primary-soft text-foreground'
              : 'border-line text-foreground-muted enabled:hover:bg-surface-muted',
          )}
        >
          <Flag className={cn('h-3.5 w-3.5', PRIORITY_META[priority].color)} fill="currentColor" aria-hidden="true" />
          {PRIORITY_META[priority].label}
        </button>
      ))}
    </div>
  );
}
