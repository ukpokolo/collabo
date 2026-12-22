import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { CalendarView } from '@/features/workspace/components/CalendarView';

export const metadata: Metadata = { title: 'Calendar | Collabo' };

export default function CalendarPage() {
  return (
    <AuthGuard>
      <AppShell>
        <ErrorBoundary title="This page failed to render">
          <CalendarView />
        </ErrorBoundary>
      </AppShell>
    </AuthGuard>
  );
}
