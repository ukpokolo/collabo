import type { ReactNode } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { AuthArt } from '@/features/auth/components/AuthArt';

interface AuthLayoutProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Form on the left; on wide screens, the picture takes the right half. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="grid min-h-[100dvh] bg-surface lg:grid-cols-2">
      <div className="flex min-w-0 flex-col px-5 py-6 sm:px-10">
        <Link href="/" aria-label="Collabo home" className="w-fit rounded-lg">
          <Logo />
        </Link>

        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[380px]">
            <h1 className="text-3xl font-bold text-foreground sm:text-4xl">{title}</h1>
            {subtitle && <p className="mt-2 text-[15px] text-foreground-muted">{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-6 text-sm text-foreground-muted">{footer}</div>}
          </div>
        </main>
      </div>

      <aside className="hidden flex-col justify-center gap-6 overflow-hidden bg-ink p-10 lg:flex">
        <p className="max-w-md font-display text-4xl font-bold leading-[1.1] text-white xl:text-5xl">
          Plan it together. Watch it happen.
        </p>
        <AuthArt className="min-h-0 w-full max-w-[680px]" />
      </aside>
    </div>
  );
}
