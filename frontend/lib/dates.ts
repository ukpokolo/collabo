/** Due dates are plain calendar days, so they are always read as local time. */
export function fromYmd(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year!, month! - 1, day!);
}

export function toYmd(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export type DueTone = 'overdue' | 'soon' | 'later';

export function describeDue(value: string, now = new Date()): { text: string; tone: DueTone } {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = fromYmd(value);
  const days = Math.round((due.getTime() - today.getTime()) / 86_400_000);
  const tone: DueTone = days < 0 ? 'overdue' : days <= 2 ? 'soon' : 'later';

  if (days === 0) return { text: 'Today', tone };
  if (days === 1) return { text: 'Tomorrow', tone };
  if (days === -1) return { text: 'Yesterday', tone };

  const text = due.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(due.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }),
  });
  return { text, tone };
}
