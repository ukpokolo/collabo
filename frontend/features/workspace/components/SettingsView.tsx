'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Page } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { sessionKeys } from '@/features/auth/keys';
import { useLogout, useSession } from '@/features/auth/hooks/useSession';
import { workspaceApi } from '@/features/workspace/api';
import { ApiError } from '@/lib/http';

function Block({ title, about, children }: { title: string; about: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line pb-8 md:grid-cols-[240px_1fr]">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="mt-1 text-sm text-foreground-muted">{about}</p>
      </div>
      <div className="max-w-md">{children}</div>
    </section>
  );
}

function Profile() {
  const client = useQueryClient();
  const { user } = useSession();
  const [name, setName] = useState<string | null>(null);
  const value = name ?? user?.name ?? '';

  const save = useMutation({
    mutationFn: () => workspaceApi.updateName(value.trim()),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: sessionKeys.current });
      client.invalidateQueries({ queryKey: ['workspace'] });
      setName(null);
    },
  });
  const error = save.error instanceof ApiError ? save.error : undefined;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
      className="space-y-4"
    >
      <Field label="Name" value={value} maxLength={255} onChange={(e) => setName(e.target.value)} error={error?.fieldError('name')} />
      <Field label="Email address" value={user?.email ?? ''} readOnly disabled hint="Your sign-in address can't be changed yet." />
      {save.isSuccess && name === null && <Alert tone="success">Name saved.</Alert>}
      <Button type="submit" loading={save.isPending} disabled={value.trim().length < 2 || value.trim() === user?.name}>
        Save name
      </Button>
    </form>
  );
}

const EMPTY = { current_password: '', password: '', password_confirmation: '' };

function ChangePassword() {
  const [form, setForm] = useState(EMPTY);
  const save = useMutation({
    mutationFn: () => workspaceApi.updatePassword(form),
    onSuccess: () => setForm(EMPTY),
  });
  const error = save.error instanceof ApiError ? save.error : undefined;
  const bind = (key: keyof typeof EMPTY) => ({
    name: key,
    type: 'password' as const,
    value: form[key],
    required: true,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: event.target.value }),
    error: error?.fieldError(key),
  });

  return (
    <form
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        save.mutate();
      }}
      className="space-y-4"
    >
      <Field label="Current password" autoComplete="current-password" {...bind('current_password')} />
      <Field label="New password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." {...bind('password')} />
      <Field label="Repeat new password" autoComplete="new-password" {...bind('password_confirmation')} />
      {save.isSuccess && <Alert tone="success">{save.data.message}</Alert>}
      <Button type="submit" loading={save.isPending}>
        Change password
      </Button>
    </form>
  );
}

export function SettingsView() {
  const logout = useLogout();

  return (
    <Page title="Settings">
      <div className="space-y-8">
        <Block title="Profile" about="How teammates see you.">
          <Profile />
        </Block>
        <Block title="Password" about="Changing it signs out your other devices.">
          <ChangePassword />
        </Block>
        <Block title="Session" about="Sign out on this device.">
          <Button variant="danger" onClick={() => logout.mutate()} loading={logout.isPending}>
            Sign out
          </Button>
        </Block>
      </div>
    </Page>
  );
}
