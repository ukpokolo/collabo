'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  Home,
  Plus,
  Search,
  Settings,
  SquareCheckBig,
  Users,
  X,
} from 'lucide-react';
import { Logo, LogoMark } from '@/components/brand/Logo';
import { IconButton } from '@/components/ui/IconButton';
import { useBoards, useCreateBoardUnscoped } from '@/features/board/hooks/useBoards';
import { useBoardStore } from '@/features/board/store';
import { useNotifications } from '@/features/workspace/hooks';
import { useUiStore } from '@/store/useUiStore';
import { cn } from '@/lib/utils';

const NAV = [
  { icon: Home, label: 'Home', href: '/home' },
  { icon: SquareCheckBig, label: 'My tasks', href: '/tasks' },
  { icon: CalendarDays, label: 'Calendar', href: '/calendar' },
  { icon: Users, label: 'Team', href: '/team' },
  { icon: Bell, label: 'Notifications', href: '/notifications' },
] as const;

const BOARD_DOTS = ['bg-accent', 'bg-emerald-400', 'bg-rose-400', 'bg-sky-400', 'bg-violet-400'];

const itemClass = (active: boolean, collapsed: boolean) =>
  cn(
    'relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
    active
      ? 'bg-sidebar-hover text-sidebar-foreground-strong'
      : 'text-sidebar-foreground hover:bg-sidebar-hover/60 hover:text-sidebar-foreground-strong',
    collapsed && 'justify-center px-0',
  );

function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { openNewTask, setSearchOpen } = useUiStore();
  const { data: boards } = useBoards();
  const { data: notices } = useNotifications();
  const unread = notices?.unread ?? 0;

  return (
    <>
      <div className={cn('flex h-16 shrink-0 items-center gap-2.5 px-4', collapsed && 'justify-center px-0')}>
        <Link href="/home" onClick={onNavigate} aria-label="Collabo home" className="rounded-lg">
          {collapsed ? <LogoMark /> : <Logo onDark />}
        </Link>
        {onNavigate && (
          <IconButton label="Close menu" tone="onDark" onClick={onNavigate} className="ml-auto">
            <X />
          </IconButton>
        )}
      </div>

      <div className="space-y-2 px-3 pb-3">
        <button
          type="button"
          title="New task (C)"
          aria-label="New task"
          onClick={() => {
            onNavigate?.();
            openNewTask();
          }}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-bold text-ink transition-colors hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          {!collapsed && 'New task'}
        </button>
        <button
          type="button"
          title="Search (Ctrl K)"
          aria-label="Search"
          onClick={() => {
            onNavigate?.();
            setSearchOpen(true);
          }}
          className={cn(
            'flex w-full items-center gap-2 rounded-lg bg-sidebar-hover/70 px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-hover',
            collapsed && 'justify-center px-0',
          )}
        >
          <Search className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <>
              <span>Search</span>
              <kbd className="ml-auto rounded border border-white/15 px-1.5 font-sans text-[10px]">Ctrl K</kbd>
            </>
          )}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3">
        <nav aria-label="Main" className="space-y-0.5">
          {NAV.map(({ icon: Icon, label, href }) => (
            <Link
              key={href}
              href={href}
              title={label}
              aria-current={pathname === href ? 'page' : undefined}
              onClick={onNavigate}
              className={itemClass(pathname === href, collapsed)}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
              {href === '/notifications' && unread > 0 && (
                <span
                  className={cn(
                    'grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[11px] font-bold text-white',
                    collapsed ? 'absolute -right-0.5 -top-0.5' : 'ml-auto',
                  )}
                >
                  {unread > 9 ? '9+' : unread}
                  <span className="sr-only">unread</span>
                </span>
              )}
            </Link>
          ))}
        </nav>

        {!collapsed && (
          <div className="mt-6 pb-4">
            <p className="mb-1 px-3 text-[13px] font-semibold text-sidebar-foreground/70">Boards</p>
            <ul className="space-y-0.5">
              {boards?.map((board) => {
                const href = `/boards/${board.id}`;
                const active = pathname.startsWith(href);
                return (
                  <li key={board.id}>
                    <Link href={href} onClick={onNavigate} className={itemClass(active, false)}>
                      <span className={cn('h-2.5 w-2.5 shrink-0 rounded-[3px]', BOARD_DOTS[board.id % BOARD_DOTS.length])} />
                      <span className="truncate">{board.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <NewBoardInline onCreated={onNavigate} />
          </div>
        )}
      </div>

      <div className="border-t border-white/10 p-3">
        <Link
          href="/settings"
          title="Settings"
          onClick={onNavigate}
          className={itemClass(pathname === '/settings', collapsed)}
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Settings</span>}
        </Link>
      </div>
    </>
  );
}

function NewBoardInline({ onCreated }: { onCreated?: () => void }) {
  const router = useRouter();
  const create = useCreateBoardUnscoped();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');

  if (!editing) {
    return (
      <button type="button" onClick={() => setEditing(true)} className={itemClass(false, false)}>
        <Plus className="h-4 w-4" />
        Add board
      </button>
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    create.mutate(name.trim(), {
      onSuccess: (board) => {
        setName('');
        setEditing(false);
        onCreated?.();
        router.push(`/boards/${board.id}`);
      },
    });
  };

  return (
    <form onSubmit={submit} className="mt-1 px-1">
      <input
        autoFocus
        value={name}
        maxLength={80}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && setEditing(false)}
        onBlur={() => !name.trim() && setEditing(false)}
        placeholder="Board name, then Enter"
        aria-label="Name for the new board"
        className="w-full rounded-lg border border-white/20 bg-sidebar-hover px-3 py-2 text-sm text-white outline-none placeholder:text-sidebar-foreground/70 focus:border-accent"
      />
    </form>
  );
}

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, mobileNavOpen, setMobileNavOpen } = useBoardStore();

  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileNavOpen]);

  return (
    <>
      <aside
        className={cn(
          'hidden shrink-0 flex-col bg-sidebar transition-[width] duration-200 lg:flex',
          sidebarCollapsed ? 'w-[68px]' : 'w-[244px]',
        )}
      >
        <SidebarContent collapsed={sidebarCollapsed} />
        <div className="flex justify-end px-3 pb-2">
          <IconButton
            label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            tone="onDark"
            onClick={toggleSidebar}
          >
            <ChevronLeft className={cn('transition-transform', sidebarCollapsed && 'rotate-180')} />
          </IconButton>
        </div>
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Dismiss menu"
            onClick={() => setMobileNavOpen(false)}
            className="absolute inset-0 bg-ink/50"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[264px] animate-slide-in flex-col bg-sidebar shadow-xl">
            <SidebarContent collapsed={false} onNavigate={() => setMobileNavOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
