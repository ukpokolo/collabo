'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Page } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Surface';
import { EmptyState } from '@/features/workspace/components/EmptyState';
import { TaskList } from '@/features/workspace/components/TaskRow';
import { useMyTasks } from '@/features/workspace/hooks';
import { addDays, toYmd } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/store/useUiStore';
import type { Task } from '@/features/tasks/types';

function group(tasks: Task[]) {
  const today = toYmd(new Date());
  const week = toYmd(addDays(new Date(), 7));
  const open = tasks.filter((task) => task.status !== 'done');
  const byDue = (a: Task, b: Task) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999');

  return [
    { title: 'Overdue', tasks: open.filter((t) => t.due_date && t.due_date < today) },
    { title: 'Due today', tasks: open.filter((t) => t.due_date === today) },
    { title: 'Next seven days', tasks: open.filter((t) => t.due_date && t.due_date > today && t.due_date <= week) },
    { title: 'Later', tasks: open.filter((t) => t.due_date && t.due_date > week) },
    { title: 'No due date', tasks: open.filter((t) => !t.due_date) },
    { title: 'Completed', tasks: tasks.filter((t) => t.status === 'done').slice(0, 20) },
  ]
    .map((section) => ({ ...section, tasks: [...section.tasks].sort(byDue) }))
    .filter((section) => section.tasks.length);
}

export function MyTasksView() {
  const [scope, setScope] = useState<'assigned' | 'all'>('assigned');
  const openNewTask = useUiStore((state) => state.openNewTask);
  const { data: tasks, isError, error, refetch } = useMyTasks({ scope });
  const sections = group(tasks ?? []);

  return (
    <Page title="My tasks">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Which tasks" className="flex rounded-lg border border-line bg-surface p-1">
          {(
            [
              ['assigned', 'Assigned to me'],
              ['all', 'Everything on my boards'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={scope === value}
              onClick={() => setScope(value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-semibold',
                scope === value ? 'bg-ink text-white' : 'text-foreground-muted hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Button onClick={() => openNewTask()}>
          <Plus className="h-4 w-4" />
          Create task
        </Button>
      </div>

      {isError ? (
        <ErrorState title="Couldn't load your tasks" error={error} onRetry={() => refetch()} />
      ) : !tasks ? (
        <Skeleton className="h-48" />
      ) : sections.length === 0 ? (
        <EmptyState title="You're all clear">
          {scope === 'assigned' ? 'Tasks assigned to you, on any board, collect here.' : 'Your boards have no tasks yet.'}
        </EmptyState>
      ) : (
        <div className="space-y-7">
          {sections.map((section) => (
            <section key={section.title} className="space-y-2">
              <h2 className={cn('text-base font-bold', section.title === 'Overdue' && 'text-danger-foreground')}>
                {section.title}
                <span className="ml-2 text-sm font-semibold text-foreground-subtle">{section.tasks.length}</span>
              </h2>
              <TaskList tasks={section.tasks} />
            </section>
          ))}
        </div>
      )}
    </Page>
  );
}
