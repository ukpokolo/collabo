import type { ReactNode } from 'react';

/** An empty screen says what goes here and offers the way to put it there. */
export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <svg viewBox="0 0 120 80" className="h-20 w-[120px]" aria-hidden="true">
        <rect x="8" y="18" width="44" height="30" rx="7" fill="#EEF0FF" />
        <rect x="68" y="32" width="44" height="30" rx="7" fill="#FFF3D6" />
        <path d="M30 50 C 30 72, 90 74, 90 64" fill="none" stroke="#3D47D9" strokeWidth="2.5" strokeLinecap="round" className="art-flow" />
        <circle cx="90" cy="47" r="7" fill="#FFB020" />
        <path d="M24 33 l5 5 9 -10" fill="none" stroke="#3D47D9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="max-w-sm text-sm text-foreground-muted">{children}</p>
      {action}
    </div>
  );
}
