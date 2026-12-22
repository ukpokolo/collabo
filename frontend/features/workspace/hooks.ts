'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { workspaceApi, type MyTaskParams } from '@/features/workspace/api';

// These views span boards, so they are not wired to a board channel; they
// refetch when opened, on focus and every half minute instead.
const FRESH = { staleTime: 10_000, refetchInterval: 30_000, refetchOnWindowFocus: true } as const;

export function useMyTasks(params: MyTaskParams = {}) {
  return useQuery({
    queryKey: ['workspace', 'tasks', params],
    queryFn: ({ signal }) => workspaceApi.tasks(params, signal),
    ...FRESH,
    placeholderData: (previous) => previous,
  });
}

export function useSearchAll(term: string) {
  return useQuery({
    queryKey: ['workspace', 'search', term],
    queryFn: ({ signal }) => workspaceApi.search(term, signal),
    enabled: term.length > 1,
    staleTime: 10_000,
    placeholderData: (previous) => previous,
  });
}

export function useTeam() {
  return useQuery({
    queryKey: ['workspace', 'team'],
    queryFn: ({ signal }) => workspaceApi.team(signal),
    ...FRESH,
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: ({ signal }) => workspaceApi.notifications(signal),
    ...FRESH,
  });
}

export function useMarkRead() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (ids?: number[]) => workspaceApi.markRead(ids),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }),
  });
}
