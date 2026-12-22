import { http } from '@/lib/http';
import type { BoardRole } from '@/features/board/types';
import type { Task } from '@/features/tasks/types';

export interface TeamMember {
  id: number;
  name: string;
  email: string;
  open_tasks: number;
  boards: { id: number; name: string; role: BoardRole }[];
}

export interface SearchResults {
  tasks: Task[];
  boards: { id: number; name: string }[];
}

export interface Notice {
  id: number;
  kind: 'assigned' | 'commented' | 'liked' | 'added';
  excerpt: string | null;
  actor: { id: number; name: string };
  board: { id: number; name: string };
  task: { id: number; title: string } | null;
  read: boolean;
  created_at: string;
}

export interface MyTaskParams {
  scope?: 'assigned' | 'all';
  due_from?: string;
  due_to?: string;
}

export const workspaceApi = {
  tasks: (params: MyTaskParams, signal?: AbortSignal) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return http<Task[]>(`/api/my/tasks${query ? `?${query}` : ''}`, { signal });
  },
  search: (q: string, signal?: AbortSignal) =>
    http<SearchResults>(`/api/search?q=${encodeURIComponent(q)}`, { signal }),
  team: (signal?: AbortSignal) => http<TeamMember[]>('/api/team', { signal }),
  notifications: (signal?: AbortSignal) =>
    http<{ data: Notice[]; unread: number }>('/api/notifications', { signal }),
  markRead: (ids?: number[]) =>
    http<{ message: string }>('/api/notifications/read', {
      method: 'POST',
      body: ids ? { ids } : {},
    }),
  updateName: (name: string) => http('/api/account', { method: 'PUT', body: { name } }),
  updatePassword: (input: {
    current_password: string;
    password: string;
    password_confirmation: string;
  }) => http<{ message: string }>('/api/account/password', { method: 'PUT', body: input }),
};
