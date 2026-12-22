'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { hasToken } from '@/lib/token';

const subscribe = () => () => {};

/**
 * "/" is the landing page to visitors and the way back to their board for
 * anyone signed in. The server can't see the token, so it renders the landing.
 */
export function HomeEntry({ guest, member }: { guest: ReactNode; member: ReactNode }) {
  const signedIn = useSyncExternalStore(subscribe, hasToken, () => false);
  return <>{signedIn ? member : guest}</>;
}
