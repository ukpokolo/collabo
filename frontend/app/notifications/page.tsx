import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { NotificationsView } from '@/features/workspace/components/NotificationsView';

export const metadata: Metadata = { title: 'Notifications | Collabo' };

export default function NotificationsPage() {
  return (
    <AuthGuard>
      <AppShell>
        <ErrorBoundary title="This page failed to render">
          <NotificationsView />
        </ErrorBoundary>
      </AppShell>
    </AuthGuard>
  );
}
