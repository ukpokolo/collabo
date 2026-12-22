import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { AppShell } from '@/components/layout/AppShell';
import { BoardsHome } from '@/features/board/components/BoardsHome';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { HomeEntry } from '@/features/landing/HomeEntry';
import { Landing } from '@/features/landing/Landing';

export default function RootPage() {
  return (
    <HomeEntry
      guest={<Landing />}
      member={
        <AuthGuard>
          <AppShell>
            <ErrorBoundary title="Couldn't open your boards">
              <BoardsHome />
            </ErrorBoundary>
          </AppShell>
        </AuthGuard>
      }
    />
  );
}
