'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, Trash2 } from 'lucide-react';
import { AssigneePicker } from '@/features/users/components/AssigneePicker';
import { StatusSelect } from '@/features/tasks/components/StatusSelect';
import { Comments } from '@/features/tasks/components/Comments';
import { ChecklistEditor, inputClass, LabelsEditor, LinksEditor } from '@/features/tasks/components/editors';
import { LikeButton } from '@/features/tasks/components/LikeButton';
import { PriorityPicker } from '@/features/tasks/components/PriorityPicker';
import { useLikeTask } from '@/features/tasks/hooks/useLikeTask';
import { PresenceStack } from '@/features/presence/components/PresenceStack';
import { Button } from '@/components/ui/Button';
import { SectionLabel, Skeleton } from '@/components/ui/Surface';
import { ErrorState } from '@/components/ui/ErrorState';
import { useTask } from '@/features/tasks/hooks/useTask';
import { useBoardMembers, useCurrentBoard } from '@/features/board/hooks/useBoards';
import { BoardProvider } from '@/features/board/context';
import { useDeleteTask, useUpdateTask } from '@/features/tasks/hooks/useTasks';
import { useTaskBroadcast } from '@/features/tasks/hooks/useTaskBroadcast';
import { usePresence } from '@/features/presence/hooks/usePresence';
import { ApiError } from '@/lib/http';
import { cn, relativeTime } from '@/lib/utils';
import type { Task, TaskStatus, UpdateTaskInput } from '@/features/tasks/types';

function DetailHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-3 sm:px-5">
      {children}
    </header>
  );
}

function BackLink({ boardId }: { boardId?: number }) {
  return (
    <Link
      href={boardId ? `/boards/${boardId}` : '/'}
      className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-sm text-foreground-muted transition-colors hover:bg-surface-muted"
    >
      <ArrowLeft className="h-4 w-4" />
      Board
    </Link>
  );
}

export function TaskDetail({ taskId }: { taskId: number }) {
  const router = useRouter();
  const { data: task, isLoading, isError, error, refetch } = useTask(taskId);

  if (isLoading) {
    return (
      <>
        <DetailHeader>
          <BackLink />
        </DetailHeader>
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto grid w-full max-w-5xl gap-6 p-4 sm:p-8 lg:grid-cols-[1fr_260px] lg:gap-8">
            <div className="min-w-0 space-y-6">
              <Skeleton className="h-9 w-2/3" />
              <div className="space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-48" />
              </div>
            </div>
            <aside className="space-y-6">
              <div className="space-y-2">
                <Skeleton className="h-3 w-16" />
                <div className="flex gap-1.5">
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-8 w-24" />
                </div>
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-11" />
              </div>
              <div className="space-y-2 border-t border-line pt-4">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </aside>
          </div>
        </div>
      </>
    );
  }

  if (isError || !task) {
    const gone = error instanceof ApiError && error.status === 404;
    return (
      <>
        <DetailHeader>
          <BackLink />
        </DetailHeader>
        <div className="mx-auto w-full max-w-2xl p-4 sm:p-8">
          <ErrorState
            title={gone ? `Task #${taskId} no longer exists` : "Couldn't load this task"}
            error={gone ? undefined : error}
            onRetry={gone ? undefined : () => refetch()}
            action={
              <Button variant="ghost" size="sm" onClick={() => router.push('/')}>
                Back to board
              </Button>
            }
          />
        </div>
      </>
    );
  }

  // The task is the only thing that knows which board it is on, so the
  // board context starts here and everything that needs it sits below.
  return (
    <BoardProvider boardId={task.board_id}>
      <TaskDetailBody task={task} />
    </BoardProvider>
  );
}

function TaskDetailBody({ task }: { task: Task }) {
  const router = useRouter();
  const taskId = task.id;
  const { data: users } = useBoardMembers();
  const { data: board } = useCurrentBoard();
  const readOnly = board?.role === 'viewer';
  const { mutate: updateTask } = useUpdateTask();
  const { mutate: deleteTask } = useDeleteTask();

  useTaskBroadcast();
  usePresence();

  const { mutate: likeTask } = useLikeTask();

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setTitle(task.title);
    setDescription(task.description ?? '');
  }, [task.id, task.title, task.description]);

  const commit = (patch: UpdateTaskInput) => {
    updateTask({ id: taskId, input: patch });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  };

  return (
    <>
      <DetailHeader>
        <div className="flex min-w-0 items-center gap-3">
          <BackLink boardId={task.board_id} />
          <span className="truncate text-sm text-foreground-subtle">{board?.name}</span>
          {saved && (
            <span role="status" className="flex animate-fade-in items-center gap-1 text-xs font-semibold text-success-foreground">
              <Check className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Saved</span>
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <PresenceStack />
          <LikeButton
            likedBy={task.liked_by}
            subject="this task"
            disabled={readOnly}
            onToggle={(liked) => likeTask({ task, liked })}
            className="text-sm"
          />
          {!readOnly && (
            <Button
              variant="danger"
              size="sm"
              aria-label="Delete"
              onClick={() => {
                if (!window.confirm(`Delete "${task.title}"?`)) return;
                deleteTask(task.id);
                router.push(`/boards/${task.board_id}`);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </Button>
          )}
        </div>
      </DetailHeader>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto grid w-full max-w-5xl gap-8 p-4 sm:p-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0 space-y-8">
            <div className="space-y-4">
              <textarea
                rows={1}
                value={title}
                readOnly={readOnly}
                maxLength={255}
                onChange={(event) => setTitle(event.target.value.replace(/\n/g, ' '))}
                onBlur={() => title.trim() && title !== task.title && commit({ title: title.trim() })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    event.currentTarget.blur();
                  }
                }}
                aria-label="Task title"
                className="w-full resize-none rounded-lg border border-transparent bg-transparent px-2 py-1 font-display text-2xl font-bold leading-tight text-foreground outline-none [field-sizing:content] enabled:hover:border-line focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20 sm:text-3xl"
              />
              <textarea
                rows={5}
                readOnly={readOnly}
                value={description}
                maxLength={10000}
                onChange={(event) => setDescription(event.target.value)}
                onBlur={() =>
                  description !== (task.description ?? '') &&
                  commit({ description: description.trim() || null })
                }
                placeholder="Add a more detailed description…"
                aria-label="Task description"
                className={cn(inputClass, 'resize-y leading-relaxed')}
              />
            </div>

            <section className="space-y-3">
              <h2 className="text-lg font-bold">Checklist</h2>
              <ChecklistEditor
                value={task.checklist ?? []}
                readOnly={readOnly}
                onChange={(checklist) => commit({ checklist })}
              />
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold">Links</h2>
              <LinksEditor
                value={task.links ?? []}
                readOnly={readOnly}
                onChange={(links) => commit({ links })}
              />
            </section>

            <Comments task={task} readOnly={readOnly} isOwner={board?.role === 'owner'} />
          </div>

          <aside className="space-y-5 lg:border-l lg:border-line lg:pl-6">
            <fieldset disabled={readOnly} className="space-y-5 disabled:opacity-60">
              <section>
                <SectionLabel className="mb-2">Status</SectionLabel>
                <StatusSelect
                  value={task.status}
                  onChange={(status: TaskStatus) => commit({ status })}
                />
              </section>

              <section>
                <SectionLabel className="mb-2">Assignee</SectionLabel>
                <AssigneePicker
                  users={users ?? []}
                  value={task.assigned_to}
                  assignee={task.assignee}
                  onChange={(assigned_to) => commit({ assigned_to })}
                />
              </section>

              <section>
                <SectionLabel className="mb-2">Priority</SectionLabel>
                <PriorityPicker value={task.priority} onChange={(priority) => commit({ priority })} />
              </section>

              <section>
                <SectionLabel className="mb-2">Due date</SectionLabel>
                <input
                  type="date"
                  value={task.due_date ?? ''}
                  onChange={(event) => commit({ due_date: event.target.value || null })}
                  aria-label="Due date"
                  className={inputClass}
                />
              </section>

              <section>
                <SectionLabel className="mb-2">Labels</SectionLabel>
                <LabelsEditor
                  value={task.labels ?? []}
                  readOnly={readOnly}
                  onChange={(labels) => commit({ labels })}
                />
              </section>
            </fieldset>

            <section className="space-y-2 border-t border-line pt-4 text-xs text-foreground-muted">
              <div className="flex justify-between gap-2">
                <span>Created</span>
                <span className="text-foreground">{relativeTime(task.created_at)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Updated</span>
                <span className="text-foreground">{relativeTime(task.updated_at)}</span>
              </div>
              <p className="pt-1 text-foreground-subtle">Changes save as you make them.</p>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
