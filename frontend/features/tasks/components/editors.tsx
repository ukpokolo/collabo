'use client';

import { useState, type KeyboardEvent } from 'react';
import { ExternalLink, Link2, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { LabelChip } from '@/features/tasks/components/TaskMeta';
import { cn, normaliseUrl } from '@/lib/utils';
import type { ChecklistItem, TaskLink } from '@/features/tasks/types';

// Shared by the "New task" dialog and the task page. None of these is a <form>,
// so they can sit inside one; Enter adds the entry and goes no further.

export const inputClass =
  'w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-foreground-subtle focus:border-primary focus:ring-2 focus:ring-primary/20';

function onEnter(action: () => void) {
  return (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    action();
  };
}

export function LabelsEditor({
  value,
  onChange,
  readOnly,
}: {
  value: string[];
  onChange: (labels: string[]) => void;
  readOnly?: boolean;
}) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const label = draft.trim();
    setDraft('');
    if (!label || value.some((item) => item.toLowerCase() === label.toLowerCase())) return;
    onChange([...value, label]);
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((label) => (
            <li key={label} className="flex items-center gap-0.5">
              <LabelChip label={label} />
              {!readOnly && (
                <IconButton
                  label={`Remove label ${label}`}
                  size="sm"
                  onClick={() => onChange(value.filter((item) => item !== label))}
                >
                  <X />
                </IconButton>
              )}
            </li>
          ))}
        </ul>
      )}
      {!readOnly && value.length < 8 && (
        <input
          value={draft}
          maxLength={24}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onEnter(add)}
          onBlur={add}
          placeholder="Type a label, press Enter"
          aria-label="Add a label"
          className={inputClass}
        />
      )}
    </div>
  );
}

export function ChecklistEditor({
  value,
  onChange,
  readOnly,
}: {
  value: ChecklistItem[];
  onChange: (items: ChecklistItem[]) => void;
  readOnly?: boolean;
}) {
  const [draft, setDraft] = useState('');
  const done = value.filter((item) => item.done).length;

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    onChange([...value, { id, text, done: false }]);
  };

  const update = (id: string, patch: Partial<ChecklistItem>) =>
    onChange(value.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <>
          <div className="flex items-center gap-2 text-xs font-medium text-foreground-muted">
            <span className="tabular-nums">
              {done} of {value.length}
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken">
              <div
                className="h-full rounded-full bg-success transition-[width] duration-300"
                style={{ width: `${(done / value.length) * 100}%` }}
              />
            </div>
          </div>
          <ul className="space-y-0.5">
            {value.map((item) => (
              <li key={item.id} className="group flex items-center gap-2.5 rounded-md px-1 py-1 hover:bg-surface-muted">
                <input
                  type="checkbox"
                  checked={item.done}
                  disabled={readOnly}
                  onChange={(event) => update(item.id, { done: event.target.checked })}
                  aria-label={`Done: ${item.text}`}
                  className="h-4 w-4 shrink-0 accent-emerald-600"
                />
                <input
                  defaultValue={item.text}
                  key={item.text}
                  readOnly={readOnly}
                  maxLength={200}
                  aria-label="Checklist item"
                  onBlur={(event) => {
                    const text = event.target.value.trim();
                    if (text && text !== item.text) update(item.id, { text });
                    else event.target.value = item.text;
                  }}
                  onKeyDown={onEnter(() => (document.activeElement as HTMLElement).blur())}
                  className={cn(
                    'min-w-0 flex-1 bg-transparent text-sm outline-none focus:underline',
                    item.done && 'text-foreground-subtle line-through',
                  )}
                />
                {!readOnly && (
                  <IconButton
                    label={`Remove ${item.text}`}
                    size="sm"
                    onClick={() => onChange(value.filter((other) => other.id !== item.id))}
                  >
                    <X />
                  </IconButton>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {!readOnly && value.length < 50 && (
        <div className="flex gap-2">
          <input
            value={draft}
            maxLength={200}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onEnter(add)}
            placeholder="Add a step, press Enter"
            aria-label="Add a checklist item"
            className={inputClass}
          />
          <IconButton label="Add step" size="lg" onClick={add} disabled={!draft.trim()}>
            <Plus />
          </IconButton>
        </div>
      )}
      {readOnly && value.length === 0 && <p className="text-sm text-foreground-subtle">No steps.</p>}
    </div>
  );
}

export function LinksEditor({
  value,
  onChange,
  readOnly,
}: {
  value: TaskLink[];
  onChange: (links: TaskLink[]) => void;
  readOnly?: boolean;
}) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const href = normaliseUrl(url);
    if (!href) {
      setError('Enter a web address, like example.com/page');
      return;
    }
    onChange([...value, { url: href, title: title.trim() || null }]);
    setUrl('');
    setTitle('');
    setError(null);
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="space-y-1">
          {value.map((link, index) => (
            <li key={`${link.url}-${index}`} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2">
              <Link2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1 truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
              >
                {link.title || link.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
              </a>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
              {!readOnly && (
                <IconButton
                  label={`Remove link ${link.title || link.url}`}
                  size="sm"
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                >
                  <X />
                </IconButton>
              )}
            </li>
          ))}
        </ul>
      )}
      {!readOnly && value.length < 10 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={url}
            inputMode="url"
            maxLength={2000}
            onChange={(event) => {
              setUrl(event.target.value);
              setError(null);
            }}
            onKeyDown={onEnter(add)}
            placeholder="Paste a link"
            aria-label="Link address"
            aria-invalid={error ? true : undefined}
            className={cn(inputClass, 'sm:flex-[3]')}
          />
          <input
            value={title}
            maxLength={120}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={onEnter(add)}
            placeholder="Name (optional)"
            aria-label="Link name"
            className={cn(inputClass, 'sm:flex-[2]')}
          />
          <Button variant="secondary" type="button" onClick={add} disabled={!url.trim()}>
            Attach
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger-foreground">
          {error}
        </p>
      )}
      {readOnly && value.length === 0 && <p className="text-sm text-foreground-subtle">No links.</p>}
    </div>
  );
}
