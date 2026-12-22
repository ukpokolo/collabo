'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { boardsApi } from '@/features/board/api';
import { COLUMNS } from '@/features/board/constants';
import { boardKeys } from '@/features/board/keys';
import { getLastBoardId } from '@/features/board/lastBoard';
import { useBoards } from '@/features/board/hooks/useBoards';
import { canWriteTasks } from '@/features/board/types';
import { tasksApi } from '@/features/tasks/api';
import { taskKeys } from '@/features/tasks/keys';
import { ChecklistEditor, inputClass, LabelsEditor, LinksEditor } from '@/features/tasks/components/editors';
import { PriorityPicker } from '@/features/tasks/components/PriorityPicker';
import { addDays, toYmd } from '@/lib/dates';
import { ApiError } from '@/lib/http';
import { toast } from '@/store/useToastStore';
import { useUiStore, type NewTaskDefaults } from '@/store/useUiStore';
import type { ChecklistItem, Priority, TaskLink, TaskStatus } from '@/features/tasks/types';

export function NewTaskDialog() {
  const defaults = useUiStore((state) => state.newTask);
  const close = useUiStore((state) => state.closeNewTask);

  if (!defaults) return null;

  return (
    <Dialog label="New task" onClose={close}>
      <NewTaskForm defaults={defaults} onDone={close} />
    </Dialog>
  );
}

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[13px] font-semibold text-foreground-muted">{label}</p>
      {children}
    </div>
  );
}

function NewTaskForm({ defaults, onDone }: { defaults: NewTaskDefaults; onDone: () => void }) {
  const client = useQueryClient();
  const { data: boards, isLoading } = useBoards();
  const writable = (boards ?? []).filter((board) => canWriteTasks(board.role));

  const [picked, setPicked] = useState<number | null>(defaults.boardId ?? null);
  const fallback = writable.find((board) => board.id === getLastBoardId()) ?? writable[0];
  const boardId = picked ?? fallback?.id ?? null;

  const { data: members } = useQuery({
    queryKey: boardKeys.members(boardId ?? 0),
    queryFn: ({ signal }) => boardsApi.members(boardId!, signal),
    enabled: boardId !== null,
    staleTime: 5 * 60_000,
  });

  const [title, setTitle] = useState(defaults.title ?? '');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaults.status ?? 'todo');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState(defaults.due_date ?? '');
  const [assignee, setAssignee] = useState('');
  const [labels, setLabels] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [links, setLinks] = useState<TaskLink[]>([]);

  const create = useMutation({
    mutationFn: () =>
      tasksApi.create(boardId!, {
        title: title.trim(),
        description: description.trim() || null,
        status,
        priority,
        due_date: dueDate || null,
        assigned_to: assignee ? Number(assignee) : null,
        labels,
        checklist,
        links,
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: taskKeys.board(boardId!) });
      client.invalidateQueries({ queryKey: ['workspace'] });
      toast.success('Task created');
      onDone();
    },
  });

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (title.trim() && boardId !== null && !create.isPending) create.mutate();
  };

  const error = create.error instanceof ApiError ? create.error : undefined;
  const firstError = error?.errors ? Object.values(error.errors)[0]?.[0] : undefined;
  const today = new Date();

  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit();
      }}
      className="flex max-h-[calc(100dvh-24px)] flex-col"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="text-lg font-bold">New task</h2>
        <IconButton label="Close" onClick={onDone}>
          <X />
        </IconButton>
      </div>

      {!isLoading && writable.length === 0 ? (
        <p className="px-5 py-8 text-sm text-foreground-muted">
          You need a board you can edit before adding tasks.{' '}
          <Link href="/" onClick={onDone} className="font-semibold text-primary hover:underline">
            Go to your boards
          </Link>
        </p>
      ) : (
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="space-y-2">
            <input
              autoFocus
              value={title}
              maxLength={255}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="What needs doing?"
              aria-label="Title"
              className="w-full bg-transparent font-display text-xl font-bold outline-none placeholder:text-foreground-subtle"
            />
            <textarea
              rows={3}
              value={description}
              maxLength={10000}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add any context your teammates need"
              aria-label="Description"
              className={inputClass}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Labelled label="Board">
              <select
                value={boardId ?? ''}
                aria-label="Board"
                onChange={(event) => {
                  setPicked(Number(event.target.value));
                  setAssignee('');
                }}
                className={inputClass}
              >
                {writable.map((board) => (
                  <option key={board.id} value={board.id}>
                    {board.name}
                  </option>
                ))}
              </select>
            </Labelled>
            <Labelled label="Assignee">
              <select value={assignee} aria-label="Assignee" onChange={(event) => setAssignee(event.target.value)} className={inputClass}>
                <option value="">Unassigned</option>
                {members?.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </Labelled>
            <Labelled label="Column">
              <select value={status} aria-label="Column" onChange={(event) => setStatus(event.target.value as TaskStatus)} className={inputClass}>
                {COLUMNS.map((column) => (
                  <option key={column.key} value={column.key}>
                    {column.label}
                  </option>
                ))}
              </select>
            </Labelled>
            <Labelled label="Due date">
              <input type="date" value={dueDate} aria-label="Due date" onChange={(event) => setDueDate(event.target.value)} className={inputClass} />
              <div className="flex gap-3 text-xs font-semibold text-primary">
                <button type="button" onClick={() => setDueDate(toYmd(today))} className="hover:underline">
                  Today
                </button>
                <button type="button" onClick={() => setDueDate(toYmd(addDays(today, 1)))} className="hover:underline">
                  Tomorrow
                </button>
                <button type="button" onClick={() => setDueDate(toYmd(addDays(today, 7)))} className="hover:underline">
                  In a week
                </button>
              </div>
            </Labelled>
          </div>

          <Labelled label="Priority">
            <PriorityPicker value={priority} onChange={setPriority} />
          </Labelled>
          <Labelled label="Labels">
            <LabelsEditor value={labels} onChange={setLabels} />
          </Labelled>
          <Labelled label="Checklist">
            <ChecklistEditor value={checklist} onChange={setChecklist} />
          </Labelled>
          <Labelled label="Links">
            <LinksEditor value={links} onChange={setLinks} />
          </Labelled>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-line px-5 py-3">
        {firstError && (
          <p role="alert" className="mr-auto text-xs text-danger-foreground">
            {firstError}
          </p>
        )}
        <span className="mr-auto hidden text-xs text-foreground-subtle sm:inline">
          {firstError ? '' : 'Ctrl or ⌘ + Enter to create'}
        </span>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={create.isPending} disabled={!title.trim() || boardId === null}>
          Create task
        </Button>
      </div>
    </form>
  );
}
