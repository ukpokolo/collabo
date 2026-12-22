import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { SettingsView } from '@/features/workspace/components/SettingsView';

export const metadata: Metadata = { title: 'Settings | Collabo' };

export default function SettingsPage() {
  return (
    <AuthGuard>
      <AppShell>
        <ErrorBoundary title="This page failed to render">
          <SettingsView />
        </ErrorBoundary>
      </AppShell>
    </AuthGuard>
  );
}
