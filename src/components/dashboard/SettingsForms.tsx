'use client';

import { useActionState, type ReactNode } from 'react';
import { changeEmail, deleteAccount, setPassword } from '@/lib/actions/auth';
import { changeUsername, updateDiscovery } from '@/lib/actions/site';
import type { Result } from '@/lib/result';
import { CATEGORIES, type Category } from '@/lib/site/options';
import { NAME_NOTES, useUsername } from '../useUsername';
import { Button } from '../ui/Button';
import { Note, SelectField, Switch, TextField } from '../ui/fields';

function Outcome({ state, done }: { state: Result<unknown> | null; done: ReactNode }) {
  if (!state) return null;
  return state.ok ? <Note tone="success">{done}</Note> : <Note tone="error">{state.error}</Note>;
}

export function UsernameForm({ current, host }: { current: string; host: string }) {
  const [state, action, busy] = useActionState(changeUsername, null);
  const { name, status, set } = useUsername(current, current);
  const changed = name !== current;
  const bad = status === 'taken' || status === 'reserved' || status === 'invalid';
  return (
    <form action={action} className="grid gap-4">
      <TextField label={`${host}/`} name="username" value={name} onChange={(e) => set(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false}
        error={changed && bad ? NAME_NOTES[status] : null} hint={changed ? NAME_NOTES[status] : undefined} />
      <Outcome state={changed ? null : state} done="Your new address works now." />
      {changed && state && !state.ok && <Note tone="error">{state.error}</Note>}
      <Button type="submit" className="justify-self-start" busy={busy} disabled={!changed || bad || status === 'empty'}>Change username</Button>
    </form>
  );
}

export function DiscoveryForm({ category, discoverable }: { category: Category; discoverable: boolean }) {
  const [state, action, busy] = useActionState(updateDiscovery, null);
  return (
    <form action={action} className="grid gap-4">
      <Switch label="List my site on Explore" name="discoverable" defaultChecked={discoverable} key={String(discoverable)} />
      <SelectField label="Category" name="category" defaultValue={category} key={category} options={CATEGORIES} />
      <Outcome state={state} done="Saved." />
      <Button type="submit" className="justify-self-start" busy={busy}>Save</Button>
    </form>
  );
}

export function EmailForm({ current, pending }: { current: string; pending: string | null }) {
  const [state, action, busy] = useActionState(changeEmail, null);
  return (
    <form action={action} className="grid gap-4">
      <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={current} required />
      {pending && !state && <Note>Waiting for you to confirm {pending}.</Note>}
      <Outcome state={state} done="Check both your old and your new inbox, and confirm from each." />
      <Button type="submit" className="justify-self-start" busy={busy}>Change email</Button>
    </form>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, busy] = useActionState(setPassword, null);
  return (
    <form action={action} className="grid gap-4">
      <TextField label="Current password" name="current" type="password" autoComplete="current-password" maxLength={72} required={hasPassword} hint={hasPassword ? undefined : 'You log in with Discord. Leave this empty if you never chose a password.'} />
      <TextField label="New password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={72} required hint="At least 10 characters." />
      <Outcome state={state} done="Your password is changed." />
      <Button type="submit" className="justify-self-start" busy={busy}>Change password</Button>
    </form>
  );
}

export function DeleteForm({ username }: { username: string }) {
  const [state, action, busy] = useActionState(deleteAccount, null);
  return (
    <form action={action} className="grid gap-4">
      <TextField label={`Type ${username} to confirm`} name="confirm" autoComplete="off" autoCapitalize="none" required />
      <Outcome state={state} done="" />
      <Button type="submit" look="danger" className="justify-self-start" busy={busy}>{busy ? 'Deleting' : 'Delete my account'}</Button>
    </form>
  );
}
