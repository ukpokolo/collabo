import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { HomeView } from '@/features/workspace/components/HomeView';

export const metadata: Metadata = { title: 'Home | Collabo' };

export default function HomePage() {
  return (
    <AuthGuard>
      <AppShell>
        <ErrorBoundary title="This page failed to render">
          <HomeView />
        </ErrorBoundary>
      </AppShell>
    </AuthGuard>
  );
}
