import type { User } from '@/features/users/types';

export const TASK_STATUSES = ['todo', 'in_progress', 'done'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

export type Priority = (typeof PRIORITIES)[number];

export interface TaskLink {
  url: string;
  title?: string | null;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: number;
  board_id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  assigned_to: number | null;
  created_at: string;
  updated_at: string;
  assignee: User | null;
  priority: Priority;
  /** YYYY-MM-DD, no time or zone. */
  due_date: string | null;
  labels: string[] | null;
  links: TaskLink[] | null;
  checklist: ChecklistItem[] | null;
  created_by: number | null;
  /** Ids of everyone who liked it. */
  liked_by: number[];
  comments_count?: number;
  /** Only on the cross-board lists. */
  board?: { id: number; name: string };
}

export interface Comment {
  id: number;
  task_id: number;
  body: string;
  author: { id: number; name: string };
  liked_by: number[];
  edited: boolean;
  created_at: string;
}

/** One page of GET /api/boards/{id}/tasks (keyset-paged on id, newest id first). */
export interface TaskPage {
  data: Task[];
  next_cursor: string | null;
  has_more: boolean;
}

export interface TaskDetails {
  priority?: Priority;
  due_date?: string | null;
  labels?: string[] | null;
  links?: TaskLink[] | null;
  checklist?: ChecklistItem[] | null;
}

export interface CreateTaskInput extends TaskDetails {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  assigned_to?: number | null;
}

export interface UpdateTaskInput extends TaskDetails {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  assigned_to?: number | null;
}

/**
 * On a 'deleted' event the row is already gone, so the API sends only `{ id }`.
 * Narrow on `type` before reading any other field.
 */
export type TaskUpdatedEvent =
  | { type: 'created'; task: Task }
  | { type: 'updated'; task: Task }
  | { type: 'deleted'; task: Pick<Task, 'id'> };

export interface TaskFilters {
  search?: string;
  assignees?: Array<number | 'unassigned'>;
  status?: TaskStatus;
}
