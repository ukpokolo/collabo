'use client';

import Link from 'next/link';
import { Page } from '@/components/layout/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorState } from '@/components/ui/ErrorState';
import { Badge, Skeleton } from '@/components/ui/Surface';
import { useSession } from '@/features/auth/hooks/useSession';
import { useBoards } from '@/features/board/hooks/useBoards';
import { useTeam } from '@/features/workspace/hooks';

export function TeamView() {
  const { user } = useSession();
  const { data: team, isError, error, refetch } = useTeam();
  const { data: boards } = useBoards();
  const owned = boards?.filter((board) => board.role === 'owner') ?? [];

  return (
    <Page title="Team">
      <p className="mb-5 text-sm text-foreground-muted">
        Everyone who shares a board with you.
        {owned.length > 0 && (
          <>
            {' '}
            Invite people from{' '}
            {owned.slice(0, 3).map((board, i) => (
              <span key={board.id}>
                {i > 0 && ', '}
                <Link href={`/boards/${board.id}/members`} className="font-semibold text-primary hover:underline">
                  {board.name}
                </Link>
              </span>
            ))}
            .
          </>
        )}
      </p>

      {isError ? (
        <ErrorState title="Couldn't load your team" error={error} onRetry={() => refetch()} />
      ) : !team ? (
        <Skeleton className="h-40" />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {team.map((person) => (
            <li key={person.id} className="flex flex-wrap items-center gap-4 p-4">
              <Avatar name={person.name} size="lg" />
              <div className="min-w-0 flex-1 basis-[calc(100%-4rem)] sm:basis-0">
                <p className="truncate text-sm font-semibold">
                  {person.name}
                  {person.id === user?.id && <span className="ml-1.5 text-xs text-foreground-subtle">(you)</span>}
                </p>
                <a href={`mailto:${person.email}`} className="block truncate text-xs text-foreground-muted hover:underline">
                  {person.email}
                </a>
              </div>
              <ul className="flex max-w-full flex-wrap gap-1.5">
                {person.boards.map((board) => (
                  <li key={board.id}>
                    <Link href={`/boards/${board.id}`}>
                      <Badge tone={board.role === 'owner' ? 'primary' : 'neutral'} className="px-2 py-1 text-[11px]">
                        {board.name}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
              <span className="ml-auto text-right text-xs font-semibold text-foreground-muted sm:ml-0 sm:w-24">
                {person.open_tasks} open {person.open_tasks === 1 ? 'task' : 'tasks'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
