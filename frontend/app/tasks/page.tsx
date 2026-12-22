import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { MyTasksView } from '@/features/workspace/components/MyTasksView';

export const metadata: Metadata = { title: 'My tasks | Collabo' };

export default function MyTasksPage() {
  return (
    <AuthGuard>
      <AppShell>
        <ErrorBoundary title="This page failed to render">
          <MyTasksView />
        </ErrorBoundary>
      </AppShell>
    </AuthGuard>
  );
}
