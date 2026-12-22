'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { ArrowRight, Check, Heart, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

type Column = 'todo' | 'doing' | 'done';

interface DemoCard {
  id: number;
  title: string;
  label: string;
  tint: string;
  column: Column;
  likes: number;
  liked: boolean;
  owner: 'Amara' | 'Tobi' | 'You';
}

const COLUMNS: { key: Column; label: string; dot: string }[] = [
  { key: 'todo', label: 'To do', dot: 'bg-foreground-subtle' },
  { key: 'doing', label: 'In progress', dot: 'bg-accent' },
  { key: 'done', label: 'Done', dot: 'bg-success' },
];

const OWNER_TINT = { Amara: 'bg-emerald-400', Tobi: 'bg-accent', You: 'bg-primary text-white' };

const START: DemoCard[] = [
  { id: 1, title: 'Write the launch email', label: 'Marketing', tint: 'bg-rose-100 text-rose-800', column: 'todo', likes: 1, liked: false, owner: 'Amara' },
  { id: 2, title: 'Fix sign-up on small phones', label: 'Bug', tint: 'bg-amber-100 text-amber-800', column: 'todo', likes: 0, liked: false, owner: 'Tobi' },
  { id: 3, title: 'Design the pricing page', label: 'Design', tint: 'bg-violet-100 text-violet-800', column: 'doing', likes: 3, liked: false, owner: 'Amara' },
  { id: 4, title: 'Set up the staging server', label: 'Backend', tint: 'bg-sky-100 text-sky-800', column: 'doing', likes: 0, liked: false, owner: 'Tobi' },
  { id: 5, title: 'Interview five users', label: 'Research', tint: 'bg-emerald-100 text-emerald-800', column: 'done', likes: 2, liked: false, owner: 'Amara' },
];

const labelOf = (column: Column) => COLUMNS.find((item) => item.key === column)!.label;
const nextColumn = (column: Column): Column => (column === 'todo' ? 'doing' : column === 'doing' ? 'done' : 'todo');

/**
 * A working board with no account and no server: the visitor moves and likes
 * cards, and a pretend teammate does the same when they leave it alone.
 */
export function DemoBoard() {
  const [cards, setCards] = useState(START);
  const [activity, setActivity] = useState('Drag a card, or watch Amara and Tobi work.');
  const [flash, setFlash] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const lastTouch = useRef(0);
  const turn = useRef(0);
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const move = useCallback((id: number, column: Column, who: string) => {
    const card = cardsRef.current.find((item) => item.id === id);
    if (!card || card.column === column) return;
    setCards((current) => [...current.filter((item) => item.id !== id), { ...card, column }]);
    setActivity(`${who} moved “${card.title}” to ${labelOf(column)}`);
    setFlash(id);
  }, []);

  const like = (id: number) => {
    lastTouch.current = Date.now();
    setCards((current) =>
      current.map((card) =>
        card.id === id
          ? { ...card, liked: !card.liked, likes: card.likes + (card.liked ? -1 : 1) }
          : card,
      ),
    );
  };

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
    });
    if (root.current) observer.observe(root.current);

    const timer = window.setInterval(() => {
      // Stay out of the way while the visitor is playing with it.
      const busy = Date.now() - lastTouch.current < 7000 || root.current?.contains(document.activeElement);
      if (!visible || busy || document.hidden) return;

      const all = cardsRef.current;
      const first = (column: Column) => all.find((card) => card.column === column);
      const step = turn.current++ % 3;
      const who = step === 1 ? 'Tobi' : 'Amara';
      const done = all.filter((card) => card.column === 'done');

      if (step === 0 && first('doing')) move(first('doing')!.id, 'done', who);
      else if (step === 1 && first('todo')) move(first('todo')!.id, 'doing', who);
      else if (done.length > 2) move(done[0]!.id, 'todo', who);
      else if (first('doing')) {
        const card = first('doing')!;
        setCards((current) => current.map((item) => (item.id === card.id ? { ...item, likes: item.likes + 1 } : item)));
        setActivity(`${who} liked “${card.title}”`);
        setFlash(card.id);
      }
    }, 3200);

    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, [move]);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    lastTouch.current = Date.now();
    if (over) move(Number(active.id), over.id as Column, 'You');
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    lastTouch.current = Date.now();
    const id = Date.now();
    setCards((current) => [
      { id, title, label: 'Yours', tint: 'bg-primary-soft text-primary', column: 'todo' as const, likes: 0, liked: false, owner: 'You' as const },
      // Keep the toy small.
      ...current.slice(0, 8),
    ]);
    setActivity(`You added “${title}”`);
    setFlash(id);
    setDraft('');
  };

  return (
    <div ref={root} className="rounded-3xl border border-line bg-surface p-3 shadow-2xl shadow-ink/20 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <p className="font-display text-lg font-bold">Launch week</p>
          <span className="flex -space-x-2" aria-hidden="true">
            {(['Amara', 'Tobi', 'You'] as const).map((name) => (
              <span key={name} className={cn('grid h-7 w-7 place-items-center rounded-full border-2 border-surface text-[11px] font-bold text-ink', OWNER_TINT[name])}>
                {name[0]}
              </span>
            ))}
          </span>
        </div>
        <form onSubmit={add} className="flex min-w-0 flex-1 gap-2 sm:max-w-xs">
          <input
            value={draft}
            maxLength={60}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Try adding a task"
            aria-label="Add a task to the demo board"
            className="min-w-0 flex-1 rounded-lg border border-line-strong px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <button type="submit" aria-label="Add demo task" className="grid w-10 shrink-0 place-items-center rounded-lg bg-primary text-white hover:bg-primary-hover">
            <Plus className="h-4 w-4" />
          </button>
        </form>
      </div>

      <DndContext id="demo-board" sensors={sensors} onDragStart={() => (lastTouch.current = Date.now())} onDragEnd={onDragEnd}>
        <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1 md:grid md:grid-cols-3 md:overflow-visible">
          {COLUMNS.map((column) => {
            const items = cards.filter((card) => card.column === column.key);
            return (
              <DemoColumn key={column.key} id={column.key}>
                <p className="flex items-center gap-2 px-1 pb-1 font-display text-sm font-bold">
                  <span className={cn('h-2.5 w-2.5 rounded-full', column.dot)} />
                  {column.label}
                  <span className="ml-auto text-xs text-foreground-subtle">{items.length}</span>
                </p>
                {items.map((card) => (
                  <DemoTask
                    key={card.id}
                    card={card}
                    flash={flash === card.id}
                    onLike={() => like(card.id)}
                    onAdvance={() => {
                      lastTouch.current = Date.now();
                      move(card.id, nextColumn(card.column), 'You');
                    }}
                  />
                ))}
              </DemoColumn>
            );
          })}
        </div>
      </DndContext>

      <p className="mt-3 flex items-center gap-2 px-1 text-sm text-foreground-muted" aria-live="off">
        <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-success" aria-hidden="true" />
        <span className="truncate">{activity}</span>
      </p>
    </div>
  );
}

function DemoColumn({ id, children }: { id: Column; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'min-h-[300px] w-[78%] shrink-0 snap-start space-y-2 rounded-2xl bg-surface-muted p-2.5 transition-colors sm:w-[46%] md:w-auto',
        isOver && 'bg-primary-soft ring-2 ring-primary/40',
      )}
    >
      {children}
    </div>
  );
}

function DemoTask({
  card,
  flash,
  onLike,
  onAdvance,
}: {
  card: DemoCard;
  flash: boolean;
  onLike: () => void;
  onAdvance: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: card.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        'rounded-xl border border-line bg-surface p-3',
        flash && !isDragging && 'demo-arrive',
        isDragging && 'relative z-20 rotate-2 shadow-xl ring-2 ring-primary',
      )}
    >
      <div {...listeners} {...attributes} aria-label={`Move ${card.title}`} className="cursor-grab select-none rounded active:cursor-grabbing">
        <span className={cn('inline-block rounded-md px-1.5 py-0.5 text-[11px] font-semibold', card.tint)}>{card.label}</span>
        <p className={cn('mt-1.5 text-sm font-semibold leading-snug', card.column === 'done' && 'text-foreground-muted')}>{card.title}</p>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={onLike}
          aria-pressed={card.liked}
          aria-label={`Like ${card.title}`}
          className={cn('flex items-center gap-1 rounded-md p-1 text-xs font-semibold', card.liked ? 'text-coral' : 'text-foreground-subtle hover:text-coral')}
        >
          <Heart className="h-4 w-4" fill={card.liked ? 'currentColor' : 'none'} />
          {card.likes > 0 && card.likes}
        </button>
        <button
          type="button"
          onClick={onAdvance}
          aria-label={`Move ${card.title} to ${labelOf(nextColumn(card.column))}`}
          className="rounded-md p-1 text-foreground-subtle hover:bg-surface-muted hover:text-primary"
        >
          {card.column === 'done' ? <Check className="h-4 w-4 text-success" /> : <ArrowRight className="h-4 w-4" />}
        </button>
        <span className={cn('ml-auto grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold text-ink', OWNER_TINT[card.owner])} title={card.owner}>
          {card.owner[0]}
        </span>
      </div>
    </div>
  );
}
