'use client';

import { Heart } from 'lucide-react';
import { useSession } from '@/features/auth/hooks/useSession';
import { cn } from '@/lib/utils';

export function LikeButton({
  // Absent while an older API is still serving, mid-deploy.
  likedBy = [],
  onToggle,
  disabled,
  subject,
  className,
}: {
  likedBy?: number[];
  onToggle: (liked: boolean) => void;
  disabled?: boolean;
  /** Names the thing being liked, for screen readers. */
  subject: string;
  className?: string;
}) {
  const { user } = useSession();
  const liked = !!user && likedBy.includes(user.id);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={liked}
      aria-label={`${liked ? 'Unlike' : 'Like'} ${subject}`}
      // Cards are draggable and clickable; a like is neither.
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        onToggle(!liked);
      }}
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-default',
        liked ? 'text-coral' : 'text-foreground-subtle enabled:hover:text-coral',
        className,
      )}
    >
      <Heart
        className={cn('h-3.5 w-3.5 transition-transform', liked && 'scale-110')}
        fill={liked ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      {likedBy.length > 0 && <span>{likedBy.length}</span>}
    </button>
  );
}
