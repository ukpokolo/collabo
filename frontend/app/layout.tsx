import type { Metadata } from 'next';
import { AppProviders } from '@/providers/AppProviders';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import './globals.css';

export const metadata: Metadata = {
  title: 'Collabo | Work your team can watch move',
  description: 'A real-time board for teams: tasks, comments and checklists that update on every screen at once.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-background font-sans text-foreground antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
