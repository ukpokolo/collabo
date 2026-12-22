'use client';

import { useEffect, type ReactNode } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { ConnectionBanner } from '@/features/realtime/components/ConnectionBanner';
import { NewTaskDialog } from '@/features/tasks/components/NewTaskDialog';
import { CommandPalette } from '@/features/workspace/components/CommandPalette';
import { useUiStore } from '@/store/useUiStore';

/** Ctrl/⌘ K searches; C starts a new task when you are not typing. */
function useShortcuts() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { openNewTask, setSearchOpen, newTask, searchOpen } = useUiStore.getState();

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!newTask) setSearchOpen(true);
        return;
      }

      const target = event.target as HTMLElement;
      const typing = target.closest('input, textarea, select, [contenteditable="true"]');
      if (typing || newTask || searchOpen || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key.toLowerCase() === 'c') {
        event.preventDefault();
        openNewTask();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function AppShell({ children }: { children: ReactNode }) {
  useShortcuts();

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <ConnectionBanner />
        {children}
      </div>
      <NewTaskDialog />
      <CommandPalette />
    </div>
  );
}
