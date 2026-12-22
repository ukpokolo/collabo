import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';

export const metadata: Metadata = { title: 'Privacy | Collabo' };

const CONTACT = 'jiukpokolo@gmail.com';

const sections = [
  {
    title: 'What Collabo stores',
    body: [
      'Your name, email address and a scrambled (hashed) form of your password.',
      'What you add to the app: boards, tasks, comments, likes, links and checklists, and the notifications they create.',
      'If you sign in with Google, your name, email address and Google account ID. Collabo cannot read your Gmail, Drive or contacts.',
      'Basic technical records, such as your IP address to limit repeated sign-in attempts and error logs to fix faults.',
    ],
  },
  {
    title: 'What it is used for',
    body: [
      'Signing you in, running your boards, and emailing you sign-up and password reset codes. Your data is not sold and there is no advertising or analytics tracking.',
    ],
  },
  {
    title: 'Who can see it',
    body: [
      'People on the same board can see your name, email address and what you add to that board.',
      'Collabo runs on services that process data for it: Vercel (website), Render (servers), Neon (database), Brevo (email) and Google (sign-in).',
    ],
  },
  {
    title: 'In your browser',
    body: ['Collabo keeps your sign-in token and the last board you opened in your browser so you stay signed in. Signing out removes the token.'],
  },
  {
    title: 'Deleting your data',
    body: [`To have your account and data removed, email ${CONTACT} from the address you signed up with.`],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link href="/" aria-label="Collabo home">
        <Logo />
      </Link>
      <h1 className="mt-10 text-3xl font-bold">Privacy</h1>
      <p className="mt-2 text-sm">
        Last updated 22 December 2026. Collabo is a project run by John-Vianney Ukpokolo.
      </p>
      {sections.map((section) => (
        <section key={section.title} className="mt-8">
          <h2 className="text-lg font-semibold">{section.title}</h2>
          {section.body.map((text) => (
            <p key={text} className="mt-2 leading-relaxed">{text}</p>
          ))}
        </section>
      ))}
      <p className="mt-8">
        Questions: <a className="font-semibold underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </p>
    </main>
  );
}
