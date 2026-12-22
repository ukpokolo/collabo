'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '@/features/tasks/api';
import { taskKeys } from '@/features/tasks/keys';

export function useComments(taskId: number) {
  return useQuery({
    queryKey: taskKeys.comments(taskId),
    queryFn: ({ signal }) => tasksApi.comments(taskId, signal),
    staleTime: 15_000,
  });
}

/** Add, edit, delete and like. Each one refetches the thread and the count. */
export function useCommentActions(taskId: number, boardId: number) {
  const client = useQueryClient();
  const refresh = () => {
    client.invalidateQueries({ queryKey: taskKeys.comments(taskId) });
    client.invalidateQueries({ queryKey: taskKeys.detail(taskId) });
    client.invalidateQueries({ queryKey: taskKeys.board(boardId) });
  };

  return {
    add: useMutation({
      mutationFn: (body: string) => tasksApi.addComment(taskId, body),
      onSuccess: refresh,
    }),
    edit: useMutation({
      mutationFn: ({ id, body }: { id: number; body: string }) => tasksApi.editComment(id, body),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: number) => tasksApi.removeComment(id),
      onSuccess: refresh,
    }),
    like: useMutation({
      mutationFn: ({ id, liked }: { id: number; liked: boolean }) =>
        tasksApi.setCommentLiked(id, liked),
      onSuccess: refresh,
    }),
  };
}
