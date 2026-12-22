'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { authApi } from '@/features/auth/api';
import { useAuthSuccess } from '@/features/auth/hooks/useSession';
import { ApiError } from '@/lib/http';

interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

/** "Continue with Google". Renders nothing unless the server has a client ID. */
export function GoogleButton() {
  const slot = useRef<HTMLDivElement>(null);
  const onSuccess = useAuthSuccess();
  const [ready, setReady] = useState(false);

  const config = useQuery({
    queryKey: ['auth', 'google-config'],
    queryFn: ({ signal }) => authApi.googleConfig(signal),
    staleTime: Infinity,
    retry: false,
  });

  const { mutate, error } = useMutation({
    mutationFn: (credential: string) => authApi.google(credential),
    onSuccess: (result) => onSuccess(result),
  });

  const clientId = config.data?.client_id;
  const signIn = useCallback(
    (response: { credential: string }) => mutate(response.credential),
    [mutate],
  );

  useEffect(() => {
    const google = window.google?.accounts.id;
    const parent = slot.current;
    if (!ready || !clientId || !google || !parent) return;

    google.initialize({ client_id: clientId, callback: signIn });
    google.renderButton(parent, {
      theme: document.documentElement.classList.contains('dark') ? 'filled_black' : 'outline',
      size: 'large',
      text: 'continue_with',
      width: Math.min(parent.clientWidth, 400),
    });
  }, [ready, clientId, signIn]);

  if (!clientId) return null;

  const message =
    error instanceof ApiError ? (error.fieldError('credential') ?? error.message) : undefined;

  return (
    <div className="mb-4 space-y-4">
      <Script src="https://accounts.google.com/gsi/client" onReady={() => setReady(true)} />

      {message && <Alert tone="error">{message}</Alert>}

      <div ref={slot} className="flex min-h-10 justify-center" />

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or use your email
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
