import { cn } from '@/lib/utils';

/**
 * The mark: a C that is still open, and the teammate (the marigold dot)
 * arriving to close it.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('h-8 w-8 shrink-0', className)} aria-hidden="true">
      <rect width="32" height="32" rx="10" fill="#3D47D9" />
      <path
        d="M20.950 9.933 A8 8 0 1 0 20.950 22.067"
        fill="none"
        stroke="#fff"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <circle cx="23.4" cy="16" r="3.4" fill="#FFB020" />
    </svg>
  );
}

export function Logo({
  className,
  onDark = false,
  compact = false,
}: {
  className?: string;
  onDark?: boolean;
  compact?: boolean;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {!compact && (
        <span
          className={cn(
            'font-display text-[22px] font-bold leading-none tracking-tight',
            onDark ? 'text-white' : 'text-ink',
          )}
        >
          collabo
        </span>
      )}
    </span>
  );
}
