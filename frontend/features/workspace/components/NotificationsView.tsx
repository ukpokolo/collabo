'use client';

import Link from 'next/link';
import { Page } from '@/components/layout/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Surface';
import type { Notice } from '@/features/workspace/api';
import { EmptyState } from '@/features/workspace/components/EmptyState';
import { useMarkRead, useNotifications } from '@/features/workspace/hooks';
import { cn, relativeTime } from '@/lib/utils';

const VERB: Record<Notice['kind'], string> = {
  assigned: 'assigned you',
  commented: 'commented on',
  liked: 'liked',
  added: 'added you to',
};

export function NotificationsView() {
  const { data, isError, error, refetch } = useNotifications();
  const markRead = useMarkRead();

  return (
    <Page
      title="Notifications"
      actions={
        !!data?.unread && (
          <Button size="sm" variant="secondary" onClick={() => markRead.mutate(undefined)}>
            Mark all read
          </Button>
        )
      }
    >
      {isError ? (
        <ErrorState title="Couldn't load notifications" error={error} onRetry={() => refetch()} />
      ) : !data ? (
        <Skeleton className="h-40" />
      ) : data.data.length === 0 ? (
        <EmptyState title="Nothing new">
          When someone assigns you a task, comments, likes your work or adds you to a board, you will see it here.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {data.data.map((notice) => (
            <li key={notice.id}>
              <Link
                href={notice.task ? `/tasks/${notice.task.id}` : `/boards/${notice.board.id}`}
                onClick={() => !notice.read && markRead.mutate([notice.id])}
                className={cn('flex gap-3 p-4 hover:bg-surface-muted', !notice.read && 'bg-primary-soft/60')}
              >
                <Avatar name={notice.actor.name} size="lg" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm">
                    <strong>{notice.actor.name}</strong> {VERB[notice.kind]}{' '}
                    <strong className="break-words">{notice.task?.title ?? notice.board.name}</strong>
                  </span>
                  {notice.excerpt && <span className="mt-1 block truncate text-sm text-foreground-muted">{notice.excerpt}</span>}
                  <span className="mt-1 block text-xs text-foreground-subtle">
                    {notice.board.name}, {relativeTime(notice.created_at)}
                  </span>
                </span>
                {!notice.read && (
                  <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-coral">
                    <span className="sr-only">Unread</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
