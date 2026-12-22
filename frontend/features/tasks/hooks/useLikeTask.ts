'use client';

import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { tasksApi } from '@/features/tasks/api';
import { taskKeys } from '@/features/tasks/keys';
import { useSession } from '@/features/auth/hooks/useSession';
import type { Task } from '@/features/tasks/types';

/** Apply a change to one task wherever it is cached: its board, its page, cross-board lists. */
function patchEverywhere(client: QueryClient, task: Task, update: (task: Task) => Task) {
  const inList = (current: unknown) =>
    Array.isArray(current)
      ? (current as Task[]).map((item) => (item.id === task.id ? update(item) : item))
      : current;

  client.setQueriesData({ queryKey: taskKeys.board(task.board_id) }, inList);
  client.setQueriesData({ queryKey: ['workspace', 'tasks'] }, inList);
  client.setQueryData<Task>(taskKeys.detail(task.id), (current) =>
    current ? update(current) : current,
  );
}

export function useLikeTask() {
  const client = useQueryClient();
  const { user } = useSession();

  return useMutation({
    mutationFn: ({ task, liked }: { task: Task; liked: boolean }) =>
      tasksApi.setLiked(task.id, liked),

    onMutate: ({ task, liked }) => {
      if (!user) return;
      patchEverywhere(client, task, (current) => ({
        ...current,
        liked_by: liked
          ? [...new Set([...current.liked_by, user.id])]
          : current.liked_by.filter((id) => id !== user.id),
      }));
    },

    onSuccess: (updated) =>
      patchEverywhere(client, updated, (current) => ({
        ...current,
        liked_by: updated.liked_by,
      })),

    onError: (_error, { task }) => {
      client.invalidateQueries({ queryKey: taskKeys.board(task.board_id) });
      client.invalidateQueries({ queryKey: taskKeys.detail(task.id) });
      client.invalidateQueries({ queryKey: ['workspace', 'tasks'] });
    },
  });
}
