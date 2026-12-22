'use client';

import type { ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { UserMenu } from '@/components/layout/UserMenu';
import { IconButton } from '@/components/ui/IconButton';
import { useBoardStore } from '@/features/board/store';

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  const setMobileNavOpen = useBoardStore((state) => state.setMobileNavOpen);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton label="Open menu" onClick={() => setMobileNavOpen(true)} className="lg:hidden">
          <Menu />
        </IconButton>
        <h1 className="truncate text-xl font-bold text-foreground">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {actions}
        <UserMenu />
      </div>
    </header>
  );
}

/** A signed-in page: header on top, scrolling content below. */
export function Page({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <PageHeader title={title} actions={actions} />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </>
  );
}
