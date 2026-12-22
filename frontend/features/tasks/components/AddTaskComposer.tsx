'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useBoardStore } from '@/features/board/store';
import { useBoardId } from '@/features/board/context';
import { useUiStore } from '@/store/useUiStore';
import type { TaskStatus } from '@/features/tasks/types';

interface AddTaskComposerProps {
  status: TaskStatus;
  onCreate: (title: string, status: TaskStatus) => void;
}

export function AddTaskComposer({ status, onCreate }: AddTaskComposerProps) {
  const boardId = useBoardId();
  const { composerColumn, openComposer, closeComposer } = useBoardStore();
  const [title, setTitle] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const openNewTask = useUiStore((state) => state.openNewTask);

  const open = composerColumn === status;
  // Set while the text is being handed to the full dialog, so blur doesn't save it too.
  const handingOff = useRef(false);

  useEffect(() => {
    if (!open) return;
    handingOff.current = false;
    inputRef.current?.focus();
  }, [open]);

  const submit = () => {
    if (handingOff.current) return;
    const trimmed = title.trim();
    if (!trimmed) {
      closeComposer();
      return;
    }
    onCreate(trimmed, status);
    setTitle('');
    inputRef.current?.focus();
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => openComposer(status)}
        className="flex w-full items-center gap-1.5 rounded-md px-2 py-2 text-sm text-foreground-muted transition-colors hover:bg-surface hover:text-foreground"
      >
        <Plus className="h-4 w-4" />
        Add task
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-primary/40 bg-surface p-2 shadow-sm ring-2 ring-primary/20">
      <textarea
        ref={inputRef}
        rows={2}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            submit();
          }
          if (event.key === 'Escape') {
            setTitle('');
            closeComposer();
          }
        }}
        onBlur={submit}
        placeholder="Task name…"
        aria-label="New task name"
        className="w-full resize-none bg-transparent text-sm text-foreground outline-none placeholder:text-foreground-subtle"
      />
      <div className="mt-1 flex items-center justify-between gap-2">
        <button
          type="button"
          // Keep focus in the box, or its blur would save the card first.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            const draft = title.trim();
            handingOff.current = true;
            setTitle('');
            closeComposer();
            openNewTask({ boardId, status, title: draft });
          }}
          className="text-xs font-semibold text-primary hover:underline"
        >
          Add details
        </button>
        <Button
          size="sm"
          onMouseDown={(event) => event.preventDefault()}
          onClick={submit}
          className="ml-auto"
        >
          Save
        </Button>
      </div>
    </div>
  );
}
