'use client';

import Link from 'next/link';
import { ListChecks, MessageSquare } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { canWriteTasks } from '@/features/board/types';
import { useBoards } from '@/features/board/hooks/useBoards';
import { COLUMNS } from '@/features/board/constants';
import { tasksApi } from '@/features/tasks/api';
import { DueChip, PriorityFlag } from '@/features/tasks/components/TaskMeta';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { taskKeys } from '@/features/tasks/keys';
import { cn } from '@/lib/utils';
import type { Task } from '@/features/tasks/types';

/** One task in a cross-board list, with a tick box to finish it in place. */
export function TaskRow({ task }: { task: Task }) {
  const client = useQueryClient();
  const { data: boards } = useBoards();
  const canWrite = canWriteTasks(boards?.find((board) => board.id === task.board_id)?.role);
  const done = task.status === 'done';
  const column = COLUMNS.find((item) => item.key === task.status);
  const steps = task.checklist ?? [];

  const toggle = useMutation({
    mutationFn: () => tasksApi.update(task.id, { status: done ? 'todo' : 'done' }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['workspace'] });
      client.invalidateQueries({ queryKey: taskKeys.board(task.board_id) });
      client.invalidateQueries({ queryKey: taskKeys.detail(task.id) });
    },
  });
  const checked = toggle.isPending ? !done : done;

  return (
    <li className="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted/60">
      <input
        type="checkbox"
        checked={checked}
        disabled={!canWrite || toggle.isPending}
        onChange={() => toggle.mutate()}
        aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
        className="h-[18px] w-[18px] shrink-0 accent-emerald-600"
      />
      <Link href={`/tasks/${task.id}`} className="min-w-0 flex-1">
        <span className={cn('line-clamp-2 text-sm font-semibold sm:line-clamp-1', checked && 'text-foreground-subtle line-through')}>
          {task.title}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-foreground-muted">
          <span className="truncate">{task.board?.name}</span>
          <span className="flex shrink-0 items-center gap-1">
            <span className={cn('h-1.5 w-1.5 rounded-full', column?.dot)} />
            {column?.label}
          </span>
          {steps.length > 0 && (
            <span className="flex shrink-0 items-center gap-1">
              <ListChecks className="h-3 w-3" aria-hidden="true" />
              {steps.filter((s) => s.done).length}/{steps.length}
            </span>
          )}
          {!!task.comments_count && (
            <span className="flex shrink-0 items-center gap-1">
              <MessageSquare className="h-3 w-3" aria-hidden="true" />
              {task.comments_count}
            </span>
          )}
        </span>
      </Link>
      {task.due_date && <DueChip date={task.due_date} done={done} />}
      <PriorityFlag priority={task.priority} />
      {task.assignee && (
        <span className="hidden sm:block">
          <Avatar name={task.assignee.name} size="sm" />
        </span>
      )}
    </li>
  );
}

export function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} />
      ))}
    </ul>
  );
}
