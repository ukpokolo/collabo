'use client';

import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { tasksApi } from '@/features/tasks/api';
import type {
  CreateTaskInput,
  Task,
  TaskFilters,
  TaskStatus,
  UpdateTaskInput,
} from '@/features/tasks/types';
import type { BoardMember } from '@/features/board/types';
import { taskKeys } from '@/features/tasks/keys';
import { boardKeys } from '@/features/board/keys';
import { useBoardId } from '@/features/board/context';

function applyPatch(task: Task, input: UpdateTaskInput, users: BoardMember[] | undefined): Task {
  const next: Task = { ...task, ...input };

  // `assigned_to` is an id but the UI renders `assignee`, so resolve the
  // nested object too or the avatar lags behind until the server replies.
  if ('assigned_to' in input) {
    next.assignee =
      input.assigned_to == null
        ? null
        : (users?.find((user) => user.id === input.assigned_to) ?? task.assignee);
  }

  return next;
}

/** Tasks fetched per request. */
export const PAGE_SIZE = 200;

/** Most tasks one board view loads; past this the board shows a notice. */
export const MAX_TASKS_LOADED = 1000;

/** Newest activity first, which is how the board and the realtime patches expect them. */
function byRecency(a: Task, b: Task): number {
  return b.updated_at.localeCompare(a.updated_at) || b.id - a.id;
}

/**
 * The API pages by id so a task edited while we load can't be skipped; we
 * follow the cursor until everything is in (or the cap), then sort here. The
 * cache still holds a plain Task[], so the optimistic updates are unchanged.
 */
async function loadTasks(boardId: number, filters: TaskFilters, signal?: AbortSignal) {
  const all: Task[] = [];
  let cursor: string | null = null;

  do {
    const page = await tasksApi.list(boardId, filters, { cursor, limit: PAGE_SIZE }, signal);
    all.push(...page.data);
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor && all.length < MAX_TASKS_LOADED);

  return all.sort(byRecency);
}

export function useTasks(filters: TaskFilters = {}) {
  const boardId = useBoardId();

  return useQuery({
    queryKey: taskKeys.filtered(boardId, filters),
    queryFn: ({ signal }) => loadTasks(boardId, filters, signal),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    placeholderData: (previous) => previous,
  });
}

function patchLists(client: QueryClient, boardId: number, update: (tasks: Task[]) => Task[]) {
  // setQueriesData matches on key prefix, so guard against anything that
  // isn't a list being handed to a list updater.
  client.setQueriesData<Task[]>({ queryKey: taskKeys.board(boardId) }, (current) =>
    Array.isArray(current) ? update(current) : current,
  );
}

export function useCreateTask() {
  const client = useQueryClient();
  const boardId = useBoardId();

  return useMutation({
    mutationFn: (input: CreateTaskInput) => tasksApi.create(boardId, input),

    onMutate: async (input) => {
      await client.cancelQueries({ queryKey: taskKeys.board(boardId) });
      const snapshot = client.getQueriesData<Task[]>({ queryKey: taskKeys.board(boardId) });

      const optimistic: Task = {
        id: -Date.now(),
        board_id: boardId,
        title: input.title,
        description: input.description ?? null,
        status: input.status ?? 'todo',
        assigned_to: input.assigned_to ?? null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        assignee: null,
        priority: input.priority ?? 'medium',
        due_date: input.due_date ?? null,
        labels: input.labels ?? null,
        links: input.links ?? null,
        checklist: input.checklist ?? null,
        created_by: null,
        liked_by: [],
        comments_count: 0,
      };

      patchLists(client, boardId, (tasks) => [optimistic, ...tasks]);
      return { snapshot, optimisticId: optimistic.id };
    },

    onSuccess: (created, _input, context) => {
      patchLists(client, boardId, (tasks) =>
        tasks.map((task) => (task.id === context?.optimisticId ? created : task)),
      );
    },

    onError: (_error, _input, context) => {
      context?.snapshot.forEach(([key, data]) => client.setQueryData(key, data));
    },
  });
}

export function useUpdateTask() {
  const client = useQueryClient();
  const boardId = useBoardId();

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateTaskInput }) =>
      tasksApi.update(id, input),

    onMutate: async ({ id, input }) => {
      await client.cancelQueries({ queryKey: taskKeys.board(boardId) });
      const snapshot = client.getQueriesData<Task[]>({ queryKey: taskKeys.board(boardId) });
      const previousDetail = client.getQueryData<Task>(taskKeys.detail(id));
      const users = client.getQueryData<BoardMember[]>(boardKeys.members(boardId));

      patchLists(client, boardId, (tasks) =>
        tasks.map((task) => (task.id === id ? applyPatch(task, input, users) : task)),
      );

      if (previousDetail) {
        client.setQueryData<Task>(taskKeys.detail(id), applyPatch(previousDetail, input, users));
      }

      return { snapshot, previousDetail };
    },

    onSuccess: (updated) => {
      client.setQueryData<Task>(taskKeys.detail(updated.id), updated);
      patchLists(client, boardId, (tasks) =>
        tasks.map((task) => (task.id === updated.id ? updated : task)),
      );
    },

    onError: (_error, { id }, context) => {
      context?.snapshot.forEach(([key, data]) => client.setQueryData(key, data));
      if (context?.previousDetail) client.setQueryData(taskKeys.detail(id), context.previousDetail);
    },
  });
}

export function useDeleteTask() {
  const client = useQueryClient();
  const boardId = useBoardId();

  return useMutation({
    mutationFn: (id: number) => tasksApi.remove(id),

    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: taskKeys.board(boardId) });
      const snapshot = client.getQueriesData<Task[]>({ queryKey: taskKeys.board(boardId) });

      patchLists(client, boardId, (tasks) => tasks.filter((task) => task.id !== id));
      return { snapshot };
    },

    onError: (_error, _id, context) => {
      context?.snapshot.forEach(([key, data]) => client.setQueryData(key, data));
    },
  });
}

export function useMoveTask() {
  const { mutate } = useUpdateTask();
  return (id: number, status: TaskStatus) => mutate({ id, input: { status } });
}
