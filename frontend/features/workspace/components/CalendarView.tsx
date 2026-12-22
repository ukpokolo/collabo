'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Page } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { TaskList } from '@/features/workspace/components/TaskRow';
import { useMyTasks } from '@/features/workspace/hooks';
import { addDays, fromYmd, toYmd } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/store/useUiStore';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarView() {
  const openNewTask = useUiStore((state) => state.openNewTask);
  const today = toYmd(new Date());
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  // Six Monday-first weeks always cover the month.
  const start = addDays(month, -((month.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const { data: tasks, isError, error, refetch } = useMyTasks({
    due_from: toYmd(days[0]!),
    due_to: toYmd(days[41]!),
  });

  const on = (day: string) => (tasks ?? []).filter((task) => task.due_date === day);
  const shift = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const dayTasks = on(selected);

  return (
    <Page title="Calendar">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <IconButton label="Previous month" onClick={() => shift(-1)}>
            <ChevronLeft />
          </IconButton>
          <IconButton label="Next month" onClick={() => shift(1)}>
            <ChevronRight />
          </IconButton>
          <h2 className="ml-2 text-xl font-bold" aria-live="polite">
            {month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
          </h2>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setSelected(today);
            setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
          }}
        >
          Today
        </Button>
      </div>

      {isError && <ErrorState title="Couldn't load the calendar" error={error} onRetry={() => refetch()} />}

      <div className="overflow-hidden rounded-xl border border-line bg-line">
        <div className="grid grid-cols-7 gap-px">
          {WEEKDAYS.map((day) => (
            <div key={day} className="bg-surface-muted py-2 text-center text-xs font-semibold text-foreground-muted">
              {day}
            </div>
          ))}
          {days.map((date) => {
            const key = toYmd(date);
            const items = on(key);
            const outside = date.getMonth() !== month.getMonth();
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(key)}
                aria-pressed={selected === key}
                aria-label={`${date.toDateString()}, ${items.length} tasks due`}
                className={cn(
                  'flex min-h-[64px] min-w-0 flex-col items-stretch gap-1 p-1.5 text-left sm:min-h-[104px]',
                  outside ? 'bg-surface-muted/90 text-foreground-subtle' : 'bg-surface',
                  selected === key && 'relative ring-2 ring-inset ring-primary',
                )}
              >
                <span
                  className={cn(
                    'grid h-6 w-6 place-items-center rounded-full text-xs font-bold',
                    key === today && 'bg-accent text-ink',
                  )}
                >
                  {date.getDate()}
                </span>
                {items.slice(0, 3).map((task) => (
                  <span
                    key={task.id}
                    className={cn(
                      'hidden truncate rounded px-1.5 py-0.5 text-[11px] font-semibold sm:block',
                      task.status === 'done'
                        ? 'bg-success-soft text-success-foreground line-through'
                        : 'bg-primary-soft text-primary',
                    )}
                  >
                    {task.title}
                  </span>
                ))}
                {items.length > 3 && <span className="hidden text-[11px] font-semibold sm:block">+{items.length - 3} more</span>}
                {items.length > 0 && <span className="mx-auto h-1.5 w-1.5 rounded-full bg-primary sm:hidden" />}
              </button>
            );
          })}
        </div>
      </div>

      <section className="mt-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">
            Due {fromYmd(selected).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </h2>
          <Button size="sm" onClick={() => openNewTask({ due_date: selected })}>
            <Plus className="h-4 w-4" />
            Add for this day
          </Button>
        </div>
        {dayTasks.length ? (
          <TaskList tasks={dayTasks} />
        ) : (
          <p className="text-sm text-foreground-muted">
            Nothing is due. Set a due date on any task and it appears here. See <Link href="/tasks" className="font-semibold text-primary hover:underline">all your tasks</Link>.
          </p>
        )}
      </section>
    </Page>
  );
}
