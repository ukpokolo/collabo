import { DemoButton } from '@/features/auth/components/DemoButton';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { SyncArt, TalkArt, TaskArt, TodayArt } from '@/features/landing/art';
import { DemoBoard } from '@/features/landing/DemoBoard';
import { Reveal } from '@/features/landing/Reveal';
import { cn } from '@/lib/utils';

const FEATURES = [
  {
    title: 'Write the whole task once',
    body: 'Priority, due date, labels, a checklist and the links people need all live on the card. Press C anywhere to start one.',
    Art: TaskArt,
  },
  {
    title: 'Keep the conversation on the card',
    body: 'Comment where the work is, like an update instead of replying “nice”, and get told when someone assigns you something.',
    Art: TalkArt,
  },
  {
    title: 'Know what is yours today',
    body: 'My tasks gathers everything assigned to you across boards, and the calendar shows what falls due and when.',
    Art: TodayArt,
  },
];

const cta =
  'inline-flex h-12 items-center justify-center rounded-xl px-6 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2';

export function Landing() {
  return (
    <div className="bg-background text-foreground">
      <div className="relative overflow-hidden bg-ink text-white">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <pattern id="hero-dots" width="26" height="26" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.6" fill="#fff" opacity="0.11" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-dots)" />
        </svg>

        <header className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
          <Logo onDark />
          <nav className="flex items-center gap-1 text-sm font-semibold sm:gap-3">
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-white/80 hover:text-white md:block">How it works</a>
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-white/80 hover:text-white md:block">Features</a>
            <Link href="/login" className="rounded-lg px-3 py-2 text-white/90 hover:text-white">Sign in</Link>
            <Link href="/signup" className="rounded-lg bg-white px-3.5 py-2 text-ink hover:bg-white/90">Sign up</Link>
          </nav>
        </header>

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-40 pt-8 sm:px-6 sm:pt-14 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <h1 className="max-w-[14ch] text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-[4.25rem]">
              Work your team can watch move.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-white/75">
              Collabo is a shared task board. Move a card, leave a comment or tick off a step, and everyone
              on the board sees it without refreshing.
            </p>
            <div className="mt-8 flex flex-wrap items-start gap-3">
              <DemoButton
                noteClassName="text-white/70"
                className={cn(cta, 'bg-accent text-ink hover:bg-accent-hover focus-visible:ring-white')}
              />
              <Link href="/signup" className={cn(cta, 'border border-white/30 text-white hover:bg-white/10 focus-visible:ring-white')}>
                Create your account
              </Link>
            </div>
          </div>
          <HeroNotices />
        </div>
      </div>

      <main>
        <section id="try" aria-label="Interactive demo board" className="relative mx-auto -mt-28 max-w-6xl scroll-mt-6 px-4 sm:px-6">
          <DemoBoard />
          <p className="mt-3 text-center text-sm text-foreground-muted">
            A practice board that runs in your browser. Nothing here is saved.
          </p>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 pt-24 sm:px-6">
          <div className="rounded-[28px] bg-ink p-6 text-white sm:p-12">
            <h2 className="max-w-xl text-3xl font-bold sm:text-4xl">Move it once. It moves everywhere.</h2>
            <p className="mt-3 max-w-xl text-white/75">
              Each change is pushed to everyone who has the board open, so nobody works from an old picture. If your
              connection drops, the board catches up when it returns.
            </p>
            <div className="mt-8">
              <SyncArt />
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl space-y-20 px-4 py-24 sm:px-6 sm:space-y-28">
          {FEATURES.map(({ title, body, Art }, index) => (
            <Reveal key={title} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
              <div className={cn(index % 2 === 1 && 'md:order-2')}>
                <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
                <p className="mt-4 max-w-md text-lg leading-relaxed text-foreground-muted">{body}</p>
              </div>
              <Art />
            </Reveal>
          ))}
        </section>

        <section className="bg-accent text-ink">
          <Reveal className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-3xl font-extrabold sm:text-5xl">Start your first board</h2>
              <svg viewBox="0 0 320 18" className="mt-2 w-64 max-w-full" aria-hidden="true">
                <path d="M4 12 C 60 2, 120 18, 180 8 S 280 4, 316 10" pathLength={1} className="draw" fill="none" stroke="#161A46" strokeWidth="4" strokeLinecap="round" />
              </svg>
              <p className="mt-3 max-w-md font-medium">Name it, invite your team by email, and add the first card.</p>
            </div>
            <Link href="/signup" className={cn(cta, 'bg-ink text-white hover:bg-ink-soft focus-visible:ring-ink')}>
              Create your account
            </Link>
          </Reveal>
        </section>
      </main>

      <footer className="bg-ink text-sm text-white/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 sm:px-6">
          <Logo onDark />
          <p>Built with Next.js, Laravel and Reverb.</p>
          <nav className="flex gap-4">
            <Link href="/privacy" className="hover:underline">Privacy</Link>
            <Link href="/login" className="font-semibold text-white hover:underline">Sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

/** Floating examples of what lands in your notifications. */
function HeroNotices() {
  const notices = [
    { initial: 'A', tint: 'bg-emerald-300', title: 'Amara commented', body: '“Copy is ready for review.”', offset: 'lg:ml-10', at: '0s' },
    { initial: 'T', tint: 'bg-accent', title: 'Tobi assigned you', body: 'Fix sign-up on small phones', offset: 'lg:-ml-2', at: '-2.3s' },
    { initial: 'K', tint: 'bg-rose-300', title: 'Kemi liked your task', body: 'Design the pricing page', offset: 'lg:ml-16', at: '-4.6s' },
  ];

  return (
    <ul aria-hidden="true" className="hidden space-y-4 lg:block">
      {notices.map((notice) => (
        <li
          key={notice.title}
          className={cn('art-float flex max-w-xs items-center gap-3 rounded-2xl bg-white p-4 text-ink shadow-xl shadow-black/20', notice.offset)}
          style={{ animationDelay: notice.at }}
        >
          <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold', notice.tint)}>{notice.initial}</span>
          <span className="min-w-0">
            <span className="block text-sm font-bold">{notice.title}</span>
            <span className="block truncate text-sm text-foreground-muted">{notice.body}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
