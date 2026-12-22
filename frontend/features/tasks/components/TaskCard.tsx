'use client';

import { useEffect, useRef } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Link2, ListChecks, MessageSquare, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { AssigneePicker } from '@/features/users/components/AssigneePicker';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/utils';
import { DueChip, LabelChip, PriorityFlag } from '@/features/tasks/components/TaskMeta';
import { LikeButton } from '@/features/tasks/components/LikeButton';
import type { Task } from '@/features/tasks/types';
import type { User } from '@/features/users/types';

interface TaskCardProps {
  task: Task;
  users?: User[];
  onDelete?: (id: number) => void;
  onOpen?: (id: number) => void;
  onAssigneeChange?: (id: number, assigned_to: number | null) => void;
  onLike?: (task: Task, liked: boolean) => void;
  readOnly?: boolean;
}

export function TaskCardView({
  task,
  users = [],
  onDelete,
  onAssigneeChange,
  onLike,
  dragging,
  overlay,
}: TaskCardProps & { dragging?: boolean; overlay?: boolean }) {
  const pending = task.id < 0;
  const steps = task.checklist ?? [];
  const stepsDone = steps.filter((step) => step.done).length;
  const links = task.links?.length ?? 0;
  const labels = task.labels ?? [];

  return (
    <div
      className={cn(
        'group relative rounded-xl border border-line bg-surface p-3 transition-[border-color,box-shadow]',
        !overlay && 'hover:border-primary/40 hover:shadow-md',
        dragging && 'opacity-30',
        overlay && 'rotate-2 cursor-grabbing shadow-xl ring-2 ring-primary',
        pending && 'opacity-60',
      )}
    >
      {labels.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1 pr-6">
          {labels.map((label) => (
            <LabelChip key={label} label={label} />
          ))}
        </div>
      )}

      <p className="pr-6 text-sm font-medium leading-snug text-foreground">{task.title}</p>

      {task.description && (
        <p className="mt-1 line-clamp-2 text-xs text-foreground-muted">{task.description}</p>
      )}

      {(task.due_date || steps.length > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {task.due_date && <DueChip date={task.due_date} done={task.status === 'done'} />}
          {steps.length > 0 && (
            <span
              className={cn(
                'inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums',
                stepsDone === steps.length ? 'text-success-foreground' : 'text-foreground-muted',
              )}
              title={`${stepsDone} of ${steps.length} steps done`}
            >
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              {stepsDone}/{steps.length}
            </span>
          )}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-foreground-subtle">
          <PriorityFlag priority={task.priority} />
          {!pending && (
            <LikeButton
              likedBy={task.liked_by}
              subject={task.title}
              disabled={!onLike || overlay}
              onToggle={(liked) => onLike?.(task, liked)}
            />
          )}
          {!!task.comments_count && (
            <span className="flex items-center gap-1 text-[11px] font-semibold" title="Comments">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              {task.comments_count}
              <span className="sr-only">comments</span>
            </span>
          )}
          {links > 0 && (
            <span className="flex items-center gap-1 text-[11px] font-semibold" title="Links">
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              {links}
              <span className="sr-only">links</span>
            </span>
          )}
        </div>

        {onAssigneeChange && !overlay && !pending ? (
          <div
            onPointerDown={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <AssigneePicker
              compact
              users={users}
              value={task.assigned_to}
              assignee={task.assignee}
              onChange={(assigned_to) => onAssigneeChange(task.id, assigned_to)}
              showSearch={users.length > 4}
            />
          </div>
        ) : task.assignee ? (
          <Avatar name={task.assignee.name} size="sm" />
        ) : null}
      </div>

      {onDelete && !overlay && !pending && (
        <IconButton
          label={`Delete ${task.title}`}
          tone="danger"
          size="sm"
          onPointerDown={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            if (window.confirm(`Delete "${task.title}"?`)) onDelete(task.id);
          }}
          className="absolute right-2 top-2 opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Trash2 />
        </IconButton>
      )}
    </div>
  );
}

export function TaskCard({
  task,
  users,
  onDelete,
  onOpen,
  onAssigneeChange,
  onLike,
  readOnly = false,
}: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
    disabled: task.id < 0 || readOnly,
  });

  // A pointerup after a drag still fires onClick, which would open the detail
  // page every time a card is dropped. Swallow exactly one click.
  const justDragged = useRef(false);

  useEffect(() => {
    if (isDragging) justDragged.current = true;
  }, [isDragging]);

  const handleClick = () => {
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    onOpen?.(task.id);
  };

  return (
    <div
      ref={setNodeRef}
      style={transform ? { transform: CSS.Translate.toString(transform) } : undefined}
      {...attributes}
      {...listeners}
      onClick={handleClick}
      className="cursor-grab touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/40 active:cursor-grabbing"
    >
      <TaskCardView
        task={task}
        users={users}
        onDelete={readOnly ? undefined : onDelete}
        onAssigneeChange={readOnly ? undefined : onAssigneeChange}
        onLike={readOnly ? undefined : onLike}
        dragging={isDragging}
      />
    </div>
  );
}
