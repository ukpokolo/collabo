'use client';

import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Surface';
import { useSession } from '@/features/auth/hooks/useSession';
import { inputClass } from '@/features/tasks/components/editors';
import { LikeButton } from '@/features/tasks/components/LikeButton';
import { useCommentActions, useComments } from '@/features/tasks/hooks/useComments';
import { relativeTime } from '@/lib/utils';
import type { Comment, Task } from '@/features/tasks/types';

export function Comments({
  task,
  readOnly,
  isOwner,
}: {
  task: Task;
  readOnly: boolean;
  isOwner: boolean;
}) {
  const { user } = useSession();
  const { data: comments, isError, error, refetch } = useComments(task.id);
  const actions = useCommentActions(task.id, task.board_id);
  const [draft, setDraft] = useState('');

  const post = () => {
    const body = draft.trim();
    if (!body || actions.add.isPending) return;
    actions.add.mutate(body, { onSuccess: () => setDraft('') });
  };

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-bold">
        Comments{comments?.length ? <span className="ml-2 text-sm text-foreground-subtle">{comments.length}</span> : null}
      </h2>

      {isError ? (
        <ErrorState title="Couldn't load comments" error={error} onRetry={() => refetch()} />
      ) : !comments ? (
        <Skeleton className="h-16" />
      ) : comments.length === 0 ? (
        <p className="text-sm text-foreground-muted">
          {readOnly ? 'No comments yet.' : 'No comments yet. Ask a question or share an update.'}
        </p>
      ) : (
        <ul className="space-y-4">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              mine={comment.author.id === user?.id}
              canDelete={!readOnly && (comment.author.id === user?.id || isOwner)}
              readOnly={readOnly}
              onSave={(body) => actions.edit.mutate({ id: comment.id, body })}
              onDelete={() => actions.remove.mutate(comment.id)}
              onLike={(liked) => actions.like.mutate({ id: comment.id, liked })}
            />
          ))}
        </ul>
      )}

      {!readOnly && (
        <div className="flex gap-3">
          {user && <Avatar name={user.name} size="lg" />}
          <div className="min-w-0 flex-1 space-y-2">
            <textarea
              rows={2}
              value={draft}
              maxLength={5000}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) post();
              }}
              placeholder="Write a comment"
              aria-label="Write a comment"
              className={inputClass}
            />
            <div className="flex justify-end">
              <Button size="sm" onClick={post} loading={actions.add.isPending} disabled={!draft.trim()}>
                Comment
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function CommentItem({
  comment,
  mine,
  canDelete,
  readOnly,
  onSave,
  onDelete,
  onLike,
}: {
  comment: Comment;
  mine: boolean;
  canDelete: boolean;
  readOnly: boolean;
  onSave: (body: string) => void;
  onDelete: () => void;
  onLike: (liked: boolean) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(comment.body);

  return (
    <li className="flex gap-3">
      <Avatar name={comment.author.name} size="lg" />
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="font-semibold">{comment.author.name}</span>
          <span className="ml-2 text-xs text-foreground-subtle">
            {relativeTime(comment.created_at)}
            {comment.edited ? ', edited' : ''}
          </span>
        </p>

        {editing ? (
          <div className="mt-1 space-y-2">
            <textarea
              autoFocus
              rows={3}
              value={body}
              maxLength={5000}
              onChange={(event) => setBody(event.target.value)}
              aria-label="Edit comment"
              className={inputClass}
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!body.trim()}
                onClick={() => {
                  if (body.trim() !== comment.body) onSave(body.trim());
                  setEditing(false);
                }}
              >
                Save
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed">{comment.body}</p>
        )}

        {!editing && (
          <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-foreground-subtle">
            <LikeButton
              likedBy={comment.liked_by}
              subject={`comment by ${comment.author.name}`}
              disabled={readOnly}
              onToggle={onLike}
            />
            {mine && !readOnly && (
              <button
                type="button"
                className="hover:text-foreground"
                onClick={() => {
                  setBody(comment.body);
                  setEditing(true);
                }}
              >
                Edit
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                className="hover:text-danger-foreground"
                onClick={() => window.confirm('Delete this comment?') && onDelete()}
              >
                Remove
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
