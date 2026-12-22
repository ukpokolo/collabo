'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Page } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Surface';
import { useSession } from '@/features/auth/hooks/useSession';
import { useBoards } from '@/features/board/hooks/useBoards';
import { EmptyState } from '@/features/workspace/components/EmptyState';
import { TaskList } from '@/features/workspace/components/TaskRow';
import { useMyTasks } from '@/features/workspace/hooks';
import { addDays, toYmd } from '@/lib/dates';
import { useUiStore } from '@/store/useUiStore';

export function HomeView() {
  const { user } = useSession();
  const openNewTask = useUiStore((state) => state.openNewTask);
  const { data: tasks, isError, error, refetch } = useMyTasks();
  const { data: boards } = useBoards();

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const today = toYmd(now);
  const nextWeek = toYmd(addDays(now, 7));

  const open = (tasks ?? []).filter((task) => task.status !== 'done');
  const mine = open.filter((task) => task.assigned_to === user?.id);
  const overdue = mine.filter((task) => task.due_date && task.due_date < today);
  const comingUp = mine
    .filter((task) => task.due_date && task.due_date >= today && task.due_date <= nextWeek)
    .sort((a, b) => a.due_date!.localeCompare(b.due_date!));
  const attention = [...overdue, ...comingUp].slice(0, 6);
  const recent = (tasks ?? []).slice(0, 6);

  return (
    <Page title="Home">
      {isError ? (
        <ErrorState title="Couldn't load your work" error={error} onRetry={() => refetch()} />
      ) : (
        <div className="space-y-8">
          <section className="flex flex-col gap-6 rounded-2xl bg-ink p-6 text-white sm:flex-row sm:items-end sm:justify-between sm:p-8">
            <div>
              <h2 className="text-3xl font-bold sm:text-4xl">
                {greeting}, {user?.name.split(' ')[0]}
              </h2>
              <p className="mt-2 text-sm text-white/75">
                {!tasks
                  ? 'Gathering your tasks…'
                  : mine.length === 0
                    ? 'Nothing is assigned to you right now.'
                    : `You have ${mine.length} open ${mine.length === 1 ? 'task' : 'tasks'}${overdue.length ? `, ${overdue.length} of them overdue` : ''}.`}
              </p>
            </div>
            <Button variant="accent" onClick={() => openNewTask()}>
              <Plus className="h-4 w-4" />
              Create a task
            </Button>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">Due soon</h2>
            {!tasks ? (
              <Skeleton className="h-24" />
            ) : attention.length ? (
              <TaskList tasks={attention} />
            ) : (
              <p className="rounded-xl border border-line bg-surface px-4 py-5 text-sm text-foreground-muted">
                Nothing of yours is due in the next seven days.
              </p>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">Your boards</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {boards?.map((board) => {
                const all = (tasks ?? []).filter((task) => task.board_id === board.id);
                const done = all.filter((task) => task.status === 'done').length;
                return (
                  <li key={board.id}>
                    <Link href={`/boards/${board.id}`} className="block rounded-xl border border-line bg-surface p-4 hover:border-primary/50">
                      <span className="block truncate font-display text-base font-bold">{board.name}</span>
                      <span className="mt-1 block text-xs text-foreground-muted">
                        {board.members_count ?? 1} {(board.members_count ?? 1) === 1 ? 'person' : 'people'}, {all.length - done} open
                      </span>
                      <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-surface-sunken">
                        <span className="block h-full rounded-full bg-success" style={{ width: all.length ? `${(done / all.length) * 100}%` : 0 }} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">Recently updated</h2>
            {!tasks ? (
              <Skeleton className="h-40" />
            ) : recent.length ? (
              <TaskList tasks={recent} />
            ) : (
              <EmptyState title="No tasks yet" action={<Button onClick={() => openNewTask()}>Create your first task</Button>}>
                Add a task with a due date, checklist and links, and it shows up here.
              </EmptyState>
            )}
          </section>
        </div>
      )}
    </Page>
  );
}
