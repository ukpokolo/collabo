import { create } from 'zustand';

/** What the "New task" dialog should be prefilled with. */
export interface NewTaskDefaults {
  boardId?: number;
  status?: 'todo' | 'in_progress' | 'done';
  title?: string;
  due_date?: string;
}

interface UiState {
  newTask: NewTaskDefaults | null;
  searchOpen: boolean;
  openNewTask: (defaults?: NewTaskDefaults) => void;
  closeNewTask: () => void;
  setSearchOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  newTask: null,
  searchOpen: false,
  openNewTask: (defaults = {}) => set({ newTask: defaults, searchOpen: false }),
  closeNewTask: () => set({ newTask: null }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
}));
