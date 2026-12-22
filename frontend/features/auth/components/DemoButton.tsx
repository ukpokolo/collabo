'use client';

import { useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { authApi } from '@/features/auth/api';
import { useAuthSuccess } from '@/features/auth/hooks/useSession';
import { ApiError } from '@/lib/http';
import { hasToken } from '@/lib/token';
import { cn } from '@/lib/utils';

interface DemoButtonProps {
  className?: string;
  /** Colour of the status line, to suit the background behind the button. */
  noteClassName?: string;
  /** Start straight away when the address ends in ?demo=1. */
  autoStart?: boolean;
}

/** Signs the visitor into a throwaway account with a sample board. */
export function DemoButton({ className, noteClassName = 'text-foreground-muted', autoStart }: DemoButtonProps) {
  const onSuccess = useAuthSuccess();
  const started = useRef(false);
  const { mutate, isPending, isSuccess, error } = useMutation({
    mutationFn: () => authApi.demo(),
    onSuccess: (result) => onSuccess(result, `/boards/${result.board_id}`),
  });

  useEffect(() => {
    if (!autoStart || started.current) return;
    if (new URLSearchParams(window.location.search).get('demo') !== '1' || hasToken()) return;
    started.current = true;
    mutate();
  }, [autoStart, mutate]);

  const busy = isPending || isSuccess;
  const message = error instanceof ApiError ? error.message : error ? "The demo didn't start. Try again." : null;

  return (
    <div className="flex flex-col gap-1.5">
      <button type="button" onClick={() => mutate()} disabled={busy} className={cn(className, busy && 'cursor-wait opacity-80')}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {busy ? 'Setting up your board…' : 'Try the demo'}
      </button>
      <p role="status" className={cn('text-xs', noteClassName)}>
        {busy ? 'The free server can take a minute to wake up.' : (message ?? 'No sign-up. Sample data, deleted after a day.')}
      </p>
    </div>
  );
}
