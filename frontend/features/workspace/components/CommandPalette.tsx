'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LayoutGrid, Plus, Search, SquareCheckBig } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { useSearchAll } from '@/features/workspace/hooks';
import { useDebounced } from '@/hooks/useDebounced';
import { useUiStore } from '@/store/useUiStore';
import { cn } from '@/lib/utils';

export function CommandPalette() {
  const open = useUiStore((state) => state.searchOpen);
  const setOpen = useUiStore((state) => state.setSearchOpen);

  if (!open) return null;

  return (
    <Dialog label="Search" onClose={() => setOpen(false)} className="mt-[12vh]">
      <Palette onClose={() => setOpen(false)} />
    </Dialog>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const openNewTask = useUiStore((state) => state.openNewTask);
  const [term, setTerm] = useState('');
  const [index, setIndex] = useState(0);
  const query = useDebounced(term.trim(), 200);
  const { data, isFetching } = useSearchAll(query);
  const results = query.length > 1 ? data : undefined;

  const go = (href: string) => () => {
    onClose();
    router.push(href);
  };

  const options = [
    ...(results?.tasks ?? []).map((task) => ({
      key: `task-${task.id}`,
      icon: SquareCheckBig,
      label: task.title,
      hint: task.board?.name,
      run: go(`/tasks/${task.id}`),
    })),
    ...(results?.boards ?? []).map((board) => ({
      key: `board-${board.id}`,
      icon: LayoutGrid,
      label: board.name,
      hint: 'Board',
      run: go(`/boards/${board.id}`),
    })),
    {
      key: 'new',
      icon: Plus,
      label: term.trim() ? `Create task "${term.trim()}"` : 'Create a task',
      hint: undefined,
      run: () => openNewTask({ title: term.trim() }),
    },
  ];
  const active = Math.min(index, options.length - 1);

  return (
    <div>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="h-5 w-5 text-foreground-subtle" aria-hidden="true" />
        <input
          autoFocus
          value={term}
          onChange={(event) => {
            setTerm(event.target.value);
            setIndex(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setIndex((active + 1) % options.length);
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setIndex((active - 1 + options.length) % options.length);
            } else if (event.key === 'Enter') {
              event.preventDefault();
              options[active]?.run();
            }
          }}
          placeholder="Search tasks and boards"
          aria-label="Search tasks and boards"
          className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-foreground-subtle"
        />
      </div>

      <ul className="max-h-[50vh] overflow-y-auto p-2">
        {query.length > 1 && !isFetching && results && !results.tasks.length && !results.boards.length && (
          <li className="px-3 py-2 text-sm text-foreground-muted">Nothing matches &ldquo;{query}&rdquo;.</li>
        )}
        {options.map((option, i) => (
          <li key={option.key}>
            <button
              type="button"
              onClick={option.run}
              onMouseEnter={() => setIndex(i)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm',
                i === active && 'bg-primary-soft',
              )}
            >
              <option.icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-medium">{option.label}</span>
              {option.hint && <span className="shrink-0 text-xs text-foreground-subtle">{option.hint}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
