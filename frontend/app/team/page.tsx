import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { TeamView } from '@/features/workspace/components/TeamView';

export const metadata: Metadata = { title: 'Team | Collabo' };

export default function TeamPage() {
  return (
    <AuthGuard>
      <AppShell>
        <ErrorBoundary title="This page failed to render">
          <TeamView />
        </ErrorBoundary>
      </AppShell>
    </AuthGuard>
  );
}
